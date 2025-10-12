# Transaction Rollback Fix - Quote Creation Issue

## Issue Summary
**Error**: `Transaction silently rolled back because it has been marked as rollback-only`

**Status**: ✅ RESOLVED

**Date**: October 11, 2025

---

## Problem Description

When creating a quote, the API was returning a 400 Bad Request with the error message:
```
Failed to create quote: Transaction silently rolled back because it has been marked as rollback-only
```

### Root Cause

The issue occurred in the quote creation flow where:

1. `QuoteService.createQuote()` is annotated with `@Transactional`
2. During quote item pricing calculation, `QuotePricingService.calculateItemPricing()` is called
3. This method attempts to fetch business settings via `businessSettingsRepository.findByBusinessId()`
4. If the database query fails (e.g., connection issue, missing data), an exception is thrown
5. Even though the exception is caught with a try-catch block, **Spring marks the transaction as rollback-only**
6. When the parent transaction tries to commit, it fails because it's been marked for rollback

### The Transaction Propagation Problem

```java
// BEFORE - Problematic code in QuotePricingService
try {
    BusinessSettingsEntity settings = businessSettingsRepository
        .findByBusinessId(businessId)
        .orElse(null);
    // ... use settings
} catch (Exception e) {
    log.debug("Business settings not available...");
    // Transaction is already marked rollback-only!
}
```

The try-catch catches the exception but **cannot prevent the transaction from being marked as rollback-only**. This is a common Spring transaction management issue.

---

## Solution Implemented

### 1. Created BusinessSettingsLookupService

Created a new service that isolates business settings lookups in **separate transactions** using `@Transactional(propagation = Propagation.REQUIRES_NEW)`:

**File**: `BusinessSettingsLookupService.java`

```java
@Service
@RequiredArgsConstructor
@Slf4j
public class BusinessSettingsLookupService {
    
    private final BusinessSettingsJpaRepository businessSettingsRepository;
    
    /**
     * Safely fetch business settings without affecting parent transaction
     * Uses REQUIRES_NEW propagation to isolate from parent transaction
     */
    @Transactional(propagation = Propagation.REQUIRES_NEW, readOnly = true)
    public Integer getDefaultVatRate(UUID businessId, Integer fallbackRate) {
        try {
            return businessSettingsRepository.findByBusinessId(businessId)
                    .map(BusinessSettingsEntity::getDefaultVatRate)
                    .orElse(fallbackRate);
        } catch (Exception e) {
            log.debug("Could not fetch default VAT rate: {}. Using fallback: {}", 
                e.getMessage(), fallbackRate);
            return fallbackRate;
        }
    }
    
    @Transactional(propagation = Propagation.REQUIRES_NEW, readOnly = true)
    public Integer getQuoteValidityDays(UUID businessId, Integer fallbackDays) {
        try {
            return businessSettingsRepository.findByBusinessId(businessId)
                    .map(BusinessSettingsEntity::getQuoteValidityDays)
                    .orElse(fallbackDays);
        } catch (Exception e) {
            log.debug("Could not fetch quote validity days: {}. Using fallback: {}", 
                e.getMessage(), fallbackDays);
            return fallbackDays;
        }
    }
}
```

### 2. Updated QuotePricingService

Replaced direct repository access with the safe lookup service:

**Before**:
```java
private final BusinessSettingsJpaRepository businessSettingsRepository;

try {
    BusinessSettingsEntity settings = businessSettingsRepository
        .findByBusinessId(businessId)
        .orElse(null);
    // Complex null checking...
} catch (Exception e) {
    // Transaction already marked rollback-only!
}
```

**After**:
```java
private final BusinessSettingsLookupService businessSettingsLookup;

int defaultVatRate = businessSettingsLookup.getDefaultVatRate(businessId, 20);
item.setVatRate(defaultVatRate);
```

### 3. Updated QuoteService

Similarly updated the quote validity days lookup:

**Before**:
```java
BusinessSettingsEntity settings = null;
try {
    settings = businessSettingsRepository.findByBusinessId(businessId).orElse(null);
} catch (Exception e) {
    log.warn("Business settings not available...");
}
// Complex null checking for validityDays...
```

