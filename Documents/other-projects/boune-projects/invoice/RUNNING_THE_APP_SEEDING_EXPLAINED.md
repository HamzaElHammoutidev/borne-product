# 🚀 Running the App - Seeding Behavior Explained

## Overview

This document explains **exactly what happens** when you run the BizSecure application and how to control the database seeding behavior.

---

## 🎯 TL;DR - Quick Answer

### **Default Behavior (NEW - After Our Changes):**

✅ **When you run the app in `dev` profile, it NOW seeds:**
- ✅ Users (auth data)
- ✅ Businesses (Acme SARL, Boune SARL)
- ✅ Business Settings
- ✅ Numbering Sequences

❌ **It does NOT seed:**
- ❌ Clients
- ❌ Invoices
- ❌ Quotes
- ❌ Products
- ❌ Stock movements
- ❌ Payments
- ❌ Any other transactional data

**This is exactly what you asked for!** ✅

---

## 📋 Different Ways to Run the App

### **Option 1: Dev Profile with H2 (In-Memory Database)**

**Command:**
```bash
cd bizsecure-portal/apps/api-server
./mvnw spring-boot:run
```

**What Happens:**
1. ✅ Uses H2 in-memory database
2. ✅ Creates schema from entities (Hibernate DDL)
3. ✅ Runs auto-seeders in `DataSeederConfig`:
   - Seeds **auth + business data** (users, businesses, settings, sequences)
   - **DOES NOT** seed transactional data (clients, invoices, etc.)
4. ✅ Data persists only while app is running
5. ✅ On restart, database is recreated fresh

**Pros:**
- Fast startup
- No external database needed
- Clean state on every restart

**Cons:**
- Data lost on restart
- Can't test PostgreSQL-specific features
- Limited for integration testing

---

### **Option 2: Local PostgreSQL Profile (Recommended for Testing)**

**Command:**
```bash
cd bizsecure-portal/apps/api-server

# Start with local-postgres profile
./mvnw spring-boot:run -Dspring.profiles.active=local-postgres
```

**Prerequisites:**
- PostgreSQL running locally (or via Docker)
- Database created: `createdb bizsecure`

**What Happens:**
1. ✅ Connects to PostgreSQL (localhost:5432/bizsecure)
2. ✅ Runs Flyway migrations (creates schema)
3. ✅ Runs auto-seeders:
   - Seeds **auth + business data only**
   - **DOES NOT** seed transactional data
4. ✅ Data persists across restarts
5. ✅ Perfect for testing Business Module

**Pros:**
- Real PostgreSQL database
- Data persists across restarts
- Test migrations and PostgreSQL features
- Ideal for Business Module testing

**Cons:**
- Requires PostgreSQL setup
- Need to manage database manually

---

### **Option 3: Disable ALL Auto-Seeding**

**Command:**
```bash
# Run without dev profile (no auto-seeding)
./mvnw spring-boot:run -Dspring.profiles.active=local-postgres

# Then manually seed using SQL script
psql -d bizsecure -f src/main/resources/db/seeds/seed_auth_and_business_only.sql
```

**What Happens:**
1. ✅ App starts with NO auto-seeding
2. ✅ You control exactly what gets seeded
3. ✅ Run SQL scripts manually when needed

---

### **Option 4: Enable Full Seeding (All Data)**

**Command:**
```bash
# Run with transactional seeding enabled
./mvnw spring-boot:run -Dseeding.transactional.enabled=true
```

**What Happens:**
1. ✅ Seeds auth + business data
2. ✅ Seeds **ALL** transactional data (clients, invoices, quotes, products, etc.)
3. ✅ Useful for full demo/testing

---

## 🎛️ Seeding Control Flags

### **Configuration Properties:**

```yaml
# In application-dev.yml or application-local-postgres.yml
seeding:
  auth-business:
    enabled: true    # Seed users and businesses
  transactional:
    enabled: false   # Seed clients, invoices, etc.
```

### **Override via Environment Variables:**

```bash
# Auth + Business only (default)
export SEEDING_AUTH_BUSINESS_ENABLED=true
export SEEDING_TRANSACTIONAL_ENABLED=false
./mvnw spring-boot:run

# Full seeding (all data)
export SEEDING_AUTH_BUSINESS_ENABLED=true
export SEEDING_TRANSACTIONAL_ENABLED=true
./mvnw spring-boot:run

# No auto-seeding
export SEEDING_AUTH_BUSINESS_ENABLED=false
./mvnw spring-boot:run
```

### **Override via Command Line:**

```bash
# Auth + Business only
./mvnw spring-boot:run \
  -Dseeding.auth-business.enabled=true \
  -Dseeding.transactional.enabled=false

# Full seeding
./mvnw spring-boot:run \
  -Dseeding.transactional.enabled=true
```

---

