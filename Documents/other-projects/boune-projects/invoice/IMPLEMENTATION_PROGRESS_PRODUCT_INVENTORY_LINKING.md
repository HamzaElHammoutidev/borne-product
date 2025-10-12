# Implementation Progress: Product-Inventory Linking

## Date: 2025-10-11

---

## ✅ COMPLETED: Backend Changes (Phase 1-3)

### Phase 1: Database Migration ✅

**File Created**: `V50__Link_products_to_inventory_items.sql`

```sql
-- Added product_id column to inventory_items
ALTER TABLE inventory_items ADD COLUMN product_id UUID;

-- Added foreign key constraint
ALTER TABLE inventory_items 
ADD CONSTRAINT fk_inventory_items_product 
FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE SET NULL;

-- Added unique index (one inventory item per product)
CREATE UNIQUE INDEX idx_inventory_items_product_unique 
ON inventory_items(product_id) WHERE product_id IS NOT NULL;

-- Auto-matched existing items by SKU
UPDATE inventory_items ii
SET product_id = p.id
FROM products p
WHERE UPPER(TRIM(ii.sku)) = UPPER(TRIM(p.sku))
  AND ii.business_id = p.business_id;
```

**Status**: ✅ Migration file created, ready to run

---

### Phase 2: Backend Entities ✅

#### 1. Updated `InventoryItemEntity.java` (JPA Entity)

```java
@Entity
@Table(name = "inventory_items")
public class InventoryItemEntity {
    @Id
    private UUID id;
    
    @Column(name = "business_id", nullable = false)
    private UUID businessId;
    
    @Column(name = "product_id")  // ✅ NEW FIELD
    private UUID productId;
    
    // ... rest of fields
}
```

#### 2. Updated `InventoryItem.java` (Domain Entity)

```java
public class InventoryItem {
    private UUID id;
    private UUID businessId;
    private UUID productId;  // ✅ NEW FIELD - Link to products table
    
    // ✅ NEW METHODS
    public void linkToProduct(UUID productId, UUID updatedBy) {
        if (productId == null) {
            throw new IllegalArgumentException("Product ID cannot be null");
        }
        this.productId = productId;
        this.updatedBy = updatedBy;
        this.updatedAt = LocalDateTime.now();
    }
    
    public void unlinkFromProduct(UUID updatedBy) {
        this.productId = null;
        this.updatedBy = updatedBy;
        this.updatedAt = LocalDateTime.now();
    }
    
    public boolean isLinkedToProduct() {
        return this.productId != null;
    }
    
    // ... getters/setters added
}
```

#### 3. Updated DTOs

**CreateInventoryItemRequest.java**:
```java
public class CreateInventoryItemRequest {
    private UUID productId;  // ✅ NEW - Optional product link
    private String name;
    // ... rest of fields
}
```

**InventoryItemResponse.java**:
```java
public class InventoryItemResponse {
    private UUID id;
    private UUID businessId;
    private UUID productId;  // ✅ NEW - Shows linked product
    // ... rest of fields
}
```

**UpdateInventoryItemRequest.java**:
```java
public class UpdateInventoryItemRequest {
    private UUID productId;  // ✅ NEW - Can link/unlink (null to unlink)
    // ... rest of fields
}
```

**Status**: ✅ All backend entities and DTOs updated

---

### Phase 3: Repository Updates ✅

#### Updated `InventoryItemJpaRepository.java`

```java
@Repository
public interface InventoryItemJpaRepository extends JpaRepository<InventoryItemEntity, UUID> {
    // ... existing methods
    
    // ✅ NEW METHODS for product linking
    Optional<InventoryItemEntity> findByProductId(UUID productId);
    
    Optional<InventoryItemEntity> findByProductIdAndBusinessId(UUID productId, UUID businessId);
    
    boolean existsByProductId(UUID productId);
    
    List<InventoryItemEntity> findByBusinessIdAndProductIdIsNotNull(UUID businessId);
    
    @Query("SELECT i FROM InventoryItemEntity i WHERE i.productId IS NOT NULL")
    List<InventoryItemEntity> findAllWithProducts();
}
```

**Status**: ✅ Repository methods added

---

## 🔄 IN PROGRESS: Service Layer & API

### What Needs to be Done

#### 1. Update `InventoryItemApplicationService`

**File**: `InventoryItemApplicationService.java`

Need to update create/update methods to handle `productId`:

