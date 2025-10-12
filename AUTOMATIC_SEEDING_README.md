# 🌱 Automatic Data Seeding

## Overview

The BizSecure Portal **automatically seeds data on startup** in development mode. No manual scripts or API calls required!

## What Gets Seeded Automatically?

### ✅ FOUNDATIONAL DATA (Default: ENABLED)

When you start the application with `profile=dev`, the following data is **automatically seeded**:

1. **Users** (Authentication)
   - Superadmin account
   - Admin accounts for each business
   - Regular user accounts

2. **Businesses** (Multi-tenant Foundation)
   - 15 Moroccan businesses with complete details
   - Each business has full profile (ICE, RC, CNSS, IF, Patent)
   - Active subscriptions and proper configuration

3. **Catalog** (Products & Categories)
   - **Categories**: Hierarchical structure (Electronics, Services, Office Supplies, etc.)
   - **Products**: ~8 products per business (laptops, phones, office supplies, etc.)
   - **Promotions**: Active promotional codes (SUMMER2025, VIP15, WELCOME10)
   - Total: **~16 products** (8 for BizSecure Portal + 8 for TechMaghreb)

4. **Numbering Sequences**
   - Invoice sequences (format: 2025-INV-00001)
   - Quote sequences (format: 2025-QT-00001)
   - Credit Note sequences (format: 2025-CN-00001)

### ❌ TRANSACTIONAL DATA (Default: DISABLED)

The following data is **NOT seeded by default** (to keep the DB clean for testing):

- Clients
- Invoices
- Quotes

You can enable this by setting `seeding.transactional.enabled=true`.

---

## How It Works

### Automatic Seeding on Startup

```java
// DataSeederConfig.java - Runs on application startup (profile=dev)

1. Users are seeded first (foundation)
2. Businesses are seeded next (depends on users)
3. Catalog is seeded automatically (depends on businesses)
   ↳ Categories for each business
   ↳ Products for each business
   ↳ Promotions for each business
```

### Configuration

**File**: `apps/api-server/src/main/resources/application-dev.yml`

```yaml
seeding:
  auth-business:
    enabled: true    # ✅ Seeds Users + Businesses + Catalog
  transactional:
    enabled: false   # ❌ Skips Clients + Invoices
```

### Environment Variable Override

You can override the configuration with environment variables:

```bash
# Foundational only (default - recommended for development)
SEED_AUTH_BUSINESS=true SEED_TRANSACTIONAL=false mvn spring-boot:run -Dspring-boot.run.profiles=dev

# Full seed (with clients and invoices)
SEED_AUTH_BUSINESS=true SEED_TRANSACTIONAL=true mvn spring-boot:run -Dspring-boot.run.profiles=dev

# No seeding
SEED_AUTH_BUSINESS=false mvn spring-boot:run -Dspring-boot.run.profiles=dev
```

---

## Verifying Catalog Data

### 1. Check Startup Logs

When the application starts, you'll see:

```
========================================
🌱 DATA SEEDING CONFIGURATION
========================================
  Foundational Data (Users + Businesses + Catalog): true
  Transactional Data (Clients + Invoices): false
========================================
Seeding FOUNDATIONAL data (Auth, Business, Catalog)...
✓ Users seeded
✓ Businesses seeded
✓ Catalog (categories & products) seeded
✅ Foundational data seeding completed
```

### 2. Test the API

**Important**: The API uses **0-based pagination**! Use `page=0` for the first page.

```bash
# Get all products for BizSecure Portal business
curl 'http://localhost:8080/api/v1/catalog/products?page=0&size=20&sortBy=name&sortOrder=asc' \
  -H 'Authorization: Bearer YOUR_TOKEN' \
  -H 'X-Business-Id: 123e4567-e89b-12d3-a456-426614174000' \
  -H 'Content-Type: application/json'

# As superadmin, get ALL products (no X-Business-Id header)
curl 'http://localhost:8080/api/v1/catalog/products?page=0&size=20' \
  -H 'Authorization: Bearer YOUR_TOKEN' \
  -H 'Content-Type: application/json'
```

### 3. Expected Results

**BizSecure Portal Business** (`123e4567-e89b-12d3-a456-426614174000`):
- Dell XPS 13 Laptop
- MacBook Pro 14"
- iPhone 15 Pro
- Samsung Galaxy S24
- Office Chair Ergonomic
- Business Consulting (service)
- IT Consulting (service)
- Software Training Session (service)

**TechMaghreb Business** (`123e4567-e89b-12d3-a456-426614174001`):
- Same 8 products seeded

**Total**: 16 products across 2 businesses

---

## Idempotency

The seeding is **fully idempotent**:

- ✅ Running the app multiple times won't duplicate data
- ✅ Uses "find-or-create" pattern
- ✅ Safe to restart the application
- ✅ Checks for existing data before seeding

---

## Port Configuration

The application runs on:
- **API Server**: `http://localhost:8080`
- **Web Client**: `http://localhost:3000`

Make sure you're using the correct port when testing!

---

## Common Issues

### Issue 1: "No products found"

**Cause**: You're using `page=1` instead of `page=0`

**Solution**: The API uses 0-based pagination. Use `page=0` for the first page:
```bash
# ❌ Wrong (page 1 is the second page!)
?page=1&size=20

# ✅ Correct (page 0 is the first page)
?page=0&size=20
```

### Issue 2: "Connection refused on port 3001"

**Cause**: Wrong port number

**Solution**: The API runs on port `8080`, not `3001`:
```bash
# ❌ Wrong port
http://localhost:3001/api/v1/catalog/products

# ✅ Correct port
http://localhost:8080/api/v1/catalog/products
```

### Issue 3: "Catalog data not seeded"

**Cause**: Database might be persisted from a previous run

**Solution**: Clean the database and restart:
```bash
cd apps/api-server
mvn clean spring-boot:run -Dspring-boot.run.profiles=dev
```

The H2 in-memory database is recreated on each startup, so `mvn clean` ensures a fresh start.

---

## Summary

✅ **Catalog products ARE seeded automatically** when you start the app  
✅ **No scripts needed** - just run the application normally  
✅ **Always seeded together** with users and businesses (foundational data)  
✅ **Use page=0** for the first page of results  
✅ **Port 8080** for the API server  

**Just start the app and the data will be there!**

```bash
cd apps/api-server
mvn spring-boot:run -Dspring-boot.run.profiles=dev
```

