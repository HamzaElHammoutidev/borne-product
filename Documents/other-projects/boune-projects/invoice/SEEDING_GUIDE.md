# BizSecure Database Seeding Guide

## Overview

This guide explains how to seed the database with **clean auth and business data only** (no transactional data like clients, invoices, quotes, etc.).

**Use Cases:**
- Fresh development setup
- Testing the Business Module
- Resetting to clean state
- Demo environment setup

---

## 🎯 What Gets Seeded

### ✅ **Included (Auth + Business)**
- **4 Users:**
  - Superadmin: `admin@bizsecure.ma`
  - Bootstrap system user
  - Acme SARL owner: `owner@acme.ma`
  - Boune SARL owner: `owner@boune.ma`

- **2 Businesses:**
  - **Acme SARL** (Casablanca, Technology)
  - **Boune SARL** (Rabat, Consulting)

- **2 Business Settings:**
  - Configured for Morocco (VAT 20%, currency MAD)
  - Payment terms, quote validity, etc.

- **6 Numbering Sequences:**
  - 3 per business (INVOICE, QUOTE, CREDIT_NOTE)
  - Current year sequences

### ❌ **NOT Included (Transactional Data)**
- Clients
- Invoices
- Quotes
- Products
- Stock movements
- Payments
- Credit notes
- Categories
- Any other transactional data

---

## 🚀 Quick Start

### Method 1: Using the Helper Script (Recommended)

```bash
cd bizsecure-portal/apps/api-server

# Run the clean and seed script
./scripts/clean-and-seed-auth-business.sh

# Follow the prompts
# Script will:
# 1. Ask for confirmation
# 2. Clean transactional data
# 3. Clean auth/business data
# 4. Run seed script
# 5. Show verification queries
```

### Method 2: Manual SQL Execution

```bash
cd bizsecure-portal/apps/api-server

# Set database connection
export DB_HOST=localhost
export DB_PORT=5432
export DB_NAME=bizsecure
export DB_USER=postgres

# Run seed script directly
psql -h $DB_HOST -p $DB_PORT -U $DB_USER -d $DB_NAME \
  -f src/main/resources/db/seeds/seed_auth_and_business_only.sql
```

---

## 📋 Pre-Seed Checklist

Before running the seed:

- [ ] Database is running and accessible
- [ ] Migrations have been applied (Flyway)
- [ ] You have database admin credentials
- [ ] You've backed up any data you want to keep
- [ ] Application is stopped (recommended)

### Verify Migrations

```bash
# Check applied migrations
psql -d bizsecure -c "SELECT version, description, installed_on FROM flyway_schema_history ORDER BY installed_on DESC LIMIT 10;"

# Apply missing migrations
./mvnw flyway:migrate
```

---

## 🔍 Verification After Seeding

### Quick Verification

```sql
-- Check users
SELECT id, email, role, business_id, is_active FROM users ORDER BY email;

-- Check businesses
SELECT id, business_name, city, ice, is_active, subscription_status FROM businesses ORDER BY business_name;

-- Check settings
SELECT bs.business_id, b.business_name, bs.default_currency, bs.default_vat_rate 
FROM business_settings bs 
JOIN businesses b ON bs.business_id = b.id;

-- Check sequences
SELECT ns.business_id, b.business_name, ns.sequence_type, ns.prefix, ns.current_number, ns.sequence_year, ns.version
FROM numbering_sequences ns
JOIN businesses b ON ns.business_id = b.id
ORDER BY b.business_name, ns.sequence_type;
```

### Expected Results

**Users:** 4 rows
```
admin@bizsecure.ma    | superadmin | NULL              | true
bootstrap@bizsecure.ma| superadmin | NULL              | true
owner@acme.ma         | admin      | <acme-uuid>       | true
owner@boune.ma        | admin      | <boune-uuid>      | true
```

**Businesses:** 2 rows
```
Acme SARL  | Casablanca | 002123456789012 | ACTIVE | PROFESSIONAL
Boune SARL | Rabat      | 002987654321098 | ACTIVE | PROFESSIONAL
```

**Settings:** 2 rows (one per business)

**Sequences:** 6 rows (3 per business: invoice, quote, credit_note)

---

## 🧪 Testing the Seeded Data

### 1. Test Authentication

```bash
# Login as superadmin
curl -X POST http://localhost:8080/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@bizsecure.ma",
    "password": "Admin@123"
  }'

# Should return JWT token
```

### 2. Test Business API

```bash
# Get businesses (as superadmin)
curl http://localhost:8080/api/v1/businesses \
  -H "Authorization: Bearer <token>"

# Get business by ID
curl http://localhost:8080/api/v1/businesses/<acme-uuid> \
  -H "Authorization: Bearer <token>" \
  -H "X-Business-Id: <acme-uuid>"
```

### 3. Test Business Settings API

```bash
# Get settings
curl http://localhost:8080/api/v1/businesses/<acme-uuid>/settings \
  -H "Authorization: Bearer <token>" \
  -H "X-Business-Id: <acme-uuid>"

# Update settings
curl -X PUT http://localhost:8080/api/v1/businesses/<acme-uuid>/settings \
  -H "Authorization: Bearer <token>" \
  -H "X-Business-Id: <acme-uuid>" \
  -H "Content-Type: application/json" \
  -H "Idempotency-Key: $(uuidgen)" \
  -d '{
    "default_vat_rate": 20,
    "quote_validity_days": 45
  }'
```

### 4. Test Atomic Numbering

