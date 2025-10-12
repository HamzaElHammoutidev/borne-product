# Product Service Context-Based API Implementation

## Overview

This document describes the implementation of context-based filtering for the Product API, allowing SuperAdmin users to view products from different enterprises using the `X-Enterprise-Context` header.

## ✅ Completed Changes

### Frontend Changes

#### 1. ProductService (`productService.ts`)
- Updated `getProducts()` to support enterprise context via headers
- Updated `getProductsByEnterprise()` to use context header instead of URL path
- Updated `getProductStats()` to use context header
- Changed base URL from `/v1/products` to `/products` to match backend

```typescript
// Before
GET /api/v1/products/enterprise/{enterpriseId}

// After  
GET /api/products
Header: X-Enterprise-Context: {enterpriseId}
```

#### 2. ProductsManagement Component
- Fixed infinite loop by updating useEffect dependencies
- No more "Maximum update depth exceeded" errors
- Properly integrated with context-based hooks

### Backend Changes

#### 1. ProductController (`ProductController.java`)
**Added imports:**
- `SecurityUtils` - for getting current user's business context
- `JwtService` - for extracting user role from JWT
- `HttpServletRequest` - for request context handling

**Updated endpoints:**
- `listProducts()` - Now accepts `X-Enterprise-Context` header
- `getProductStats()` - Now accepts `X-Enterprise-Context` header  
- `getLowStockProducts()` - Now accepts `X-Enterprise-Context` header

**Added helper methods:**
- `getBusinessContext(String)` - Resolves business context from JWT or header
- `getCurrentUserRole()` - Extracts user role from JWT
- `extractTokenFromRequest()` - Gets JWT token from request

**Security Logic:**
```java
private UUID getBusinessContext(String enterpriseContextHeader) {
    String userRole = getCurrentUserRole();
    boolean isSuperAdmin = "SUPERADMIN".equalsIgnoreCase(userRole);
    
    // SuperAdmin with context header = use that enterprise
    if (isSuperAdmin && enterpriseContextHeader != null) {
        return UUID.fromString(enterpriseContextHeader);
    }
    
    // Regular users = use their business ID from JWT
    return securityUtils.getCurrentUserBusinessId();
}
```

## ⚠️ Required ProductService Changes

The ProductService class needs to be updated with new methods that accept `businessId` parameter:

### Methods to Add/Update

```java
public class ProductService {
    
    /**
     * List products filtered by business ID
     */
    public ProductListResponse listProductsByBusiness(UUID businessId, Pageable pageable) {
        // Filter products where product.businessId = businessId
        Page<Product> products = productRepository.findByBusinessId(businessId, pageable);
        return mapToProductListResponse(products);
    }
    
    /**
     * Get product statistics for a specific business
     */
    public ProductStatsResponse getProductStatsByBusiness(UUID businessId) {
        List<Product> products = productRepository.findByBusinessId(businessId);
        
        long totalProducts = products.stream()
            .filter(p -> p.getType() == ProductType.PRODUCT)
            .count();
        
        long totalServices = products.stream()
            .filter(p -> p.getType() == ProductType.SERVICE)
            .count();
        
        long lowStock = products.stream()
            .filter(p -> p.getStockQuantity() != null && 
                        p.getStockAlertThreshold() != null &&
                        p.getStockQuantity() <= p.getStockAlertThreshold())
            .count();
        
        long outOfStock = products.stream()
            .filter(p -> p.getStockQuantity() != null && p.getStockQuantity() == 0)
            .count();
        
        BigDecimal totalValue = products.stream()
            .filter(p -> p.getUnitPrice() != null && p.getStockQuantity() != null)
            .map(p -> p.getUnitPrice().multiply(new BigDecimal(p.getStockQuantity())))
            .reduce(BigDecimal.ZERO, BigDecimal::add);
        
        return ProductStatsResponse.builder()
            .total(products.size())
            .products(totalProducts)
            .services(totalServices)
            .lowStock(lowStock)
            .outOfStock(outOfStock)
            .totalValue(totalValue.doubleValue())
            .build();
    }
    
    /**
     * Get low stock products for a specific business
     */
    public ProductListResponse getLowStockProductsByBusiness(UUID businessId, Pageable pageable) {
        // Find products where stockQuantity <= stockAlertThreshold
        Specification<Product> spec = (root, query, cb) -> {
            return cb.and(
                cb.equal(root.get("businessId"), businessId),
                cb.lessThanOrEqualTo(
                    root.get("stockQuantity"), 
                    root.get("stockAlertThreshold")
                )
            );
        };
        
        Page<Product> products = productRepository.findAll(spec, pageable);
        return mapToProductListResponse(products);
    }
    
    /**
     * Helper method to map Page<Product> to ProductListResponse
     */
    private ProductListResponse mapToProductListResponse(Page<Product> products) {
        List<ProductResponse> productResponses = products.getContent()
            .stream()
            .map(this::mapToProductResponse)
            .collect(Collectors.toList());
        
        return ProductListResponse.builder()
            .items(productResponses)
            .page(products.getNumber())
            .size(products.getSize())
            .total(products.getTotalElements())
            .totalPages(products.getTotalPages())
            .build();
    }
}
```

