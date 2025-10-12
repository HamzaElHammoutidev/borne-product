# Implementation Guide: Product-Inventory Synchronization

## Quick Reference

**Problem**: Two disconnected inventory systems  
**Solution**: Link products to inventory_items and add sync service  
**Effort**: ~2-3 weeks  
**Risk**: Medium (requires careful testing)  
**Status**: 🔴 Not implemented

---

## Phase 1: Database Schema Changes (2-3 days)

### Step 1.1: Create Migration File

**File**: `V50__Link_products_to_inventory.sql`

```sql
-- ============================================================================
-- Migration: Link Products to Inventory Items
-- Version: V50
-- Description: Adds product_id foreign key to inventory_items table
-- ============================================================================

-- Step 1: Add product_id column (nullable for backward compatibility)
ALTER TABLE inventory_items 
ADD COLUMN IF NOT EXISTS product_id UUID;

-- Step 2: Create index for performance
CREATE INDEX IF NOT EXISTS idx_inventory_items_product_id 
ON inventory_items(product_id);

-- Step 3: Add foreign key constraint
ALTER TABLE inventory_items 
ADD CONSTRAINT fk_inventory_items_product 
FOREIGN KEY (product_id) REFERENCES products(id) 
ON DELETE SET NULL;

-- Step 4: Add unique constraint (one inventory item per product per business)
CREATE UNIQUE INDEX IF NOT EXISTS idx_inventory_items_product_business_unique 
ON inventory_items(product_id, business_id) 
WHERE product_id IS NOT NULL;

-- Step 5: Add comment
COMMENT ON COLUMN inventory_items.product_id IS 
'Foreign key to products table. Links inventory item to product catalog. NULL for inventory items without corresponding product.';

-- ============================================================================
-- Data Migration: Match existing inventory items to products by SKU
-- ============================================================================

-- Match by SKU where both exist
UPDATE inventory_items ii
SET product_id = p.id
FROM products p
WHERE ii.sku IS NOT NULL 
  AND p.sku IS NOT NULL
  AND UPPER(TRIM(ii.sku)) = UPPER(TRIM(p.sku))
  AND ii.business_id = p.business_id
  AND ii.product_id IS NULL;

-- Log matched records
DO $$
DECLARE
    matched_count INTEGER;
BEGIN
    SELECT COUNT(*) INTO matched_count
    FROM inventory_items
    WHERE product_id IS NOT NULL;
    
    RAISE NOTICE '✅ Matched % inventory items to products by SKU', matched_count;
END $$;

-- ============================================================================
-- Validation: Report unmatched items
-- ============================================================================

-- Create temporary report table
CREATE TEMP TABLE IF NOT EXISTS unmatched_inventory_report AS
SELECT 
    ii.id as inventory_item_id,
    ii.business_id,
    ii.name as inventory_name,
    ii.sku as inventory_sku,
    p.id as potential_product_id,
    p.name as potential_product_name,
    p.sku as potential_product_sku,
    CASE 
        WHEN ii.sku IS NULL THEN 'Inventory item has no SKU'
        WHEN p.id IS NULL THEN 'No matching product found'
        ELSE 'Unknown'
    END as reason
FROM inventory_items ii
LEFT JOIN products p 
  ON UPPER(TRIM(ii.sku)) = UPPER(TRIM(p.sku)) 
  AND ii.business_id = p.business_id
WHERE ii.product_id IS NULL;

-- Report summary
DO $$
DECLARE
    unmatched_count INTEGER;
BEGIN
    SELECT COUNT(*) INTO unmatched_count
    FROM unmatched_inventory_report;
    
    IF unmatched_count > 0 THEN
        RAISE WARNING '⚠️  Found % unmatched inventory items - manual review required', unmatched_count;
    ELSE
        RAISE NOTICE '✅ All inventory items successfully matched to products';
    END IF;
END $$;

-- ============================================================================
-- Schema Version Update
-- ============================================================================

INSERT INTO schema_version (version, description, applied_at)
VALUES ('1.1.0', 'Added product_id link to inventory_items for synchronization', CURRENT_TIMESTAMP);

-- ============================================================================
-- END OF MIGRATION
-- ============================================================================
```

### Step 1.2: Run Migration

```bash
# Development environment
./mvnw flyway:migrate -Dflyway.configFiles=flyway-dev.conf

# Test environment
./mvnw flyway:migrate -Dflyway.configFiles=flyway-test.conf

# Production (after thorough testing!)
./mvnw flyway:migrate -Dflyway.configFiles=flyway-prod.conf
```

### Step 1.3: Verify Migration