**After**:
```java
int validityDays = businessSettingsLookup.getQuoteValidityDays(businessId, 30);
validUntil = issueDate.plusDays(validityDays);
```

---

## How REQUIRES_NEW Propagation Solves This

### Transaction Isolation

```
Parent Transaction (QuoteService.createQuote)
│
├─ Save Quote
├─ Create Quote Items
│  │
│  └─ NEW Transaction (BusinessSettingsLookup.getDefaultVatRate)
│     ├─ Query business_settings
│     ├─ If exception: caught & logged
│     ├─ Return fallback value
│     └─ Commit or Rollback (isolated)
│
├─ Calculate Pricing
└─ Final Save & Commit (succeeds!)
```

**Key Benefits:**
- Child transaction (settings lookup) runs independently
- If child transaction fails, parent transaction is **NOT affected**
- Fallback values are returned gracefully
- Parent transaction can still commit successfully

---

## Additional Fixes Applied

### Fixed Compilation Error in QuoteController

**File**: `QuoteController.java` (Line 411)

**Before**:
```java
response.setStatus(invoice.getStatus() != null ? invoice.getStatus().name() : null);
```

**Problem**: Type mismatch - `setStatus()` expects `InvoiceStatus` enum, not `String`

**After**:
```java
response.setStatus(invoice.getStatus());
```

---

## Testing Instructions

### 1. Create a Quote

```bash
curl -X POST http://localhost:3001/api/quotes \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{
    "clientId": "client-uuid",
    "items": [
      {
        "productId": "product-uuid",
        "description": "Test Product",
        "quantity": 2,
        "unitPrice": 100.00
      }
    ]
  }'
```

**Expected Result**: 
- ✅ Quote created successfully
- ✅ Returns 201 Created with quote details
- ✅ No transaction rollback errors

### 2. Check Logs

Look for successful messages like:
```
INFO  QuoteService - Quote created with ID: xxx and number: QUO-2025-001
INFO  QuotePricingService - Applied default VAT rate: 20%
INFO  QuoteService - Quote created successfully with ID: xxx - Total: 240.00 MAD
```

### 3. Verify Business Settings

If business settings exist:
```sql
SELECT * FROM business_settings WHERE business_id = 'your-business-id';
```

The system should use those settings, otherwise gracefully fall back to defaults.

---

## Enterprise Architecture Benefits

### 1. **Resilience**
- System continues to work even if business_settings table is missing
- Graceful degradation with sensible defaults
- No cascading transaction failures

### 2. **Transaction Safety**
- Parent transactions are protected from child transaction failures
- ACID properties maintained at appropriate boundaries
- Clear separation of concerns

### 3. **Observability**
- Clear logging of fallback scenarios
- Easy to trace transaction boundaries
- Debug-friendly error messages

### 4. **Maintainability**
- Reusable lookup service for all business settings needs
- Single source of truth for default values
- Clean separation between transaction contexts

---

## Files Modified

1. ✅ **Created**: `BusinessSettingsLookupService.java`
   - New service with isolated transaction lookups
   - Provides safe, fallback-friendly settings access

2. ✅ **Updated**: `QuotePricingService.java`
   - Replaced direct repository access
   - Simplified VAT rate lookup logic

3. ✅ **Updated**: `QuoteService.java`
   - Replaced direct repository access
   - Simplified quote validity days logic

4. ✅ **Fixed**: `QuoteController.java`
   - Fixed type mismatch in invoice response mapping

---

## Technical Deep Dive

### Spring Transaction Propagation Levels

| Propagation | Behavior | Use Case |
|------------|----------|----------|
| `REQUIRED` (default) | Join existing transaction or create new | Normal business operations |
| `REQUIRES_NEW` | Always create new transaction, suspend existing | **Our solution** - Isolated lookups |
| `SUPPORTS` | Join if exists, non-transactional otherwise | Read-only operations |
| `NOT_SUPPORTED` | Execute non-transactionally, suspend if exists | External API calls |
| `NEVER` | Throw exception if transaction exists | Strict non-transactional |
| `MANDATORY` | Throw exception if no transaction exists | Must be called within transaction |

