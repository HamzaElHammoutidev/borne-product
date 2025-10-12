# 🚀 Quick Start Guide - BizSecure Invoice Portal

## Start the Application

```bash
cd apps/api-server
mvn spring-boot:run -Dspring-boot.run.profiles=dev
```

That's it! The application will:
1. ✅ Start on **port 3001**
2. ✅ Create an in-memory H2 database
3. ✅ Automatically seed **all foundational data**:
   - Users (superadmin, admins, users)
   - 15 Moroccan businesses
   - **Catalog products & categories** (16 products total)
   - Promotions
   - Numbering sequences

## Verify Data Was Seeded

```bash
./verify-catalog-seeding.sh
```

Expected output: `✅ CATALOG SEEDING VERIFICATION PASSED!`

## Login Credentials

**Superadmin:**
- Email: `superadmin@bizsecure.com`
- Password: `Password123`

## API Access

- **Base URL:** http://localhost:3001/api
- **H2 Console:** http://localhost:3001/api/h2-console
- **Swagger UI:** http://localhost:3001/api/swagger-ui.html

## Quick API Test

```bash
# 1. Login
TOKEN=$(curl -s -X POST http://localhost:3001/api/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"superadmin@bizsecure.com","password":"Password123"}' \
  | jq -r '.data.token')

# 2. Get all products
curl "http://localhost:3001/api/v1/catalog/products?page=0&size=20" \
  -H "Authorization: Bearer $TOKEN" | jq

# 3. Get products for BizSecure Portal business
curl "http://localhost:3001/api/v1/catalog/products?page=0&size=20" \
  -H "Authorization: Bearer $TOKEN" \
  -H "X-Business-Id: 123e4567-e89b-12d3-a456-426614174000" | jq
```

## Important Notes

⚠️ **Pagination is 0-based:** Use `page=0` for the first page, not `page=1`

⚠️ **Port 3001:** The API runs on port 3001 with `/api` context path

✅ **Auto-seeding:** Catalog products seed automatically - no scripts needed!

## Documentation

- `AUTOMATIC_SEEDING_README.md` - Complete seeding documentation
- `QUICK_API_TEST_CATALOG.md` - API testing examples  
- `CATALOG_AUTO_SEEDING_VERIFIED.md` - Verification report
- `verify-catalog-data.sql` - SQL queries for H2 console

## What Gets Seeded?

### Foundational Data (Always)
- ✅ 1 Superadmin
- ✅ 15 Businesses (Moroccan companies)
- ✅ 16 Catalog Products (8 per business):
  - Dell XPS 13 Laptop
  - MacBook Pro 14"
  - iPhone 15 Pro
  - Samsung Galaxy S24
  - Office Chair Ergonomic
  - Business Consulting (service)
  - IT Consulting (service)
  - Software Training Session (service)
- ✅ 8 Categories (Electronics, Services, etc.)
- ✅ 6 Promotions
- ✅ 45 Numbering Sequences (3 per business)

### Transactional Data (Disabled by default)
- ❌ Clients
- ❌ Invoices
- ❌ Quotes

To enable: Set `seeding.transactional.enabled: true` in `application-dev.yml`

## Troubleshooting

### Application won't start?
```bash
# Kill any existing process
pkill -f spring-boot:run

# Start fresh
cd apps/api-server
mvn clean spring-boot:run -Dspring-boot.run.profiles=dev
```

### No products found?
Check startup logs for catalog seeding:
```bash
grep -i "catalog.*seed" /tmp/app-startup-final.log
```

Should see: `✓ Catalog data seeding completed successfully`

### Login fails?
- Email: `superadmin@bizsecure.com` 
- Password: `Password123` (case sensitive)

## Need Help?

1. Check `AUTOMATIC_SEEDING_README.md` for complete documentation
2. Run `./verify-catalog-seeding.sh` to verify data
3. Access H2 Console: http://localhost:3001/api/h2-console
4. Use queries from `verify-catalog-data.sql`

---

**Happy coding! 🎉**

