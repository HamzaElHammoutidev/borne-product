# Quick API Test - Catalog Products

## Prerequisites

1. Start the application (catalog auto-seeds):
   ```bash
   cd apps/api-server
   mvn spring-boot:run -Dspring-boot.run.profiles=dev
   ```

2. Get your auth token (login as superadmin):
   ```bash
   curl -X POST http://localhost:8080/api/auth/login \
     -H 'Content-Type: application/json' \
     -d '{
       "email": "superadmin@bizsecure.com",
       "password": "Admin@123"
     }'
   ```

## Test Catalog Products

### ✅ Correct API Calls (0-based pagination!)

```bash
# Export your token for easier testing
TOKEN="eyJhbGciOiJIUzI1NiJ9..."

# 1. Get ALL products (superadmin, no business filter)
curl "http://localhost:8080/api/v1/catalog/products?page=0&size=20&sortBy=name&sortOrder=asc" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" | jq

# 2. Get products for BizSecure Portal business
curl "http://localhost:8080/api/v1/catalog/products?page=0&size=20&sortBy=name&sortOrder=asc" \
  -H "Authorization: Bearer $TOKEN" \
  -H "X-Business-Id: 123e4567-e89b-12d3-a456-426614174000" \
  -H "Content-Type: application/json" | jq

# 3. Get products for TechMaghreb business
curl "http://localhost:8080/api/v1/catalog/products?page=0&size=20&sortBy=name&sortOrder=asc" \
  -H "Authorization: Bearer $TOKEN" \
  -H "X-Business-Id: 123e4567-e89b-12d3-a456-426614174001" \
  -H "Content-Type: application/json" | jq

# 4. Get product statistics (all businesses)
curl "http://localhost:8080/api/v1/catalog/products/stats" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" | jq

# 5. Get product statistics (BizSecure Portal only)
curl "http://localhost:8080/api/v1/catalog/products/stats" \
  -H "Authorization: Bearer $TOKEN" \
  -H "X-Business-Id: 123e4567-e89b-12d3-a456-426614174000" \
  -H "Content-Type: application/json" | jq
```

### ❌ Common Mistakes

```bash
# Wrong: page=1 (this is the SECOND page, will be empty if you only have 8 products!)
curl "http://localhost:8080/api/v1/catalog/products?page=1&size=20" ...

# Wrong: port 3001 (API is on 8080)
curl "http://localhost:3001/api/v1/catalog/products" ...

# Correct: page=0 and port 8080
curl "http://localhost:8080/api/v1/catalog/products?page=0&size=20" ...
```

## Expected Response

```json
{
  "success": true,
  "message": "Products retrieved successfully",
  "data": {
    "content": [
      {
        "id": "uuid",
        "name": "Business Consulting",
        "sku": null,
        "code": "CONS-BIZ-HR",
        "description": "Strategic business consulting service",
        "type": "SERVICE",
        "unitPrice": 150.00,
        "costPrice": 50.00,
        "vatRate": 20,
        "categoryId": "uuid",
        "businessId": "123e4567-e89b-12d3-a456-426614174000",
        "trackInventory": false,
        "stockQuantity": null,
        "unit": "hour",
        "isActive": true
      },
      {
        "id": "uuid",
        "name": "Dell XPS 13 Laptop",
        "sku": "DELL-XPS13-2025",
        "description": "High-performance ultrabook with 13-inch display",
        "type": "PRODUCT",
        "unitPrice": 1299.99,
        "costPrice": 950.00,
        "vatRate": 20,
        "categoryId": "uuid",
        "businessId": "123e4567-e89b-12d3-a456-426614174000",
        "trackInventory": true,
        "stockQuantity": 15,
        "stockAlertThreshold": 5,
        "isActive": true
      }
      // ... more products
    ],
    "pageable": {
      "pageNumber": 0,
      "pageSize": 20
    },
    "totalElements": 8,
    "totalPages": 1,
    "last": true,
    "first": true
  },
  "timestamp": "2025-01-09T12:00:00"
}
```

## Products Seeded Per Business

### BizSecure Portal (123e4567-e89b-12d3-a456-426614174000)

**Products:**
1. Dell XPS 13 Laptop (SKU: DELL-XPS13-2025)
2. MacBook Pro 14" (SKU: APPLE-MBP14-2025)
3. iPhone 15 Pro (SKU: APPLE-IP15PRO)
4. Samsung Galaxy S24 (SKU: SAMSUNG-S24)
5. Office Chair Ergonomic (SKU: CHAIR-ERG-001)

**Services:**
6. Business Consulting (Code: CONS-BIZ-HR)
7. IT Consulting (Code: CONS-IT-HR)
8. Software Training Session (Code: TRAIN-SW-DAY)

**Total: 8 items**

### TechMaghreb Solutions (123e4567-e89b-12d3-a456-426614174001)

Same 8 products/services

**Grand Total: 16 items across both businesses**

## Pagination Reference

| Page | Description | URL Parameter |
|------|-------------|---------------|
| 0    | First page  | `?page=0`     |
| 1    | Second page | `?page=1`     |
| 2    | Third page  | `?page=2`     |

**Remember**: Spring Data uses **0-based indexing**!

## Business IDs

| Business Name           | UUID                                   |
|------------------------|----------------------------------------|
| BizSecure Portal       | `123e4567-e89b-12d3-a456-426614174000` |
| TechMaghreb Solutions  | `123e4567-e89b-12d3-a456-426614174001` |

---

## Troubleshooting

### Empty response with page=1?

✅ **Use page=0** for the first page!

### Connection refused?

✅ **Use port 8080** (not 3001)

### "Business ID required" error?

✅ Add the `X-Business-Id` header (unless you're superadmin viewing all products)

### No products found?

1. Check startup logs for seeding confirmation
2. Run `mvn clean spring-boot:run` to ensure fresh database
3. Verify you're using the dev profile