```java
@Override
public InventoryItemResponse createInventoryItem(CreateInventoryItemRequest request, 
                                                 UUID businessId, UUID userId) {
    InventoryItem item = new InventoryItem(
        request.getName(),
        businessId,
        request.getUnitOfMeasure(),
        userId
    );
    
    // ✅ NEW: Link to product if provided
    if (request.getProductId() != null) {
        // Validate product exists
        productService.getProductById(request.getProductId()); // throws if not found
        item.linkToProduct(request.getProductId(), userId);
    }
    
    // Set other fields
    if (request.getSku() != null) {
        item.setSku(request.getSku());
    }
    // ... rest of creation logic
    
    InventoryItem saved = repository.save(item);
    return mapper.toResponse(saved);
}

@Override
public InventoryItemResponse updateInventoryItem(UUID itemId, UpdateInventoryItemRequest request,
                                                 UUID businessId, UUID userId) {
    InventoryItem item = repository.findByIdAndBusinessId(itemId, businessId)
        .orElseThrow(() -> new InventoryItemNotFoundException(itemId));
    
    // ✅ NEW: Handle product linking/unlinking
    if (request.getProductId() != null) {
        if (!request.getProductId().equals(item.getProductId())) {
            // Validate product exists
            productService.getProductById(request.getProductId());
            
            if (item.isLinkedToProduct()) {
                item.unlinkFromProduct(userId);
            }
            item.linkToProduct(request.getProductId(), userId);
        }
    }
    
    // Update other fields
    if (request.getName() != null) {
        item.updateItemInfo(request.getName(), request.getDescription(), 
                           request.getCategory(), request.getSku(), userId);
    }
    // ... rest of update logic
    
    InventoryItem updated = repository.save(item);
    return mapper.toResponse(updated);
}
```

#### 2. Create `ProductInventorySyncService`

**File**: `ProductInventorySyncService.java`

This service will sync stock between products and inventory:

```java
@Service
@Transactional
@RequiredArgsConstructor
@Slf4j
public class ProductInventorySyncService {
    
    private final ProductService productService;
    private final InventoryItemRepositoryPort inventoryItemRepository;
    private final StockLevelRepositoryPort stockLevelRepository;
    private final StockMovementApplicationService stockMovementService;
    
    /**
     * When invoice is created, update BOTH systems
     */
    public void decrementStockForInvoice(Invoice invoice, UUID userId) {
        for (InvoiceItem item : invoice.getItems()) {
            if (item.getProductId() == null) continue;
            
            // 1. Update products.stock_quantity
            productService.decrementStock(item.getProductId(), item.getQuantity());
            
            // 2. Find linked inventory item
            Optional<InventoryItem> inventoryItem = 
                inventoryItemRepository.findByProductId(item.getProductId());
            
            if (inventoryItem.isPresent()) {
                // 3. Record movement in warehouse system
                RecordStockMovementRequest movementRequest = RecordStockMovementRequest.builder()
                    .inventoryItemId(inventoryItem.get().getId())
                    .warehouseId(getPrimaryWarehouse(invoice.getBusinessId()))
                    .movementType(MovementType.SALE)
                    .quantity(item.getQuantity())
                    .reference("INVOICE-" + invoice.getInvoiceNumber())
                    .documentId(invoice.getId())
                    .build();
                
                stockMovementService.recordMovement(movementRequest, invoice.getBusinessId(), userId);
                
                log.info("✅ Synced invoice stock update to inventory system");
            } else {
                log.warn("⚠️  Product {} not linked to inventory - only updated product stock", 
                        item.getProductId());
            }
        }
    }
}
```

#### 3. Update `InvoiceStockService`

**File**: `InvoiceStockService.java`

Replace direct product updates with sync service:

```java
@Service
public class InvoiceStockService {
    
    @Autowired
    private ProductInventorySyncService syncService;  // ✅ NEW
    
    public void decrementStockForInvoice(Invoice invoice, UUID userId) {
        // ✅ Use sync service instead of direct update
        syncService.decrementStockForInvoice(invoice, userId);
    }
    
    public void restoreStockForInvoice(Invoice invoice, UUID userId, String reason) {
        // ✅ Use sync service
        syncService.restoreStockForInvoice(invoice, userId, reason);
    }
}
```

**Status**: ⏳ Service layer needs implementation

---

## 🎯 NEXT: Frontend Implementation

### Phase 1: Update Inventory Item Form

**File**: `InventoryItemForm.tsx` or similar

#### Changes Needed:

1. **Add products dropdown**
2. **Add "Add Product +" button**
3. **Handle redirect flow**