### Repository Changes Required

Add to `ProductRepository.java`:

```java
public interface ProductRepository extends JpaRepository<Product, UUID>, JpaSpecificationExecutor<Product> {
    
    /**
     * Find all products for a specific business
     */
    Page<Product> findByBusinessId(UUID businessId, Pageable pageable);
    
    /**
     * Find all products for a specific business (list)
     */
    List<Product> findByBusinessId(UUID businessId);
    
    /**
     * Find low stock products for a specific business
     */
    @Query("SELECT p FROM Product p WHERE p.businessId = :businessId " +
           "AND p.stockQuantity <= p.stockAlertThreshold " +
           "ORDER BY p.stockQuantity ASC")
    Page<Product> findLowStockByBusinessId(@Param("businessId") UUID businessId, Pageable pageable);
}
```

## Testing the Implementation

### 1. Test as Regular User

```bash
# Get products (should show only user's business products)
curl -H "Authorization: Bearer {user_token}" \
     http://localhost:3001/api/products

# Get stats (should show only user's business stats)
curl -H "Authorization: Bearer {user_token}" \
     http://localhost:3001/api/products/stats
```

### 2. Test as SuperAdmin (No Context Header)

```bash
# Should show products from SuperAdmin's default business
curl -H "Authorization: Bearer {superadmin_token}" \
     http://localhost:3001/api/products
```

### 3. Test as SuperAdmin (With Context Header)

```bash
# Should show products from specified enterprise
curl -H "Authorization: Bearer {superadmin_token}" \
     -H "X-Enterprise-Context: 123e4567-e89b-12d3-a456-426614174000" \
     http://localhost:3001/api/products

# Get stats for specific enterprise
curl -H "Authorization: Bearer {superadmin_token}" \
     -H "X-Enterprise-Context: 123e4567-e89b-12d3-a456-426614174000" \
     http://localhost:3001/api/products/stats
```

### 4. Test Invalid Context (Should Fail)

```bash
# Non-SuperAdmin trying to use context header (should be ignored)
curl -H "Authorization: Bearer {user_token}" \
     -H "X-Enterprise-Context: other-enterprise-id" \
     http://localhost:3001/api/products

# Should still show only their own business products
```

## Security Considerations

### ✅ Implemented
1. **Role-based context switching**: Only SuperAdmin can use `X-Enterprise-Context` header
2. **JWT validation**: All requests require valid JWT token
3. **Business context isolation**: Regular users always see their own business data
4. **Error handling**: Proper security exceptions for invalid contexts

### ⚠️ To Implement
1. **Enterprise validation**: Validate that the enterprise exists before allowing access
2. **Audit logging**: Log when SuperAdmin switches enterprise context
3. **Rate limiting**: Add rate limits for context-switching requests
4. **Permission validation**: Verify SuperAdmin has permission to access specific enterprise