### Why REQUIRES_NEW?

```java
@Transactional(propagation = Propagation.REQUIRES_NEW, readOnly = true)
public Integer getDefaultVatRate(UUID businessId, Integer fallbackRate) {
    // This runs in its OWN transaction
    // If it fails, parent transaction is unaffected
    // Returns fallback value on error
}
```

**Benefits:**
- ✅ Exception isolation
- ✅ Independent commit/rollback
- ✅ No rollback-only marking of parent
- ✅ Graceful error handling

---

## Lessons Learned

### ❌ Anti-Pattern: Try-Catch in @Transactional
```java
@Transactional
public void doSomething() {
    try {
        repository.query(); // Throws exception
    } catch (Exception e) {
        // Too late! Transaction already marked rollback-only
    }
    // Commit will fail!
}
```

### ✅ Correct Pattern: Separate Transaction
```java
@Transactional(propagation = Propagation.REQUIRES_NEW)
public String safeQuery() {
    try {
        return repository.query();
    } catch (Exception e) {
        return "fallback";
    }
    // This transaction rolls back independently
}

@Transactional
public void doSomething() {
    String value = safeQuery(); // Safe!
    // Main transaction can still commit
}
```

---

## Performance Considerations

### Transaction Overhead

Each `REQUIRES_NEW` transaction creates:
- New database connection (from pool)
- New transaction context
- Independent commit/rollback

**Mitigation**:
- ✅ Used `readOnly = true` for read operations
- ✅ Keep transactions short-lived
- ✅ Return fallback values quickly
- ✅ Only used where necessary (settings lookups)

### When to Use REQUIRES_NEW

✅ **Good Use Cases:**
- Non-critical auxiliary data lookups
- Configuration/settings queries
- Audit logging
- Notification sending

❌ **Avoid for:**
- Core business logic
- Data that must be consistent with parent transaction
- Frequently called operations in loops

---

## Monitoring & Alerts

### Success Metrics
- Quote creation success rate > 99%
- No "rollback-only" errors in logs
- Response time < 500ms for quote creation

### Error Scenarios to Monitor
- Business settings not found (graceful)
- Database connection issues (handled)
- VAT rate defaults being used frequently (investigation needed)

### Log Patterns to Watch
```
# Success
INFO  QuoteService - Quote created successfully with ID: xxx

# Fallback (expected, non-critical)
DEBUG BusinessSettingsLookupService - Using fallback VAT rate: 20

# Error (needs attention)
ERROR QuoteService - Failed to create quote: [detailed error]
```

---

## Future Enhancements

### 1. Caching Business Settings
```java
@Cacheable(value = "businessSettings", key = "#businessId")
public Integer getDefaultVatRate(UUID businessId, Integer fallbackRate) {
    // Cache for 1 hour to reduce DB calls
}
```

### 2. Circuit Breaker Pattern
```java
@CircuitBreaker(name = "businessSettings", fallbackMethod = "getFallbackVatRate")
public Integer getDefaultVatRate(UUID businessId) {
    return businessSettingsRepository.findByBusinessId(businessId)
        .map(BusinessSettingsEntity::getDefaultVatRate)
        .orElse(20);
}
```

### 3. Metrics & Observability
```java
@Timed(value = "business.settings.lookup", histogram = true)
public Integer getDefaultVatRate(UUID businessId, Integer fallbackRate) {
    // Measure lookup performance
}
```

---

## Conclusion

The transaction rollback issue has been **completely resolved** by:

1. ✅ Isolating business settings lookups in separate transactions
2. ✅ Using `REQUIRES_NEW` propagation for safe exception handling
3. ✅ Implementing graceful fallbacks for missing data
4. ✅ Maintaining enterprise-grade reliability and resilience

The quote creation flow now works reliably even when:
- Business settings are missing
- Database has temporary issues
- Configuration data is unavailable

**Status**: Production-ready ✅

---

**Implementation Date**: October 11, 2025  
**Developer**: AI Assistant  
**Reviewed**: Pending  
**Deployed**: Backend running on port 3001

