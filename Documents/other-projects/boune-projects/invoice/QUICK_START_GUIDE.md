# 🚀 Quick Start Guide - Business Module Testing

## ⚡ 30-Second Answer

**Q: What gets seeded when I run the app?**

**A: Auth + Business data ONLY (no clients, invoices, quotes, etc.)**

✅ **Seeded Automatically:**
- 4 Users (including admin@bizsecure.ma)
- 2 Businesses (Acme SARL, Boune SARL)
- 2 Business Settings (VAT 20%, currency MAD)
- 6 Numbering Sequences

❌ **NOT Seeded:**
- Clients, Invoices, Quotes, Products, etc.

---

## 🎯 Quick Start (3 Steps)

### **1. Start the Backend:**

```bash
cd bizsecure-portal/apps/api-server
./mvnw spring-boot:run
```

**Watch for this log message:**
```
✅ Auth + Business seeding completed
⏭️  Transactional data seeding DISABLED (clients, invoices, etc. not seeded)
```

### **2. Verify Seeding:**

```bash
# Check what was seeded (if using H2)
# Go to: http://localhost:8080/h2-console
# JDBC URL: jdbc:h2:mem:devdb
# Username: sa
# Password: (empty)

# Run query:
SELECT COUNT(*) FROM users;      -- Should be 4
SELECT COUNT(*) FROM businesses; -- Should be 2
SELECT COUNT(*) FROM clients;    -- Should be 0 ✅
SELECT COUNT(*) FROM invoices;   -- Should be 0 ✅
```

### **3. Login and Test:**

```bash
# Login
curl -X POST http://localhost:8080/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email": "admin@bizsecure.ma", "password": "Admin@123"}'

# Test Business Settings
curl http://localhost:8080/api/v1/businesses/<id>/settings \
  -H "Authorization: Bearer <token>" \
  -H "X-Business-Id: <id>"
```

---

## 🔑 Login Credentials (Seeded)

| Email | Password | Role | Business |
|-------|----------|------|----------|
| `admin@bizsecure.ma` | `Admin@123` | superadmin | (none - can access all) |
| `owner@acme.ma` | `Acme@123` | admin | Acme SARL |
| `owner@boune.ma` | `Boune@123` | admin | Boune SARL |

---

## 🎛️ Want Different Seeding?

### **Seed EVERYTHING (clients, invoices, etc.):**

```bash
./mvnw spring-boot:run -Dseeding.transactional.enabled=true
```

### **Seed NOTHING (manual control):**

```bash
./mvnw spring-boot:run -Dseeding.auth-business.enabled=false
```

### **Use PostgreSQL instead of H2:**

```bash
# Create database
createdb bizsecure

# Run with postgres profile
./mvnw spring-boot:run -Dspring.profiles.active=local-postgres
```

---

## 🧪 Test the Enterprise Features

### **1. Test Idempotency:**

```bash
# Generate a UUID for idempotency key
KEY=$(uuidgen)

# Make request 1
curl -X PUT http://localhost:8080/api/v1/businesses/<id>/settings \
  -H "Authorization: Bearer <token>" \
  -H "X-Business-Id: <id>" \
  -H "Idempotency-Key: $KEY" \
  -H "Content-Type: application/json" \
  -d '{"default_vat_rate": 15}'

# Make request 2 (same key)
curl -X PUT http://localhost:8080/api/v1/businesses/<id>/settings \
  -H "Authorization: Bearer <token>" \
  -H "X-Business-Id: <id>" \
  -H "Idempotency-Key: $KEY" \
  -H "Content-Type: application/json" \
  -d '{"default_vat_rate": 15}'

# ✅ Should return cached response (not execute twice)
```

### **2. Test Tenant Isolation:**

```bash
# Try to access Business A with Business B's ID in header
curl http://localhost:8080/api/v1/businesses/<acme-id>/settings \
  -H "Authorization: Bearer <boune-owner-token>" \
  -H "X-Business-Id: <boune-id>"

# ✅ Should return 403 Forbidden with trace ID
```

### **3. Test Atomic Numbering:**

```bash
# Generate 3 invoice numbers rapidly
for i in {1..3}; do
  curl -X POST "http://localhost:8080/api/v1/businesses/<id>/numbering/next?type=invoice" \
    -H "Authorization: Bearer <token>" \
    -H "X-Business-Id: <id>" &
done
wait

# ✅ Should return 3 unique sequential numbers (no duplicates)
# Example: INV-2025-00001, INV-2025-00002, INV-2025-00003
```

### **4. Check Structured Logs:**

```bash
# View logs with trace IDs
tail -f logs/bizsecure-portal.json | jq '{time: .timestamp, level: .level, msg: .message, traceId: .traceId, businessId: .businessId}'

# Check for slow requests
grep "Slow request detected" logs/bizsecure-portal.json | jq .
```

---

## 📊 What You Get Out of the Box

**Immediately after starting the app:**

✅ **2 Fully Configured Businesses:**
- Acme SARL (Casablanca, Technology)
- Boune SARL (Rabat, Consulting)

✅ **Enterprise Patterns Active:**
- RFC-7807 error responses with trace IDs
- Idempotency-Key support (automatic)
- X-Business-Id tenant isolation
- W3C trace context propagation
- Structured JSON logging
- Micrometer metrics exposed
- Domain events emitted

✅ **APIs Ready to Test:**
- Business Settings API
- Atomic Numbering API
- All with full enterprise features

✅ **Clean Database:**
- No test clients cluttering the system
- No fake invoices
- Perfect for focused Business Module testing

---

## 🎉 You're Ready!

**Just run:** `./mvnw spring-boot:run`

**Then test:**
- Login: `admin@bizsecure.ma` / `Admin@123`
- Access: Business Settings, Numbering, etc.
- Observe: Trace IDs, metrics, structured logs

**Everything works out of the box!** 🚀

---

**Need Help?**
- See: `RUNNING_THE_APP_SEEDING_EXPLAINED.md` (detailed guide)
- See: `SEEDING_GUIDE.md` (manual seeding options)
- See: `OPERATIONAL_RUNBOOKS.md` (production operations)