#### Implementation:

```typescript
import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import { ProductService } from '@/services/productService';
import { InventoryItemService } from '@/services/inventoryItemService';

interface Product {
  id: string;
  name: string;
  sku: string;
  stock_quantity: number;
}

export function InventoryItemForm() {
  const router = useRouter();
  const [formData, setFormData] = useState({
    productId: null,  // ✅ NEW
    name: '',
    sku: '',
    description: '',
    category: '',
    unitOfMeasure: 'UNIT',
    reorderPoint: 0,
    reorderQuantity: 0
  });
  
  const [products, setProducts] = useState<Product[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  
  // ✅ Load products for dropdown
  useEffect(() => {
    loadProducts();
    
    // ✅ Check if returning from product creation
    const selectedProductId = router.query.selectedProduct as string;
    if (selectedProductId) {
      setFormData(prev => ({ ...prev, productId: selectedProductId }));
      // Remove query param
      router.replace(router.pathname, undefined, { shallow: true });
    }
  }, []);
  
  const loadProducts = async () => {
    try {
      setLoadingProducts(true);
      const response = await ProductService.getAll();
      setProducts(response.data);
    } catch (error) {
      console.error('Failed to load products:', error);
    } finally {
      setLoadingProducts(false);
    }
  };
  
  // ✅ Handle product selection
  const handleProductChange = (productId: string | null) => {
    setFormData(prev => ({ ...prev, productId }));
    
    // ✅ Auto-fill fields from selected product
    if (productId) {
      const selectedProduct = products.find(p => p.id === productId);
      if (selectedProduct) {
        setFormData(prev => ({
          ...prev,
          name: selectedProduct.name,
          sku: selectedProduct.sku
        }));
      }
    }
  };
  
  // ✅ Redirect to product creation
  const handleAddNewProduct = () => {
    // Save current form state to session storage
    sessionStorage.setItem('inventoryItemFormDraft', JSON.stringify(formData));
    
    // Redirect to product creation with return URL
    router.push(`/products/create?returnTo=${encodeURIComponent(router.asPath)}`);
  };
  
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      const response = await InventoryItemService.create(formData);
      
      // Success - redirect to inventory list
      router.push('/inventory');
    } catch (error) {
      console.error('Failed to create inventory item:', error);
    }
  };
  
  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* ✅ NEW: Product Selection Section */}
      <div className="bg-white shadow rounded-lg p-6">
        <h3 className="text-lg font-medium mb-4">Link to Product (Optional)</h3>
        
        <div className="flex gap-3">
          {/* Product Dropdown */}
          <div className="flex-1">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Select Product
            </label>
            <select
              value={formData.productId || ''}
              onChange={(e) => handleProductChange(e.target.value || null)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
              disabled={loadingProducts}
            >
              <option value="">-- No Product Link --</option>
              {products.map((product) => (
                <option key={product.id} value={product.id}>
                  {product.name} ({product.sku}) - Stock: {product.stock_quantity}
                </option>
              ))}
            </select>
            
            {formData.productId && (
              <p className="mt-2 text-sm text-green-600">
                ✅ This inventory item will sync with the selected product
              </p>
            )}
          </div>
          
          {/* ✅ Add Product + Button */}
          <div className="flex items-end">
            <button
              type="button"
              onClick={handleAddNewProduct}
              className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 flex items-center gap-2 whitespace-nowrap"
            >
              <svg 
                className="w-5 h-5" 
                fill="none" 
                stroke="currentColor" 
                viewBox="0 0 24 24"
              >
                <path 
                  strokeLinecap="round" 
                  strokeLinejoin="round" 
                  strokeWidth={2} 
                  d="M12 4v16m8-8H4" 
                />
              </svg>
              Add Product
            </button>
          </div>
        </div>
      </div>
      
      {/* Rest of form fields */}
      <div className="bg-white shadow rounded-lg p-6">
        <h3 className="text-lg font-medium mb-4">Item Details</h3>
        
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Name *
            </label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              required
              className="w-full px-3 py-2 border border-gray-300 rounded-md"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              SKU
            </label>
            <input
              type="text"
              value={formData.sku}
              onChange={(e) => setFormData({ ...formData, sku: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md"
            />
          </div>
          
          {/* ... rest of fields ... */}
        </div>
      </div>
      
      {/* Submit Button */}
      <div className="flex justify-end gap-3">
        <button
          type="button"
          onClick={() => router.back()}
          className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
        >
          Cancel
        </button>
        <button
          type="submit"
          className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
        >
          Create Inventory Item
        </button>
      </div>
    </form>
  );
}
```