```sql
-- Check column was added
SELECT 
    column_name, 
    data_type, 
    is_nullable
FROM information_schema.columns
WHERE table_name = 'inventory_items' 
  AND column_name = 'product_id';

-- Check FK constraint exists
SELECT 
    tc.constraint_name,
    tc.constraint_type,
    kcu.column_name,
    ccu.table_name AS foreign_table_name,
    ccu.column_name AS foreign_column_name
FROM information_schema.table_constraints tc
JOIN information_schema.key_column_usage kcu
  ON tc.constraint_name = kcu.constraint_name
JOIN information_schema.constraint_column_usage ccu
  ON ccu.constraint_name = tc.constraint_name
WHERE tc.table_name = 'inventory_items'
  AND tc.constraint_type = 'FOREIGN KEY'
  AND kcu.column_name = 'product_id';

-- Check match rate
SELECT 
    COUNT(*) as total_inventory_items,
    COUNT(product_id) as matched_items,
    COUNT(*) - COUNT(product_id) as unmatched_items,
    ROUND(COUNT(product_id)::NUMERIC / NULLIF(COUNT(*), 0) * 100, 2) as match_percentage
FROM inventory_items;
```

---

## Phase 2: Domain & Repository Updates (2 days)

### Step 2.1: Update InventoryItem Domain Entity

**File**: `InventoryItem.java`

```java
package com.bizsecure.portal.module.inventory.domain.entity;

import java.util.UUID;
// ... other imports

public class InventoryItem {
    private UUID id;
    private UUID businessId;
    private UUID productId;  // ✅ NEW!
    private String name;
    private String sku;
    // ... other fields
    
    /**
     * Link this inventory item to a product
     */
    public void linkToProduct(UUID productId, UUID updatedBy) {
        validateProductId(productId);
        
        if (this.productId != null && !this.productId.equals(productId)) {
            throw new IllegalStateException(
                String.format("Inventory item %s is already linked to product %s", 
                             this.id, this.productId)
            );
        }
        
        this.productId = productId;
        this.updatedBy = updatedBy;
        this.updatedAt = LocalDateTime.now();
        
        logger.info("Linked inventory item {} to product {}", this.id, productId);
    }
    
    /**
     * Unlink from product
     */
    public void unlinkFromProduct(UUID updatedBy) {
        if (this.productId == null) {
            throw new IllegalStateException("Inventory item is not linked to any product");
        }
        
        UUID previousProductId = this.productId;
        this.productId = null;
        this.updatedBy = updatedBy;
        this.updatedAt = LocalDateTime.now();
        
        logger.info("Unlinked inventory item {} from product {}", this.id, previousProductId);
    }
    
    /**
     * Check if linked to a product
     */
    public boolean isLinkedToProduct() {
        return this.productId != null;
    }
    
    // Validation
    private void validateProductId(UUID productId) {
        if (productId == null) {
            throw new IllegalArgumentException("Product ID cannot be null");
        }
    }
    
    // Getters and Setters
    public UUID getProductId() {
        return productId;
    }
    
    public void setProductId(UUID productId) {
        this.productId = productId;
    }
}
```

### Step 2.2: Update InventoryItemEntity (JPA)

**File**: `InventoryItemEntity.java`

```java
@Entity
@Table(name = "inventory_items")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class InventoryItemEntity {
    
    @Id
    @Column(name = "id")
    private UUID id;
    
    @Column(name = "business_id", nullable = false)
    private UUID businessId;
    
    @Column(name = "product_id")  // ✅ NEW!
    private UUID productId;
    
    @Column(name = "name", nullable = false, length = 255)
    private String name;
    
    @Column(name = "sku", length = 100)
    private String sku;
    
    // ... rest of fields
}
```

### Step 2.3: Update Repository Interface

**File**: `InventoryItemRepositoryPort.java`

```java
package com.bizsecure.portal.module.inventory.domain.port;

import java.util.Optional;
import java.util.UUID;

public interface InventoryItemRepositoryPort {
    // ... existing methods
    
    /**
     * Find inventory item by product ID
     */
    Optional<InventoryItem> findByProductId(UUID productId);
    
    /**
     * Find inventory item by product ID and business ID
     */
    Optional<InventoryItem> findByProductIdAndBusinessId(UUID productId, UUID businessId);
    
    /**
     * Check if product already has an inventory item
     */
    boolean existsByProductId(UUID productId);
    
    /**
     * Find all inventory items with linked products
     */
    List<InventoryItem> findAllWithProducts(UUID businessId);
}
```

### Step 2.4: Implement Repository Methods

**File**: `InventoryItemRepositoryAdapter.java`