## 📊 What Gets Seeded (Default: Auth + Business Only)

### ✅ **Seeded by Default:**

**4 Users:**
```
1. admin@bizsecure.ma     | superadmin | Password: Admin@123
2. bootstrap@bizsecure.ma | superadmin | (system user)
3. owner@acme.ma          | admin      | Password: Acme@123
4. owner@boune.ma         | admin      | Password: Boune@123
```

**2 Businesses:**
```
1. Acme SARL
   - Location: Casablanca, Morocco
   - Industry: Technology
   - ICE: 002123456789012
   - Owner: owner@acme.ma

2. Boune SARL
   - Location: Rabat, Morocco
   - Industry: Consulting
   - ICE: 002987654321098
   - Owner: owner@boune.ma
```

**2 Business Settings:**
```
Both configured for Morocco:
- VAT: 20%
- Currency: MAD
- Quote validity: 30 days
- Payment terms: 30 days
```

**6 Numbering Sequences:**
```
For each business (Acme, Boune):
- Invoice: INV-2025-00001
- Quote: QT-2025-00001
- Credit Note: CN-2025-00001
```

### ❌ **NOT Seeded by Default:**
- Clients (0 records)
- Invoices (0 records)
- Quotes (0 records)
- Products (0 records)
- Categories (0 records)
- Stock movements (0 records)
- Payments (0 records)

---

## 🧪 Testing After Startup

### **1. Check What Was Seeded:**

```bash
# If using H2 (dev profile)
# Go to http://localhost:8080/h2-console
# JDBC URL: jdbc:h2:mem:devdb
# Username: sa
# Password: (empty)

# If using PostgreSQL
psql -d bizsecure

# Then run:
SELECT COUNT(*) as users FROM users;
SELECT COUNT(*) as businesses FROM businesses;
SELECT COUNT(*) as settings FROM business_settings;
SELECT COUNT(*) as sequences FROM numbering_sequences;
SELECT COUNT(*) as clients FROM clients;
SELECT COUNT(*) as invoices FROM invoices;
```

**Expected Results:**
```
users:     4
businesses: 2
settings:   2
sequences:  6
clients:    0  ✅ (NOT seeded)
invoices:   0  ✅ (NOT seeded)
```

### **2. Test Login:**

```bash
# Get JWT token
curl -X POST http://localhost:8080/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@bizsecure.ma",
    "password": "Admin@123"
  }'

# Save the token
export TOKEN="<jwt-token-from-response>"
```

### **3. Test Business API:**

```bash
# Get all businesses (as superadmin)
curl http://localhost:8080/api/v1/businesses \
  -H "Authorization: Bearer $TOKEN"

# Should return 2 businesses (Acme and Boune)
```

### **4. Test Business Settings API:**

```bash
# Get Acme SARL settings
export ACME_ID="<acme-business-id-from-above>"

curl http://localhost:8080/api/v1/businesses/$ACME_ID/settings \
  -H "Authorization: Bearer $TOKEN" \
  -H "X-Business-Id: $ACME_ID"

# Should return settings with VAT 20%, currency MAD
```

### **5. Test Atomic Numbering:**

```bash
# Generate invoice number
curl -X POST "http://localhost:8080/api/v1/businesses/$ACME_ID/numbering/next?type=invoice" \
  -H "Authorization: Bearer $TOKEN" \
  -H "X-Business-Id: $ACME_ID"

# Should return: INV-2025-00001

# Generate another
curl -X POST "http://localhost:8080/api/v1/businesses/$ACME_ID/numbering/next?type=invoice" \
  -H "Authorization: Bearer $TOKEN" \
  -H "X-Business-Id: $ACME_ID"

# Should return: INV-2025-00002 (incremented!)
```

---

## 🔄 Reset Database to Clean State

### **For H2 (dev profile):**
```bash
# Simply restart the app
# H2 creates fresh database on each startup
./mvnw spring-boot:run
```

### **For PostgreSQL (local-postgres profile):**

**Option A: Use the clean script:**
```bash
./scripts/clean-and-seed-auth-business.sh
```

**Option B: Manual SQL:**
```bash
psql -d bizsecure -f src/main/resources/db/seeds/seed_auth_and_business_only.sql
```

---

## 🎚️ Seeding Scenarios

### **Scenario 1: Fresh Development (Auth + Business Only)**

```bash
# Use dev profile (H2) or local-postgres profile
./mvnw spring-boot:run -Dspring.profiles.active=local-postgres

# Result:
# ✅ Users seeded
# ✅ Businesses seeded
# ❌ No clients, invoices, etc.
```

### **Scenario 2: Full Demo Data**

```bash
# Enable transactional seeding
./mvnw spring-boot:run -Dseeding.transactional.enabled=true

# Result:
# ✅ Users seeded
# ✅ Businesses seeded
# ✅ Clients seeded
# ✅ Invoices seeded
# ✅ Products seeded
# ✅ Everything seeded
```