```bash
# Get next invoice number
curl -X POST "http://localhost:8080/api/v1/businesses/<acme-uuid>/numbering/next?type=invoice" \
  -H "Authorization: Bearer <token>" \
  -H "X-Business-Id: <acme-uuid>"

# Should return: INV-2025-00001

# Preview next number (without consuming)
curl "http://localhost:8080/api/v1/businesses/<acme-uuid>/numbering/preview?type=invoice" \
  -H "Authorization: Bearer <token>" \
  -H "X-Business-Id: <acme-uuid>"
```

---

## 🔧 Troubleshooting

### Issue: "relation does not exist"

**Cause:** Migrations not applied

**Solution:**
```bash
./mvnw flyway:migrate
```

### Issue: "password authentication failed"

**Cause:** Wrong database credentials

**Solution:**
```bash
# Check your database credentials
export DB_USER=your_username
export PGPASSWORD=your_password

# Or use .pgpass file
echo "localhost:5432:bizsecure:postgres:your_password" >> ~/.pgpass
chmod 600 ~/.pgpass
```

### Issue: "database does not exist"

**Cause:** Database not created

**Solution:**
```bash
# Create database
createdb -h localhost -U postgres bizsecure

# Or via psql
psql -h localhost -U postgres -c "CREATE DATABASE bizsecure;"
```

### Issue: Script hangs on confirmation

**Cause:** Running in non-interactive mode

**Solution:**
```bash
# Run directly with SQL
psql -d bizsecure -f src/main/resources/db/seeds/seed_auth_and_business_only.sql
```

---

## 📊 Seeded Data Details

### Acme SARL

**Business Info:**
- Name: Acme SARL
- Location: Casablanca, Morocco
- Industry: Technology
- Size: 50-200 employees
- ICE: 002123456789012

**Owner:**
- Email: owner@acme.ma
- Password: Acme@123
- Role: admin

**Settings:**
- VAT: 20%
- Currency: MAD (secondary: EUR)
- Quote validity: 30 days
- Payment terms: 30 days

**Numbering Sequences:**
- Invoices: INV-2025-00001, INV-2025-00002, ...
- Quotes: QT-2025-00001, QT-2025-00002, ...
- Credit Notes: CN-2025-00001, CN-2025-00002, ...

---

### Boune SARL

**Business Info:**
- Name: Boune SARL
- Location: Rabat, Morocco
- Industry: Consulting
- Size: 10-50 employees
- ICE: 002987654321098

**Owner:**
- Email: owner@boune.ma
- Password: Boune@123
- Role: admin

**Settings:**
- VAT: 20%
- Currency: MAD (secondary: USD)
- Quote validity: 30 days
- Payment terms: 30 days

**Numbering Sequences:**
- Invoices: INV-2025-00001, INV-2025-00002, ...
- Quotes: QT-2025-00001, QT-2025-00002, ...
- Credit Notes: CN-2025-00001, CN-2025-00002, ...

---

## 🎓 Advanced Usage

### Seed Additional Test Users

```sql
-- Add a staff user for Acme SARL
INSERT INTO users (
    id, email, password_hash, first_name, last_name,
    role, business_id, is_active, email_verified,
    created_at, updated_at
) VALUES (
    gen_random_uuid(),
    'staff@acme.ma',
    '$2a$10$rGHIRYq3K7FHhXmQN6YKLOcJ8kF3qXZvWLYGZqCKPZVZQJ8kF3qXZ',
    'Jane',
    'Staff',
    'staff',
    (SELECT id FROM businesses WHERE business_name = 'Acme SARL'),
    true,
    true,
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
);
```

### Customize Business Settings

```sql
-- Update Acme SARL settings
UPDATE business_settings
SET 
    quote_validity_days = 45,
    enable_multi_currency = true,
    default_vat_rate = 20
WHERE business_id = (SELECT id FROM businesses WHERE business_name = 'Acme SARL');
```

### Initialize Sequences for Next Year

```sql
-- Add 2026 sequences for Acme SARL
INSERT INTO numbering_sequences (
    id, business_id, sequence_type, prefix, current_number,
    seq_length, format_pattern, sequence_year, annual_reset,
    assignment_mode, is_active, version, created_at, updated_at
) VALUES (
    gen_random_uuid(),
    (SELECT id FROM businesses WHERE business_name = 'Acme SARL'),
    'invoice',
    'INV',
    1,
    5,
    '{prefix}-{year}-{number:05d}',
    2026,
    true,
    'ON_ISSUE',
    true,
    0,
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
);
```

---

## 🔒 Security Notes

**Password Hashes:**
All seeded users use bcrypt hashes with cost factor 10:
- `Admin@123` → `$2a$10$rGHIRYq3K7FHhXmQN6YKLOcJ8kF3qXZvWLYGZqCKPZVZQJ8kF3qXZ`

**Production Warning:**
⚠️ **Never use these credentials in production!**
- Change all passwords immediately
- Use strong, unique passwords
- Enable 2FA/MFA
- Rotate secrets regularly

---

## 📞 Support

**Issues?** Check:
1. Database connectivity: `psql -d bizsecure -c "SELECT version();"`
2. Migrations applied: `SELECT version FROM flyway_schema_history ORDER BY installed_rank DESC LIMIT 1;`
3. Logs: `tail -f logs/bizsecure-portal.json`

**Need Help?** Contact: engineering@bizsecure.ma

---

**Document Version:** 1.0
**Last Updated:** 2025-10-09
**Maintained By:** BizSecure Engineering Team