```java
@Override
public Optional<InventoryItem> findByProductId(UUID productId) {
    return jpaRepository.findByProductId(productId)
        .map(mapper::toDomain);
}

@Override
public Optional<InventoryItem> findByProductIdAndBusinessId(UUID productId, UUID businessId) {
    return jpaRepository.findByProductIdAndBusinessId(productId, businessId)
        .map(mapper::toDomain);
}

@Override
public boolean existsByProductId(UUID productId) {
    return jpaRepository.existsByProductId(productId);
}

@Override
public List<InventoryItem> findAllWithProducts(UUID businessId) {
    return jpaRepository.findByBusinessIdAndProductIdIsNotNull(businessId)
        .stream()
        .map(mapper::toDomain)
        .collect(Collectors.toList());
}
```

### Step 2.5: Update JPA Repository

**File**: `InventoryItemJpaRepository.java`

```java
public interface InventoryItemJpaRepository extends JpaRepository<InventoryItemEntity, UUID> {
    // ... existing methods
    
    Optional<InventoryItemEntity> findByProductId(UUID productId);
    
    Optional<InventoryItemEntity> findByProductIdAndBusinessId(UUID productId, UUID businessId);
    
    boolean existsByProductId(UUID productId);
    
    List<InventoryItemEntity> findByBusinessIdAndProductIdIsNotNull(UUID businessId);
}
```

---

## Phase 3: Sync Service Implementation (3-4 days)

### Step 3.1: Create Sync Service

**File**: `ProductInventorySyncService.java`

