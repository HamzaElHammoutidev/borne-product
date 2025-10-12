# Context-Based API Architecture

## Overview

This document describes the context-based API architecture used throughout the BizSecure Portal application. This architecture eliminates the need for explicit enterprise IDs in API endpoints by leveraging JWT-based authentication context.

## Core Principles

### 1. **Automatic Context Resolution**
- The backend automatically determines the user's business/enterprise context from their JWT token
- No need to pass enterprise IDs explicitly in most API calls
- Cleaner, more secure API design

### 2. **Role-Based Context Switching**
- **Regular Users & Admins**: Automatically scoped to their business
- **SuperAdmins**: Can impersonate/view different enterprises using context headers

### 3. **Header-Based Context Override**
- For superadmin viewing specific enterprises, use `X-Enterprise-Context` header
- Backend validates that the user has permission to access that context

## Implementation Pattern

### Frontend Service Pattern

```typescript
class Service {
  async getResources(filters: Filters = {}): Promise<Result> {
    const queryParams = this.buildQueryParams(filters);
    
    // Add enterprise context header if needed (superadmin only)
    const options = filters.enterpriseId ? {
      headers: {
        'X-Enterprise-Context': filters.enterpriseId
      }
    } : {};
    
    return await fetchApi(`${this.baseUrl}?${queryParams}`, options);
  }
}
```

### Backend Controller Pattern

```java
@GetMapping
@PreAuthorize("hasRole('ADMIN') or hasRole('SUPERADMIN') or hasRole('USER')")
public ResponseEntity<ApiResponse<ListResponse>> listResources(
    @RequestHeader(value = "X-Enterprise-Context", required = false) String enterpriseContext,
    Pageable pageable) {
    
    // Get user's business context from JWT
    String businessId = SecurityUtils.getCurrentUserBusinessId();
    
    // For superadmin with context header, validate and use that context
    if (SecurityUtils.isSuperAdmin() && enterpriseContext != null) {
        SecurityUtils.validateEnterpriseAccess(enterpriseContext);
        businessId = enterpriseContext;
    }
    
    // Fetch resources filtered by business context
    ListResponse response = service.listResources(businessId, pageable);
    return successResponse("Resources retrieved successfully", response);
}
```

## API Endpoints Design

### ✅ Context-Based (Recommended)

```
GET  /api/products           // Auto-filtered by user's business
POST /api/products           // Auto-assigned to user's business
GET  /api/products/{id}      // Validates user has access
GET  /api/products/stats     // Stats for user's business

// With context header for superadmin
GET  /api/products
     Header: X-Enterprise-Context: {enterpriseId}
```

### ❌ URL-Based (Avoid)

```
// Don't do this - exposes enterprise IDs unnecessarily
GET /api/products/enterprise/{enterpriseId}
GET /api/products/enterprise/{enterpriseId}/stats
```

## Migration from URL-Based to Context-Based

### Before (URL-Based)
```typescript
// Frontend
await productService.getProductsByEnterprise(enterpriseId, filters);

// Backend
@GetMapping("/enterprise/{enterpriseId}")
public ResponseEntity<ApiResponse<ProductListResponse>> getEnterpriseProducts(
    @PathVariable UUID enterpriseId,
    Pageable pageable) {
    // Explicit enterprise ID in URL
}
```

### After (Context-Based)
```typescript
// Frontend
await productService.getProducts({
  ...filters,
  enterpriseId // Only used for superadmin context header
});

// Backend
@GetMapping
public ResponseEntity<ApiResponse<ProductListResponse>> listProducts(
    @RequestHeader(value = "X-Enterprise-Context", required = false) String enterpriseContext,
    Pageable pageable) {
    String businessId = SecurityUtils.getBusinessContext(enterpriseContext);
    // Use businessId for filtering
}
```

## Security Benefits

### 1. **Reduced Attack Surface**
- Enterprise IDs not exposed in URLs
- Harder to enumerate or guess enterprise data
- No direct access to other enterprises' data

### 2. **Automatic Authorization**
- JWT validation ensures user belongs to the business
- Context header validated before use
- No bypass possible through URL manipulation

### 3. **Audit Trail**
- All requests automatically logged with user context
- Enterprise context switches tracked
- Clear audit of superadmin actions

## Services Updated to Context-Based Pattern

### ✅ Implemented
1. **ClientService**
   - `getClients()` - Uses JWT context
   - `getClientsByEnterprise()` - Uses `X-Enterprise-Context` header

2. **ProductService**
   - `getProducts()` - Uses JWT context
   - `getProductsByEnterprise()` - Uses `X-Enterprise-Context` header
   - `getProductStats()` - Uses context header when provided

3. **InvoiceService**
   - `getInvoices()` - Uses JWT context
   - `getInvoicesByEnterprise()` - Uses `X-Enterprise-Context` header

### 🔄 To Be Migrated
- QuoteService (currently using URL-based)
- Any other services with `/enterprise/{id}` endpoints

## Backend Implementation Requirements

### 1. JWT Token Structure
```json
{
  "sub": "user@example.com",
  "businessId": "uuid-of-business",
  "role": "ADMIN",
  "enterprises": ["uuid-1", "uuid-2"], // For superadmin
  "iat": 1234567890,
  "exp": 1234567890
}
```