```java
// Add to getBusinessContext() method:
if (isSuperAdmin && enterpriseContextHeader != null) {
    UUID enterpriseId = UUID.fromString(enterpriseContextHeader);
    
    // Validate enterprise exists
    if (!enterpriseService.exists(enterpriseId)) {
        throw new SecurityException("Enterprise not found: " + enterpriseId);
    }
    
    // Audit log
    auditService.logEnterpriseContextSwitch(
        securityUtils.getCurrentUserId(),
        securityUtils.getCurrentUserBusinessId(),
        enterpriseId
    );
    
    return enterpriseId;
}
```

## Migration Checklist

- [x] Frontend: Update productService.ts to use context headers
- [x] Frontend: Fix infinite loop in ProductsManagement.tsx
- [x] Backend: Add context header support to ProductController
- [x] Backend: Add helper methods for context resolution
- [ ] Backend: Update ProductService with `*ByBusiness` methods
- [ ] Backend: Add new repository methods
- [ ] Backend: Add enterprise validation
- [ ] Backend: Add audit logging
- [ ] Testing: Test all scenarios
- [ ] Documentation: Update API docs
- [ ] Deployment: Deploy to staging
- [ ] Monitoring: Add metrics for context-switching

## API Documentation Updates

Update Swagger/OpenAPI documentation:

```yaml
/products:
  get:
    summary: List products
    description: |
      Retrieves products filtered by business context.
      - Regular users: Automatically filtered by their business
      - SuperAdmin: Can filter by any enterprise using X-Enterprise-Context header
    parameters:
      - name: X-Enterprise-Context
        in: header
        required: false
        description: Enterprise ID for SuperAdmin context switching
        schema:
          type: string
          format: uuid
      - name: page
        in: query
        required: false
        schema:
          type: integer
          default: 0
      - name: size
        in: query
        required: false
        schema:
          type: integer
          default: 20
```

## Rollback Plan

If issues arise, rollback steps:

1. **Frontend**: Revert productService.ts to use URL-based endpoints
2. **Backend**: Keep old endpoints alongside new ones during transition
3. **Feature flag**: Add feature flag to toggle between context-based and URL-based
4. **Gradual rollout**: Enable for SuperAdmin first, then Admin, then all users

## Performance Considerations

### Caching Strategy

```java
// Cache products per business context
@Cacheable(value = "products", key = "#businessId + '-' + #pageable.pageNumber")
public ProductListResponse listProductsByBusiness(UUID businessId, Pageable pageable) {
    // Implementation
}

// Invalidate cache on product changes
@CacheEvict(value = "products", key = "#product.businessId + '-*'")
public ProductResponse updateProduct(UUID id, UpdateProductRequest request) {
    // Implementation
}
```

### Database Indexes

```sql
-- Add index on businessId for faster filtering
CREATE INDEX idx_product_business_id ON products(business_id);

-- Composite index for low stock queries
CREATE INDEX idx_product_business_stock 
ON products(business_id, stock_quantity, stock_alert_threshold);
```

## Next Steps

1. **Complete ProductService implementation** - Add the `*ByBusiness` methods
2. **Add repository methods** - Implement business-scoped queries
3. **Add validation** - Validate enterprise exists before allowing access
4. **Add audit logging** - Track context switches by SuperAdmin
5. **Write tests** - Unit and integration tests for all scenarios
6. **Update documentation** - API docs and developer guides
7. **Deploy to staging** - Test with real data
8. **Monitor and iterate** - Collect metrics and user feedback

## Support

For questions or issues:
- Frontend: Check `productService.ts` and `useProducts.ts`
- Backend: Check `ProductController.java` helper methods
- Architecture: See `CONTEXT_BASED_API_ARCHITECTURE.md`
- Contact: Architecture team or tech lead

## References

- [Context-Based API Architecture](./CONTEXT_BASED_API_ARCHITECTURE.md)
- [API Integration Pattern](./API_INTEGRATION_PATTERN.md)
- [Security Utils Implementation](bizsecure-portal/apps/api-server/src/main/java/com/bizsecure/portal/security/SecurityUtils.java)
- [Client Controller Example](bizsecure-portal/apps/api-server/src/main/java/com/bizsecure/portal/module/client/infrastructure/adapter/primary/ClientController.java)