```java
package com.bizsecure.portal.module.inventory.application.service;

import com.bizsecure.portal.module.inventory.domain.entity.InventoryItem;
import com.bizsecure.portal.module.inventory.domain.entity.StockLevel;
import com.bizsecure.portal.module.inventory.domain.entity.StockMovement;
import com.bizsecure.portal.module.inventory.domain.port.InventoryItemRepositoryPort;
import com.bizsecure.portal.module.inventory.domain.port.StockLevelRepositoryPort;
import com.bizsecure.portal.module.inventory.domain.port.StockMovementRepositoryPort;
import com.bizsecure.portal.module.inventory.domain.port.WarehouseRepositoryPort;
import com.bizsecure.portal.module.inventory.application.dto.RecordStockMovementRequest;
import com.bizsecure.portal.module.product.application.service.ProductService;
import com.bizsecure.portal.module.invoice.domain.entity.Invoice;
import com.bizsecure.portal.module.invoice.domain.entity.InvoiceItem;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

/**
 * Product Inventory Synchronization Service
 * 
 * Synchronizes stock between:
 * - System 1: products.stock_quantity (catalog/sales)
 * - System 2: stock_levels + inventory_items (warehouse management)
 * 
 * Ensures both systems stay in sync when stock changes occur.
 */
@Service
@Transactional
@RequiredArgsConstructor
@Slf4j
public class ProductInventorySyncService {
    
    private final ProductService productService;
    private final InventoryItemRepositoryPort inventoryItemRepository;
    private final StockLevelRepositoryPort stockLevelRepository;
    private final WarehouseRepositoryPort warehouseRepository;
    private final StockMovementApplicationService stockMovementService;
    
    /**
     * Decrement stock for invoice in BOTH systems
     * Called when invoice is validated/paid
     */
    public void decrementStockForInvoice(Invoice invoice, UUID userId) {
        log.info("🔄 Starting stock decrement sync for invoice {}", invoice.getInvoiceNumber());
        
        for (InvoiceItem item : invoice.getItems()) {
            if (item.getProductId() == null) {
                log.debug("Skipping item without product_id: {}", item.getDescription());
                continue;
            }
            
            try {
                syncStockDecrement(
                    item.getProductId(),
                    invoice.getBusinessId(),
                    item.getQuantity().intValue(),
                    "INVOICE-" + invoice.getInvoiceNumber(),
                    invoice.getId(),
                    userId
                );
            } catch (Exception e) {
                log.error("❌ Failed to sync stock for product {}: {}", 
                         item.getProductId(), e.getMessage());
                throw new StockSyncException(
                    String.format("Failed to sync stock for invoice %s: %s", 
                                 invoice.getInvoiceNumber(), e.getMessage()),
                    e
                );
            }
        }
        
        log.info("✅ Stock decrement sync completed for invoice {}", invoice.getInvoiceNumber());
    }
    
    /**
     * Restore stock for cancelled invoice in BOTH systems
     */
    public void restoreStockForInvoice(Invoice invoice, UUID userId, String reason) {
        log.info("🔄 Starting stock restore sync for invoice {} - Reason: {}", 
                invoice.getInvoiceNumber(), reason);
        
        for (InvoiceItem item : invoice.getItems()) {
            if (item.getProductId() == null) {
                continue;
            }
            
            try {
                syncStockIncrement(
                    item.getProductId(),
                    invoice.getBusinessId(),
                    item.getQuantity().intValue(),
                    "RETURN-" + invoice.getInvoiceNumber(),
                    invoice.getId(),
                    userId,
                    reason
                );
            } catch (Exception e) {
                log.error("❌ Failed to restore stock for product {}: {}", 
                         item.getProductId(), e.getMessage());
                throw new StockSyncException(
                    String.format("Failed to restore stock for invoice %s: %s", 
                                 invoice.getInvoiceNumber(), e.getMessage()),
                    e
                );
            }
        }
        
        log.info("✅ Stock restore sync completed for invoice {}", invoice.getInvoiceNumber());
    }
    
    /**
     * Sync stock decrement across both systems
     */
    private void syncStockDecrement(UUID productId, UUID businessId, int quantity, 
                                    String reference, UUID documentId, UUID userId) {
        log.debug("Syncing stock decrement: product={}, quantity={}", productId, quantity);
        
        // 1. Update products.stock_quantity (System 1)
        int currentProductStock = productService.getStockQuantity(productId);
        int newProductStock = currentProductStock - quantity;
        productService.setStockQuantity(productId, newProductStock);
        log.info("✅ Updated product {} stock: {} → {}", productId, currentProductStock, newProductStock);
        
        // 2. Find linked inventory item (System 2)
        Optional<InventoryItem> inventoryItemOpt = 
            inventoryItemRepository.findByProductIdAndBusinessId(productId, businessId);
        
        if (inventoryItemOpt.isEmpty()) {
            log.warn("⚠️  Product {} has no linked inventory item - only updated product stock", productId);
            return;
        }
        
        InventoryItem inventoryItem = inventoryItemOpt.get();
        
        // 3. Find primary warehouse
        UUID primaryWarehouse = warehouseRepository
            .findPrimaryWarehouseByBusinessId(businessId)
            .map(warehouse -> warehouse.getId())
            .orElseThrow(() -> new IllegalStateException(
                "No primary warehouse found for business " + businessId
            ));
        
        // 4. Record stock movement in inventory system
        RecordStockMovementRequest movementRequest = RecordStockMovementRequest.builder()
            .inventoryItemId(inventoryItem.getId())
            .warehouseId(primaryWarehouse)
            .movementType(StockMovement.MovementType.SALE)
            .quantity(BigDecimal.valueOf(quantity))
            .reference(reference)
            .documentType("INVOICE")
            .documentId(documentId)
            .notes("Auto-sync from invoice: " + reference)
            .build();
        
        stockMovementService.recordMovement(movementRequest, businessId, userId);
        
        log.info("✅ Synced stock decrement to inventory system for product {}", productId);
    }
    
    /**
     * Sync stock increment (returns, cancellations)
     */
    private void syncStockIncrement(UUID productId, UUID businessId, int quantity,
                                    String reference, UUID documentId, UUID userId, String reason) {
        log.debug("Syncing stock increment: product={}, quantity={}", productId, quantity);
        
        // 1. Update products.stock_quantity
        int currentProductStock = productService.getStockQuantity(productId);
        int newProductStock = currentProductStock + quantity;
        productService.setStockQuantity(productId, newProductStock);
        log.info("✅ Restored product {} stock: {} → {}", productId, currentProductStock, newProductStock);
        
        // 2. Find linked inventory item
        Optional<InventoryItem> inventoryItemOpt = 
            inventoryItemRepository.findByProductIdAndBusinessId(productId, businessId);
        
        if (inventoryItemOpt.isEmpty()) {
            log.warn("⚠️  Product {} has no linked inventory item - only updated product stock", productId);
            return;
        }
        
        InventoryItem inventoryItem = inventoryItemOpt.get();
        
        // 3. Find primary warehouse
        UUID primaryWarehouse = warehouseRepository
            .findPrimaryWarehouseByBusinessId(businessId)
            .map(warehouse -> warehouse.getId())
            .orElseThrow(() -> new IllegalStateException(
                "No primary warehouse found for business " + businessId
            ));
        
        // 4. Record return movement
        RecordStockMovementRequest movementRequest = RecordStockMovementRequest.builder()
            .inventoryItemId(inventoryItem.getId())
            .warehouseId(primaryWarehouse)
            .movementType(StockMovement.MovementType.RETURN_CUSTOMER)
            .quantity(BigDecimal.valueOf(quantity))
            .reference(reference)
            .documentType("INVOICE")
            .documentId(documentId)
            .notes(String.format("Auto-sync stock restore: %s. Reason: %s", reference, reason))
            .build();
        
        stockMovementService.recordMovement(movementRequest, businessId, userId);
        
        log.info("✅ Synced stock increment to inventory system for product {}", productId);
    }
    
    /**
     * Calculate total stock across all warehouses for a product
     */
    public int calculateTotalWarehouseStock(UUID productId, UUID businessId) {
        Optional<InventoryItem> inventoryItemOpt = 
            inventoryItemRepository.findByProductIdAndBusinessId(productId, businessId);
        
        if (inventoryItemOpt.isEmpty()) {
            // Fallback to products.stock_quantity if no inventory item
            log.debug("No inventory item for product {}, using product stock", productId);
            return productService.getStockQuantity(productId);
        }
        
        InventoryItem inventoryItem = inventoryItemOpt.get();
        
        // Sum stock across all warehouses
        List<StockLevel> stockLevels = stockLevelRepository
            .findByInventoryItemId(inventoryItem.getId());
        
        int totalStock = stockLevels.stream()
            .map(StockLevel::getQuantityOnHand)
            .reduce(BigDecimal.ZERO, BigDecimal::add)
            .intValue();
        
        log.debug("Total warehouse stock for product {}: {}", productId, totalStock);
        return totalStock;
    }
    
    /**
     * Scheduled job: Sync product stock from warehouse totals
     * Runs hourly to detect and fix any drift between systems
     */
    @Scheduled(cron = "0 0 * * * *")  // Every hour
    public void scheduledStockReconciliation() {
        log.info("🕐 Starting scheduled stock reconciliation...");
        
        try {
            List<InventoryItem> itemsWithProducts = 
                inventoryItemRepository.findAllWithProducts(null);  // All businesses
            
            int totalChecked = 0;
            int discrepanciesFound = 0;
            int autoFixed = 0;
            
            for (InventoryItem item : itemsWithProducts) {
                try {
                    boolean wasFixed = reconcileStockForItem(item);
                    totalChecked++;
                    
                    if (wasFixed) {
                        discrepanciesFound++;
                        autoFixed++;
                    }
                } catch (Exception e) {
                    log.error("❌ Failed to reconcile stock for inventory item {}: {}", 
                             item.getId(), e.getMessage());
                }
            }
            
            log.info("✅ Stock reconciliation complete: Checked={}, Discrepancies={}, Auto-Fixed={}", 
                    totalChecked, discrepanciesFound, autoFixed);
            
        } catch (Exception e) {
            log.error("❌ Scheduled stock reconciliation failed: {}", e.getMessage(), e);
        }
    }
    
    /**
     * Reconcile stock for a single inventory item
     * Returns true if discrepancy was found and fixed
     */
    private boolean reconcileStockForItem(InventoryItem item) {
        if (item.getProductId() == null) {
            return false;  // No product linkage
        }
        
        // Calculate warehouse total
        int warehouseTotal = stockLevelRepository
            .findByInventoryItemId(item.getId())
            .stream()
            .map(StockLevel::getQuantityOnHand)
            .reduce(BigDecimal.ZERO, BigDecimal::add)
            .intValue();
        
        // Get product stock
        int productStock = productService.getStockQuantity(item.getProductId());
        
        // Check for discrepancy
        if (warehouseTotal != productStock) {
            log.warn("⚠️  Stock mismatch for product {}: Warehouses={}, Product={}, Diff={}", 
                    item.getProductId(), warehouseTotal, productStock, (warehouseTotal - productStock));
            
            // Update product stock to match warehouses (warehouse is source of truth)
            productService.setStockQuantity(item.getProductId(), warehouseTotal);
            
            log.info("✅ Auto-fixed stock discrepancy: {} → {} for product {}", 
                    productStock, warehouseTotal, item.getProductId());
            
            return true;  // Discrepancy found and fixed
        }
        
        return false;  // No discrepancy
    }
    
    /**
     * Manual reconciliation for specific product (for admin use)
     */
    public StockReconciliationResult manualReconciliation(UUID productId, UUID businessId) {
        log.info("🔍 Starting manual reconciliation for product {}", productId);
        
        Optional<InventoryItem> inventoryItemOpt = 
            inventoryItemRepository.findByProductIdAndBusinessId(productId, businessId);
        
        if (inventoryItemOpt.isEmpty()) {
            throw new IllegalArgumentException(
                "Product " + productId + " has no linked inventory item");
        }
        
        InventoryItem item = inventoryItemOpt.get();
        boolean wasFixed = reconcileStockForItem(item);
        
        int productStock = productService.getStockQuantity(productId);
        int warehouseTotal = calculateTotalWarehouseStock(productId, businessId);
        
        return StockReconciliationResult.builder()
            .productId(productId)
            .inventoryItemId(item.getId())
            .productStock(productStock)
            .warehouseStock(warehouseTotal)
            .discrepancy(warehouseTotal - productStock)
            .wasFixed(wasFixed)
            .timestamp(LocalDateTime.now())
            .build();
    }
}

/**
 * Result of stock reconciliation
 */
@Data
@Builder
class StockReconciliationResult {
    private UUID productId;
    private UUID inventoryItemId;
    private int productStock;
    private int warehouseStock;
    private int discrepancy;
    private boolean wasFixed;
    private LocalDateTime timestamp;
}

/**
 * Exception for stock sync failures
 */
class StockSyncException extends RuntimeException {
    public StockSyncException(String message) {
        super(message);
    }
    
    public StockSyncException(String message, Throwable cause) {
        super(message, cause);
    }
}
```