### 2. Security Utility Methods
```java
public class SecurityUtils {
    public static String getCurrentUserBusinessId() {
        // Extract from JWT
    }
    
    public static boolean isSuperAdmin() {
        // Check role in JWT
    }
    
    public static void validateEnterpriseAccess(String enterpriseId) {
        // Verify superadmin can access this enterprise
        if (!isSuperAdmin()) {
            throw new AccessDeniedException();
        }
        // Validate enterprise exists and is accessible
    }
    
    public static String getBusinessContext(String contextHeader) {
        String businessId = getCurrentUserBusinessId();
        
        if (isSuperAdmin() && contextHeader != null) {
            validateEnterpriseAccess(contextHeader);
            return contextHeader;
        }
        
        return businessId;
    }
}
```

### 3. Context Filter/Interceptor
```java
@Component
public class EnterpriseContextInterceptor implements HandlerInterceptor {
    @Override
    public boolean preHandle(HttpServletRequest request, 
                           HttpServletResponse response, 
                           Object handler) {
        String contextHeader = request.getHeader("X-Enterprise-Context");
        
        if (contextHeader != null) {
            // Validate and set in ThreadLocal for this request
            SecurityUtils.setEnterpriseContext(contextHeader);
            log.info("Enterprise context set: {}", contextHeader);
        }
        
        return true;
    }
    
    @Override
    public void afterCompletion(HttpServletRequest request,
                               HttpServletResponse response,
                               Object handler,
                               Exception ex) {
        // Clear ThreadLocal
        SecurityUtils.clearEnterpriseContext();
    }
}
```

## Testing Context-Based APIs

### Unit Tests
```java
@Test
public void testListProducts_WithUserContext() {
    // Mock JWT with businessId
    when(securityUtils.getCurrentUserBusinessId())
        .thenReturn("test-business-id");
    
    ResponseEntity<ApiResponse<ProductListResponse>> response = 
        controller.listProducts(null, PageRequest.of(0, 20));
    
    // Verify products filtered by business
    verify(service).listProducts("test-business-id", any());
}

@Test
public void testListProducts_SuperAdminWithContext() {
    when(securityUtils.isSuperAdmin()).thenReturn(true);
    when(securityUtils.validateEnterpriseAccess(anyString()))
        .thenReturn(true);
    
    String enterpriseId = "other-enterprise-id";
    ResponseEntity<ApiResponse<ProductListResponse>> response = 
        controller.listProducts(enterpriseId, PageRequest.of(0, 20));
    
    // Verify products filtered by context enterprise
    verify(service).listProducts(enterpriseId, any());
}
```

### Integration Tests
```typescript
describe('ProductService - Context-Based', () => {
  it('should fetch products with user context', async () => {
    const products = await productService.getProducts();
    
    // Should not include X-Enterprise-Context header
    expect(lastRequestHeaders).not.toHaveProperty('X-Enterprise-Context');
  });
  
  it('should fetch products with superadmin context', async () => {
    const enterpriseId = 'test-enterprise-123';
    const products = await productService.getProducts({
      enterpriseId
    });
    
    // Should include context header
    expect(lastRequestHeaders['X-Enterprise-Context']).toBe(enterpriseId);
  });
});
```

## Best Practices

### 1. **Always Use Context in Services**
```typescript
// ✅ Good
async getProducts(filters: ProductFilters) {
  const options = filters.enterpriseId ? {
    headers: { 'X-Enterprise-Context': filters.enterpriseId }
  } : {};
  return await fetchApi(`${this.baseUrl}`, options);
}

// ❌ Bad
async getProductsByEnterprise(enterpriseId: string) {
  return await fetchApi(`${this.baseUrl}/enterprise/${enterpriseId}`);
}
```

### 2. **Validate Context in Backend**
```java
// ✅ Good
String businessId = SecurityUtils.getBusinessContext(enterpriseContext);
// Includes validation

// ❌ Bad
String businessId = enterpriseContext != null ? enterpriseContext : getCurrentUser().getBusinessId();
// No validation
```

### 3. **Log Context Switches**
```java
if (enterpriseContext != null && !enterpriseContext.equals(currentBusinessId)) {
    auditLog.log("SuperAdmin context switch", 
                 currentUser, 
                 currentBusinessId, 
                 enterpriseContext);
}
```

### 4. **Handle Context in Error Messages**
```typescript
try {
  await productService.getProducts({ enterpriseId });
} catch (error) {
  if (error.code === 'FORBIDDEN') {
    toast.error('You do not have access to this enterprise');
  }
}
```

## Migration Checklist

- [ ] Update JWT structure to include businessId
- [ ] Implement SecurityUtils helper methods
- [ ] Add EnterpriseContextInterceptor
- [ ] Update all controllers to use context
- [ ] Migrate frontend services
- [ ] Update API documentation
- [ ] Add integration tests
- [ ] Update error handling
- [ ] Audit log context switches
- [ ] Remove old `/enterprise/{id}` endpoints

## References

- [JWT Best Practices](https://tools.ietf.org/html/rfc8725)
- [RESTful API Design](https://restfulapi.net/)
- [Spring Security Context](https://docs.spring.io/spring-security/reference/servlet/authentication/architecture.html)

## Support

For questions about context-based API architecture:
- Check existing implementations in ClientService or ProductService
- Review SecurityUtils in the backend
- Contact the architecture team