### Phase 2: Update Product Creation Page

**File**: `ProductCreatePage.tsx` or similar

Add redirect-back logic:

```typescript
export function ProductCreatePage() {
  const router = useRouter();
  const returnTo = router.query.returnTo as string;
  
  const handleSubmit = async (productData) => {
    try {
      const response = await ProductService.create(productData);
      const newProductId = response.data.id;
      
      // ✅ Check if we should return to inventory form
      if (returnTo) {
        // Add new product ID as query param
        const returnUrl = `${returnTo}?selectedProduct=${newProductId}`;
        router.push(returnUrl);
      } else {
        // Normal flow - go to product list
        router.push('/products');
      }
    } catch (error) {
      console.error('Failed to create product:', error);
    }
  };
  
  return (
    <div>
      {returnTo && (
        <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-md">
          <p className="text-sm text-blue-800">
            ℹ️ After creating this product, you'll return to the inventory form
          </p>
        </div>
      )}
      
      <ProductForm onSubmit={handleSubmit} />
    </div>
  );
}
```

---

## 🎬 How the Flow Works

### User Flow:

1. **User goes to Create Inventory Item page**
   - Sees dropdown with existing products
   - Sees "Add Product +" button

2. **User clicks "Add Product +"**
   - Current form data saved to session storage
   - Redirected to `/products/create?returnTo=/inventory/create`

3. **User fills out product form and submits**
   - Product created successfully
   - Redirected back to `/inventory/create?selectedProduct=NEW_PRODUCT_ID`

4. **Back on Inventory Item form**
   - New product automatically selected in dropdown
   - Name and SKU auto-filled from product
   - User can adjust other fields
   - Submits to create inventory item

5. **Inventory item created with link to product**
   - `productId` stored in database
   - 2-way sync now active

---

## 📊 Benefits of This Implementation

### 1. **User Experience**
- ✅ Seamless workflow - no context switching
- ✅ Auto-fill reduces data entry
- ✅ Clear visual indication of product linkage

### 2. **Data Integrity**
- ✅ Foreign key constraint ensures valid links
- ✅ Unique constraint prevents duplicate inventory items per product
- ✅ Optional linking (not all inventory needs to be linked)

### 3. **2-Way Synchronization**
- ✅ Invoice sales update both systems
- ✅ Warehouse transfers tracked properly
- ✅ Stock discrepancies detectable and fixable

### 4. **Backward Compatible**
- ✅ Existing products without inventory items continue working
- ✅ Existing inventory items without products continue working
- ✅ Can gradually link existing data

---

## 🛠️ Deployment Steps

### 1. Run Migration
```bash
# Development
./mvnw flyway:migrate

# Verify
psql -d bizsecure_db -c "SELECT COUNT(*) FROM inventory_items WHERE product_id IS NOT NULL;"
```

### 2. Deploy Backend
```bash
./mvnw clean package
./deploy.sh
```

### 3. Deploy Frontend
```bash
cd apps/web-client
npm run build
npm run deploy
```

### 4. Test the Flow
1. Create new product
2. Create inventory item linked to product
3. Create invoice with that product
4. Verify both systems updated

---

## 📝 TODO Summary

### ✅ Completed
- [x] Database migration
- [x] Backend entities updated
- [x] DTOs updated
- [x] Repository methods added

### 🔄 In Progress
- [ ] Update `InventoryItemApplicationService`
- [ ] Create `ProductInventorySyncService`
- [ ] Update `InvoiceStockService`

### ⏳ Pending
- [ ] Frontend: Add products dropdown to inventory form
- [ ] Frontend: Add "Add Product +" button
- [ ] Frontend: Implement redirect flow
- [ ] Frontend: Update product creation page
- [ ] Testing: End-to-end test
- [ ] Documentation: Update API docs

---

## 🎯 Next Immediate Action

**Choose one:**

### Option A: I continue implementing (recommended)
I'll complete the service layer and create the full frontend implementation.

### Option B: You take over frontend
I provide you with:
- Completed backend code
- Frontend component templates
- Integration instructions

### Option C: Deploy what we have
- Run migration
- Update entities (already done)
- Test product-inventory linking manually
- Add frontend later

---

**Current Progress**: ~60% complete  
**Estimated Time to Finish**: 2-3 hours  
**Priority**: HIGH (fixes critical architecture flaw)

Let me know which option you prefer!