### Step 3.2: Update InvoiceStockService

**File**: `InvoiceStockService.java`

```java
@Service
@Transactional
public class InvoiceStockService {
    
    @Autowired
    private ProductService productService;
    
    @Autowired
    private ProductInventorySyncService syncService;  // ✅ NEW!
    
    /**
     * Decrement stock when invoice is validated/paid
     */
    public void decrementStockForInvoice(Invoice invoice, UUID userId) {
        logger.info("Decrementing stock for invoice {}", invoice.getId());
        
        // ✅ Use sync service instead of direct product update
        syncService.decrementStockForInvoice(invoice, userId);
        
        logger.info("Successfully decremented stock for invoice {}", invoice.getId());
    }
    
    /**
     * Restore stock when invoice is cancelled
     */
    public void restoreStockForInvoice(Invoice invoice, UUID userId, String reason) {
        logger.info("Restoring stock for invoice {}: {}", invoice.getId(), reason);
        
        // ✅ Use sync service instead of direct product update
        syncService.restoreStockForInvoice(invoice, userId, reason);
        
        logger.info("Successfully restored stock for invoice {}", invoice.getId());
    }
}
```

---

## Phase 4: Testing (3-4 days)

### Step 4.1: Unit Tests

**File**: `ProductInventorySyncServiceTest.java`