### **Scenario 3: No Auto-Seeding (Manual Control)**

```bash
# Disable all auto-seeding
./mvnw spring-boot:run \
  -Dspring.profiles.active=local-postgres \
  -Dseeding.auth-business.enabled=false

# Result:
# ❌ No auto-seeding
# ✅ You manually run SQL scripts as needed
```

---

## 📝 Startup Logs (What to Expect)

### **With Default Config (Auth + Business Only):**

```
========================================
Data Seeding Configuration:
  - Auth + Business: true
  - Transactional Data: false
========================================
Seeding AUTH + BUSINESS data...
✓ Businesses seeded
✓ Users seeded
✅ Auth + Business seeding completed
⏭️  Transactional data seeding DISABLED (clients, invoices, etc. not seeded)
========================================
✅ Data seeding process completed!
========================================
```

### **With Full Seeding Enabled:**

```
========================================
Data Seeding Configuration:
  - Auth + Business: true
  - Transactional Data: true
========================================
Seeding AUTH + BUSINESS data...
✓ Businesses seeded
✓ Users seeded
✅ Auth + Business seeding completed
⚠️  Seeding TRANSACTIONAL data (clients, invoices, etc.)...
✓ Clients seeded
✓ Invoices seeded
✅ Transactional data seeding completed
========================================
✅ Data seeding process completed!
========================================
```

---

## 🎯 Recommended Setup for Business Module Testing

### **Best Practice:**

```bash
# 1. Use local-postgres profile
export SPRING_PROFILES_ACTIVE=local-postgres

# 2. Set database connection (if not default)
export DB_HOST=localhost
export DB_PORT=5432
export DB_NAME=bizsecure
export DB_USER=postgres
export DB_PASSWORD=your_password

# 3. Run the app
cd bizsecure-portal/apps/api-server
./mvnw spring-boot:run

# Result:
# - PostgreSQL database used
# - Flyway migrations applied automatically
# - Auth + Business data seeded automatically
# - NO transactional data seeded
# - Perfect for Business Module testing!
```

---

## ⚙️ Configuration Summary

| Profile | Database | Flyway | Auto-Seed Auth/Business | Auto-Seed Transactional | Use Case |
|---------|----------|--------|------------------------|------------------------|----------|
| `dev` (default) | H2 in-memory | Disabled | ✅ Yes | ❌ No | Quick dev/testing |
| `local-postgres` | PostgreSQL | Enabled | ✅ Yes | ❌ No | **Business Module testing** |
| `test` | H2 in-memory | Disabled | ✅ Yes (via TestDataSetup) | ❌ No | Unit/Integration tests |
| `prod` | PostgreSQL | Enabled | ❌ No | ❌ No | Production |

---

## 🔧 Customization Examples

### **Example 1: Change Default VAT Rate**

Edit the seeder:
```java
// In BusinessDataSeeder.java or UserDataSeeder.java
// Modify the settings values
```

Or update via API after seeding:
```bash
curl -X PUT http://localhost:8080/api/v1/businesses/$BUSINESS_ID/settings \
  -H "Authorization: Bearer $TOKEN" \
  -H "X-Business-Id: $BUSINESS_ID" \
  -H "Idempotency-Key: $(uuidgen)" \
  -H "Content-Type: application/json" \
  -d '{"default_vat_rate": 15}'
```

### **Example 2: Add More Test Users**

```sql
-- Connect to database
psql -d bizsecure

-- Add a staff user for Acme
INSERT INTO users (id, email, password_hash, first_name, last_name, role, business_id, is_active)
VALUES (
  gen_random_uuid(),
  'staff@acme.ma',
  '$2a$10$rGHIRYq3K7FHhXmQN6YKLOcJ8kF3qXZvWLYGZqCKPZVZQJ8kF3qXZ',
  'Staff',
  'User',
  'staff',
  (SELECT id FROM businesses WHERE business_name = 'Acme SARL'),
  true
);
```

### **Example 3: Seed Your Own Business**

```sql
-- Add your custom business
INSERT INTO businesses (
  id, business_name, owner_id, country, ice,
  timezone, locale, is_active, subscription_status, subscription_plan,
  created_at, updated_at
) VALUES (
  gen_random_uuid(),
  'My Custom SARL',
  (SELECT id FROM users WHERE email = 'admin@bizsecure.ma'),
  'Morocco',
  '002111222333444',
  'Africa/Casablanca',
  'fr-MA',
  true,
  'ACTIVE',
  'PROFESSIONAL',
  CURRENT_TIMESTAMP,
  CURRENT_TIMESTAMP
);
```

---

## 🐛 Troubleshooting

### **Issue: "Data already exists, skipping seeding"**