```java
@SpringBootTest
@Transactional
class ProductInventorySyncServiceTest {
    
    @Autowired
    private ProductInventorySyncService syncService;
    
    @Autowired
    private ProductService productService;
    
    @Autowired
    private InventoryItemRepositoryPort inventoryItemRepository;
    
    @Autowired
    private StockLevelRepositoryPort stockLevelRepository;
    
    @Test
    @DisplayName("Should sync stock decrement to both systems when invoice is created")
    void testInvoiceStockDecrement() {
        // Given: Product with linked inventory item
        UUID businessId = createTestBusiness();
        UUID userId = createTestUser(businessId);
        UUID warehouseId = createPrimaryWarehouse(businessId);
        
        Product product = createProduct(businessId, "TEST-001", 100);
        InventoryItem invItem = createInventoryItem(businessId, product.getId(), "TEST-001");
        StockLevel stockLevel = createStockLevel(invItem.getId(), warehouseId, 100);
        
        Invoice invoice = createTestInvoice(businessId, product.getId(), 10);
        
        // When: Decrement stock via sync service
        syncService.decrementStockForInvoice(invoice, userId);
        
        // Then: Both systems updated
        assertThat(productService.getStockQuantity(product.getId()))
            .isEqualTo(90);
        
        StockLevel updatedLevel = stockLevelRepository
            .findByItemAndWarehouse(invItem.getId(), warehouseId())
            .orElseThrow();
        assertThat(updatedLevel.getQuantityOnHand())
            .isEqualTo(BigDecimal.valueOf(90));
        
        // And: Stock movement recorded
        List<StockMovement> movements = stockMovementRepository
            .findByInventoryItemId(invItem.getId());
        assertThat(movements).hasSize(1);
        assertThat(movements.get(0).getMovementType())
            .isEqualTo(MovementType.SALE);
        assertThat(movements.get(0).getReference())
            .contains(invoice.getInvoiceNumber());
    }
    
    @Test
    @DisplayName("Should reconcile stock discrepancies during scheduled sync")
    void testScheduledReconciliation() {
        // Given: Product with mismatched stock
        Product product = createProduct(businessId, "TEST-002", 85);  // Product shows 85
        InventoryItem invItem = createInventoryItem(businessId, product.getId(), "TEST-002");
        createStockLevel(invItem.getId(), warehouse1, 40);  // Warehouse 1: 40
        createStockLevel(invItem.getId(), warehouse2, 50);  // Warehouse 2: 50
        // Total warehouse stock: 90, but product shows 85!
        
        // When: Run scheduled reconciliation
        syncService.scheduledStockReconciliation();
        
        // Then: Product stock updated to match warehouse total
        assertThat(productService.getStockQuantity(product.getId()))
            .isEqualTo(90);  // Fixed: 85 → 90
    }
}
```

### Step 4.2: Integration Tests

**File**: `InvoiceInventorySyncIntegrationTest.java`

```java
@SpringBootTest
@AutoConfigureMockMvc
@Sql(scripts = "/test-data/inventory-sync-setup.sql")
class InvoiceInventorySyncIntegrationTest {
    
    @Autowired
    private MockMvc mockMvc;
    
    @Test
    @DisplayName("E2E: Create invoice → Both systems updated")
    void testEndToEndInvoiceCreation() throws Exception {
        // Given: Product setup via REST API
        String productJson = """
            {
                "name": "Test Product",
                "sku": "TEST-E2E-001",
                "unitPrice": 100.00,
                "stockQuantity": 50,
                "trackInventory": true
            }
            """;
        
        MvcResult productResult = mockMvc.perform(post("/api/v1/products")
                .contentType(MediaType.APPLICATION_JSON)
                .content(productJson))
            .andExpect(status().isCreated())
            .andReturn();
        
        UUID productId = extractIdFromResponse(productResult);
        
        // When: Create invoice
        String invoiceJson = """
            {
                "clientId": "%s",
                "items": [
                    {
                        "productId": "%s",
                        "quantity": 5,
                        "unitPrice": 100.00
                    }
                ]
            }
            """.formatted(testClientId, productId);
        
        mockMvc.perform(post("/api/v1/invoices")
                .contentType(MediaType.APPLICATION_JSON)
                .content(invoiceJson))
            .andExpect(status().isCreated());
        
        // Then: Verify product stock
        mockMvc.perform(get("/api/v1/products/" + productId))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.stockQuantity").value(45));  // 50 - 5 = 45
        
        // And: Verify warehouse stock
        mockMvc.perform(get("/api/v1/inventory/items/by-product/" + productId))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.stockLevels[0].quantityOnHand").value(45));
        
        // And: Verify stock movement
        mockMvc.perform(get("/api/v1/inventory/movements?productId=" + productId))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$[0].movementType").value("SALE"))
            .andExpect(jsonPath("$[0].quantity").value(5));
    }
}
```

---

## Phase 5: Deployment (2-3 days)

### Step 5.1: Pre-Deployment Checklist

```markdown
## Pre-Deployment Checklist

- [ ] All unit tests passing
- [ ] All integration tests passing
- [ ] Database migration tested on staging
- [ ] Performance testing completed
- [ ] Security review completed
- [ ] Documentation updated
- [ ] Rollback plan prepared
- [ ] Monitoring/alerts configured
- [ ] Team briefed on changes
```

### Step 5.2: Deployment Steps

```bash
# 1. Backup database
pg_dump -h production-db -U postgres bizsecure_prod > backup_$(date +%Y%m%d_%H%M%S).sql

# 2. Deploy to staging
./deploy-staging.sh

# 3. Run smoke tests on staging
./run-smoke-tests.sh staging

# 4. Deploy to production (during maintenance window)
./deploy-production.sh

# 5. Monitor logs
tail -f /var/log/bizsecure/application.log | grep "ProductInventorySyncService"

# 6. Run post-deployment verification
./verify-deployment.sh production
```

### Step 5.3: Post-Deployment Verification

```sql
-- Check sync is working
SELECT 
    p.id as product_id,
    p.name,
    p.sku,
    p.stock_quantity as product_stock,
    ii.id as inventory_item_id,
    COALESCE(SUM(sl.quantity_on_hand), 0) as warehouse_stock,
    (p.stock_quantity - COALESCE(SUM(sl.quantity_on_hand), 0)) as discrepancy
FROM products p
LEFT JOIN inventory_items ii ON p.id = ii.product_id
LEFT JOIN stock_levels sl ON ii.id = sl.inventory_item_id
WHERE p.is_active = true
  AND p.track_inventory = true
GROUP BY p.id, p.name, p.sku, p.stock_quantity, ii.id
HAVING (p.stock_quantity - COALESCE(SUM(sl.quantity_on_hand), 0)) != 0
LIMIT 20;
```

---

## Monitoring & Alerts

### Step 6.1: Configure Prometheus Metrics

**File**: `ProductInventorySyncMetrics.java`