**Cause:** Seeders check if data exists before seeding

**Solutions:**

**For H2:**
```bash
# Just restart the app (H2 is in-memory, recreates on restart)
./mvnw spring-boot:run
```

**For PostgreSQL:**
```bash
# Option 1: Use the clean script
./scripts/clean-and-seed-auth-business.sh

# Option 2: Manual cleanup
psql -d bizsecure <<EOF
DELETE FROM numbering_sequences;
DELETE FROM business_settings;
DELETE FROM businesses;
DELETE FROM users WHERE role != 'system';
EOF

# Then restart app
./mvnw spring-boot:run -Dspring.profiles.active=local-postgres
```

### **Issue: "Table doesn't exist"**

**Cause:** Migrations not applied (PostgreSQL) or DDL not run (H2)

**Solutions:**

**For H2:**
```bash
# Should auto-create, but if not, check hibernate.ddl-auto
# In application-dev.yml: ddl-auto should be 'create-drop'
```

**For PostgreSQL:**
```bash
# Apply migrations manually
./mvnw flyway:migrate

# Then start app
./mvnw spring-boot:run -Dspring.profiles.active=local-postgres
```

### **Issue: Clients/Invoices are seeded (but I don't want them)**

**Cause:** `seeding.transactional.enabled=true` somewhere

**Solution:**
```bash
# Explicitly disable
./mvnw spring-boot:run -Dseeding.transactional.enabled=false

# Or check application-dev.yml and ensure:
seeding:
  transactional:
    enabled: false
```

---

## 📊 Verification Queries

After startup, verify what was seeded:

```sql
-- Quick overview
SELECT 
  'Users' as table_name, COUNT(*)::text as count FROM users
UNION ALL
SELECT 'Businesses', COUNT(*)::text FROM businesses
UNION ALL
SELECT 'Settings', COUNT(*)::text FROM business_settings
UNION ALL
SELECT 'Sequences', COUNT(*)::text FROM numbering_sequences
UNION ALL
SELECT 'Clients', COUNT(*)::text FROM clients
UNION ALL
SELECT 'Invoices', COUNT(*)::text FROM invoices
UNION ALL
SELECT 'Quotes', COUNT(*)::text FROM quotes;

-- Expected result (Auth + Business only):
-- Users:      4
-- Businesses: 2
-- Settings:   2
-- Sequences:  6
-- Clients:    0  ✅
-- Invoices:   0  ✅
-- Quotes:     0  ✅
```

---

## 🎯 Recommended Workflow

### **For Business Module Development/Testing:**

```bash
# 1. Start PostgreSQL (if using Docker)
docker run --name postgres-bizsecure \
  -e POSTGRES_DB=bizsecure \
  -e POSTGRES_PASSWORD=postgres \
  -p 5432:5432 \
  -d postgres:14

# 2. Start backend (auto-seeds auth + business only)
cd bizsecure-portal/apps/api-server
./mvnw spring-boot:run -Dspring.profiles.active=local-postgres

# 3. Watch the logs - you should see:
#    "✅ Auth + Business seeding completed"
#    "⏭️  Transactional data seeding DISABLED"

# 4. Start frontend
cd ../web-client
npm run dev

# 5. Login and test!
#    - Go to http://localhost:5173
#    - Login with: admin@bizsecure.ma / Admin@123
#    - Test Business Settings, Numbering, etc.
```

---

## 📞 Quick Reference

| Scenario | Command | Auth/Business | Clients/Invoices |
|----------|---------|---------------|------------------|
| **Default (H2)** | `./mvnw spring-boot:run` | ✅ Seeded | ❌ Not seeded |
| **PostgreSQL** | `./mvnw spring-boot:run -Dspring.profiles.active=local-postgres` | ✅ Seeded | ❌ Not seeded |
| **Full Demo** | `./mvnw spring-boot:run -Dseeding.transactional.enabled=true` | ✅ Seeded | ✅ Seeded |
| **No Seeding** | `./mvnw spring-boot:run -Dseeding.auth-business.enabled=false` | ❌ Not seeded | ❌ Not seeded |

---

## ✨ Summary

**When you run the app now (after our changes):**

1. ✅ **Auth data IS seeded** (4 users)
2. ✅ **Business data IS seeded** (2 businesses, settings, sequences)
3. ❌ **Transactional data is NOT seeded** (no clients, invoices, quotes, products)
4. ✅ **This is exactly what you asked for!**

**You can immediately:**
- Login with the seeded users
- Access the Business Settings API
- Test the Atomic Numbering operations
- Verify tenant isolation
- Test idempotency
- View structured logs with trace IDs

**No manual SQL needed - just run the app!** 🚀

---

**Document Version:** 1.0
**Last Updated:** 2025-10-09
**Maintained By:** BizSecure Engineering Team