```java
@Component
public class ProductInventorySyncMetrics {
    
    private final Counter syncSuccessCounter;
    private final Counter syncFailureCounter;
    private final Gauge discrepancyGauge;
    
    public ProductInventorySyncMetrics(MeterRegistry registry) {
        this.syncSuccessCounter = Counter.builder("inventory.sync.success")
            .description("Number of successful stock synchronizations")
            .register(registry);
        
        this.syncFailureCounter = Counter.builder("inventory.sync.failure")
            .description("Number of failed stock synchronizations")
            .register(registry);
        
        this.discrepancyGauge = Gauge.builder("inventory.stock.discrepancy", this, 
                value -> getCurrentDiscrepancyCount())
            .description("Current number of products with stock discrepancies")
            .register(registry);
    }
    
    public void recordSyncSuccess() {
        syncSuccessCounter.increment();
    }
    
    public void recordSyncFailure() {
        syncFailureCounter.increment();
    }
    
    private double getCurrentDiscrepancyCount() {
        // Query database for current discrepancies
        return discrepancyService.countDiscrepancies();
    }
}
```

### Step 6.2: Configure Alerts

**File**: `prometheus-alerts.yml`

```yaml
groups:
  - name: inventory_sync
    rules:
      - alert: HighStockSyncFailureRate
        expr: rate(inventory_sync_failure_total[5m]) > 0.1
        for: 5m
        labels:
          severity: critical
        annotations:
          summary: "High stock sync failure rate"
          description: "More than 10% of stock sync operations are failing"
      
      - alert: StockDiscrepancyDetected
        expr: inventory_stock_discrepancy > 10
        for: 10m
        labels:
          severity: warning
        annotations:
          summary: "Stock discrepancies detected"
          description: "{{ $value }} products have mismatched stock between systems"
      
      - alert: SyncJobNotRunning
        expr: time() - inventory_sync_last_run_timestamp > 7200
        labels:
          severity: warning
        annotations:
          summary: "Stock sync job hasn't run"
          description: "Scheduled sync job hasn't run in over 2 hours"
```

---

## Rollback Plan

### If Issues Occur:

```sql
-- 1. Disable scheduled sync (set to inactive)
UPDATE scheduled_jobs 
SET is_active = false 
WHERE job_name = 'stock_reconciliation';

-- 2. Revert migration (if needed)
DELETE FROM schema_version WHERE version = '1.1.0';

ALTER TABLE inventory_items 
DROP CONSTRAINT IF EXISTS fk_inventory_items_product;

DROP INDEX IF EXISTS idx_inventory_items_product_id;
DROP INDEX IF EXISTS idx_inventory_items_product_business_unique;

ALTER TABLE inventory_items 
DROP COLUMN IF EXISTS product_id;

-- 3. Restart application with previous version
./rollback-to-previous-version.sh

-- 4. Verify rollback
SELECT version, applied_at 
FROM schema_version 
ORDER BY applied_at DESC 
LIMIT 5;
```

---

## Timeline

| Phase | Duration | Key Deliverables |
|-------|----------|------------------|
| Phase 1: Database Schema | 2-3 days | Migration script, verified linkage |
| Phase 2: Domain Updates | 2 days | Updated entities, repository methods |
| Phase 3: Sync Service | 3-4 days | ProductInventorySyncService, tests |
| Phase 4: Testing | 3-4 days | Unit tests, integration tests passing |
| Phase 5: Deployment | 2-3 days | Production deployment, monitoring |
| **Total** | **12-16 days** | **Fully integrated system** |

---

## Success Criteria

✅ **Database**
- [ ] `inventory_items.product_id` column added
- [ ] Foreign key constraint created
- [ ] 95%+ of existing items matched to products

✅ **Code**
- [ ] `ProductInventorySyncService` implemented
- [ ] All invoice stock updates use sync service
- [ ] Scheduled reconciliation job running

✅ **Testing**
- [ ] 100% unit test coverage for sync logic
- [ ] Integration tests passing
- [ ] E2E tests covering invoice → stock flow

✅ **Monitoring**
- [ ] Metrics exposed to Prometheus
- [ ] Alerts configured
- [ ] Dashboard created

✅ **Documentation**
- [ ] Architecture docs updated
- [ ] API documentation updated
- [ ] Runbooks created

✅ **Production**
- [ ] Zero critical bugs
- [ ] Stock discrepancies < 1%
- [ ] Performance acceptable (< 100ms overhead)

---

**Guide Version**: 1.0  
**Last Updated**: 2025-10-11  
**Estimated Effort**: 2-3 weeks  
**Status**: Ready for implementation



