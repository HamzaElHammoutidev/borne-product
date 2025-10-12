# BizSecure Business Module - Enterprise Implementation Status

## Overview

This document tracks the implementation of the **Business Module** according to the enterprise-level playbook guidelines. The implementation follows clean architecture principles, RFC standards, and enterprise observability patterns.

---

## ✅ Completed Features

### 1. API Design & Error Handling

#### RFC-7807 Problem+JSON Error Model
**Status:** ✅ Complete

**Implementation:**
- `ProblemDetail.java` - RFC-7807 compliant error response with:
  - `type`, `title`, `status`, `detail`, `instance` fields
  - `traceId` for correlation tracking
  - `timestamp`, `path`, `method` for context
  - Factory methods for common error types (400, 401, 403, 404, 409, 500)
  
- `GlobalExceptionHandler.java` - Centralized exception handling with:
  - W3C trace context extraction (`traceparent` header support)
  - Fallback to `X-Trace-Id` header
  - Automatic trace ID generation if missing
  - Structured error responses for all exception types
  - Tenant isolation violation handling

- Custom exception classes:
  - `ResourceNotFoundException` → 404
  - `DuplicateResourceException` → 409
  - `TenantMismatchException` → 403

**Benefits:**
- Consistent error format across all APIs
- Client-side correlation via `traceId`
- Production debugging via structured error context
- Standards-compliant (RFC-7807)

---

#### Idempotency-Key Support
**Status:** ✅ Complete

**Implementation:**

Database:
- `idempotency_keys` table with:
  - Client-provided key storage
  - Request fingerprinting (SHA-256 of body)
  - Response caching
  - Status tracking (PROCESSING, COMPLETED, FAILED)
  - TTL-based expiration (24 hours default)
  - Tenant-scoped (business_id + user_id)

Service Layer:
- `IdempotencyService.java` - Business logic with:
  - Idempotency key validation
  - Atomic key creation (REQUIRES_NEW transaction)
  - Request fingerprint calculation
  - Response caching
  - Conflict detection (race conditions)
  - Cleanup job for expired keys

Interceptor:
- `IdempotencyInterceptor.java` - AOP-based enforcement:
  - `@Idempotent` annotation for declarative usage
  - Header validation (`Idempotency-Key: UUID`)
  - Cached response return for duplicate requests
  - 409 Conflict for in-flight requests
  - Automatic response recording

Repository:
- `IdempotencyKeyRepository.java` - Optimized queries with:
  - Composite unique index (key + path + method)
  - Stuck operation detection
  - Bulk expiration cleanup

**Benefits:**
- Safe retries for network failures
- Distributed request deduplication
- Prevents double-charges/double-creation
- Enterprise-grade reliability

**Usage Example:**
```java
@PostMapping
@Idempotent(required = true, ttlHours = 24)
public ResponseEntity<?> createBusiness(@RequestBody CreateBusinessRequest request) {
    // Implementation - idempotency handled automatically
}
```

---

### 2. Security & Tenant Isolation

#### X-Business-Id Header Validation
**Status:** ✅ Complete

**Implementation:**

Tenant Context:
- `TenantContextHolder.java` - ThreadLocal storage:
  - Thread-safe tenant context
  - Automatic cleanup (prevents leakage)
  - Validation helpers

Filter:
- `TenantIsolationFilter.java` - Servlet filter (Order=2):
  - Validates `X-Business-Id` header presence
  - Ensures UUID format
  - Cross-checks with user's assigned business (from JWT)
  - Sets tenant context for downstream use
  - Exempt paths: `/auth/*`, `/health`, `/swagger-ui`, etc.
  - Superadmin bypass (optional tenant context)

Exception Handling:
- `TenantMismatchException` → 403 Forbidden
- Security audit logging for violations

**Security Model:**
1. User authenticates → JWT issued with `business_id` claim
2. Client sends `X-Business-Id: <uuid>` header on requests
3. Filter validates header matches JWT claim
4. Tenant context set in ThreadLocal
5. Services enforce isolation via `TenantContextHolder.validateTenantAccess()`

**Benefits:**
- Hard tenant boundary enforcement
- Prevents cross-tenant data access
- Audit trail for isolation violations
- Compliant with multi-tenant best practices

---

### 3. Observability & Distributed Tracing

#### Structured JSON Logging
**Status:** ✅ Complete

**Implementation:**

MDC Context:
- `LoggingContextHolder.java` - SLF4J MDC wrapper:
  - `traceId` - W3C trace context or UUID
  - `spanId` - Current span for hierarchy
  - `businessId` - Tenant context
  - `userId` - Authenticated user
  - `requestMethod`, `requestPath`, `clientIp`

Filter:
- `LoggingContextFilter.java` - Servlet filter (Order=1):
  - Extracts W3C `traceparent` header
  - Falls back to `X-Trace-Id` / `X-Span-Id` headers
  - Generates new IDs if missing
  - Populates MDC with all context
  - Adds trace headers to response
  - Logs request start/end with timing
  - Slow request detection (> 1s → warning)

Logback Configuration:
- `logback-spring.xml` - Production-ready logging:
  - JSON logs via `logstash-logback-encoder`
  - Console logs (colorized) for development
  - Rolling file appenders (time + size based)
  - Separate audit logs (`security-audit.json`, `business-metrics.json`)
  - Async appenders for performance
  - 30-day retention (configurable)

**Log Format Example:**
```json
{
  "timestamp": "2025-10-09T14:23:45.123+0000",
  "level": "INFO",
  "thread": "http-nio-8080-exec-1",
  "logger": "com.bizsecure.portal.business.BusinessService",
  "message": "Business created successfully",
  "traceId": "0af7651916cd43dd8448eb211c80319c",
  "spanId": "b7ad6b7169203331",
  "businessId": "123e4567-e89b-12d3-a456-426614174000",
  "userId": "789e4567-e89b-12d3-a456-426614174999",
  "requestMethod": "POST",
  "requestPath": "/businesses",
  "clientIp": "192.168.1.100"
}
```

**Benefits:**
- Full request tracing across services
- Tenant-scoped log filtering
- Production debugging via correlation IDs
- Integration with ELK, Splunk, Datadog, etc.
- Slow query detection

---

#### W3C Trace Context Propagation
**Status:** ✅ Complete

**Implementation:**

Supported Headers:
- `traceparent: 00-<trace-id>-<parent-id>-01` (W3C standard)
- `X-Trace-Id: <uuid>` (fallback)
- `X-Span-Id: <uuid>` (fallback)

Flow:
1. Client → API: Sends `traceparent` header
2. `LoggingContextFilter` extracts trace/span IDs
3. MDC populated for all logs
4. API → API: Propagates via outgoing headers
5. API → Client: Echoes trace ID in response headers

**Benefits:**
- Distributed tracing across microservices
- OpenTelemetry compatible
- Vendor-neutral (Jaeger, Zipkin, Datadog, etc.)
- End-to-end request correlation

---

### 4. Data & Bootstrap

#### Idempotent Business Seeding
**Status:** ✅ Complete

**Implementation:**
- `V24__Seed_enterprise_businesses.sql` - Idempotent seed script with:
  - Deterministic UUID generation (MD5 hash of business name)
  - Find-or-create pattern (safe to run multiple times)
  - Bootstrap user creation
  - **Acme SARL** (Casablanca, Technology, ICE: 002123456789012)
  - **Boune SARL** (Rabat, Consulting, ICE: 002987654321098)
  - Business settings (currency=MAD, VAT=20%, payment terms=30 days)
  - Numbering sequences (INVOICE, QUOTE, CREDIT_NOTE) for current year

Seeded Data:
```
Acme SARL:
  - Location: Casablanca, Morocco
  - Industry: Technology
  - ICE: 002123456789012
  - Currency: MAD (secondary: EUR)
  - VAT: 20%
  - Subscription: PROFESSIONAL (1 year)

Boune SARL:
  - Location: Rabat, Morocco
  - Industry: Consulting
  - ICE: 002987654321098
  - Currency: MAD (secondary: USD)
  - VAT: 20%
  - Subscription: PROFESSIONAL (1 year)
```

**Benefits:**
- Consistent test/demo data across environments
- Safe to re-run (idempotent)
- Deterministic IDs for integration tests
- Production-ready business configurations

---

## 🚧 In Progress / Pending Features

### High Priority

1. **Business Settings API Endpoints** (Pending)
   - `GET /businesses/{id}/settings`
   - `PUT /businesses/{id}/settings`
   - Separate settings management from business entity

2. **Atomic Numbering Operations** (Pending)
   - Optimistic locking for `next-number` operation
   - `POST /businesses/{id}/numbering/next?type=INVOICE`
   - Idempotent sequence initialization
   - `POST /businesses/{id}/numbering/sequences:ensure`

3. **Domain Events System** (Pending)
   - `business.created`
   - `business.settings.updated`
   - `numbering.sequence.initialized`
   - Event bus integration (Spring Events or Kafka)

4. **Micrometer Metrics** (Pending)
   - `http.server.requests` (P95, P99 latencies)
   - `biz.numbering.next.success_total`
   - `biz.numbering.next.conflict_total`
   - `biz.created_total`
   - `biz.active_gauge`

5. **OpenAPI 3.0 Specification** (Pending)
   - Freeze API contract
   - Publish to Swagger Hub or internal registry
   - Consumer contract tests (Pact)

### Medium Priority

6. **Encryption Architecture** (Pending)
   - KMS/Vault integration
   - Field-level encryption for sensitive data
   - Key rotation playbooks

7. **Frontend Integration** (Pending)
   - Problem+JSON error drawer with `traceId`
   - Idempotency-Key generation on forms
   - X-Business-Id header injection
   - RUM telemetry events

### Low Priority

8. **Operational Runbooks** (Pending)
   - Incident response procedures
   - Key rotation playbook
   - Database failover procedures
   - Idempotency key cleanup job
   - SLO definitions and alerting rules

---

## Architecture Decisions

### Technology Stack

**Backend:**
- Java 17
- Spring Boot 3.x
- PostgreSQL 14+
- Hibernate/JPA
- Logback + Logstash Encoder

**Observability:**
- SLF4J MDC for context propagation
- W3C Trace Context (OpenTelemetry ready)
- JSON structured logging
- Micrometer (planned)

**Security:**
- JWT with RS256
- Servlet filters for tenant isolation
- ThreadLocal for context management

### Patterns Implemented

1. **Clean Architecture**
   - Domain entities with rich behavior
   - Application services (use cases)
   - Infrastructure adapters (JPA, controllers)
   - Hexagonal ports & adapters

2. **Enterprise Integration Patterns**
   - Idempotent Consumer (Idempotency-Key)
   - Correlation Identifier (traceId)
   - Tenant Isolation (X-Business-Id)
   - Structured Logging (MDC)

3. **API Design**
   - RFC-7807 Problem Details
   - Idempotency for write operations
   - Versioning ready (`/api/v1/*`)
   - OpenAPI documented (planned)

4. **Data Patterns**
   - Soft delete (is_active flag)
   - Audit columns (created_at, updated_at, created_by, updated_by)
   - Optimistic locking for concurrency
   - Deterministic UUIDs for seeding

---

## Database Schema

### Core Tables

**businesses:**
- Primary entity
- Moroccan compliance fields (ICE, RC, CNSS, IF, Patent)
- Subscription tracking
- Soft-delete support

**business_settings:**
- Per-business configuration
- VAT, currency, locale
- Payment terms, quote validity
- Feature flags

**numbering_sequences:**
- Year-based sequences
- Per-business, per-type (INVOICE, QUOTE, CREDIT_NOTE)
- Atomic increment with optimistic locking
- Annual reset capability

**idempotency_keys:**
- Request deduplication
- Response caching
- TTL-based expiration (24 hours)
- Tenant-scoped

### Indexes

Strategic indexes for performance:
- `businesses(business_name)` - UNIQUE
- `business_settings(business_id)` - UNIQUE
- `numbering_sequences(business_id, sequence_type, sequence_year, prefix)` - UNIQUE
- `idempotency_keys(idempotency_key, request_path, request_method)` - UNIQUE (partial)
- `idempotency_keys(expires_at)` - for cleanup
- `idempotency_keys(trace_id)` - for debugging

---

## Testing Strategy

### Current Coverage

Manual testing via:
- Postman collections
- cURL scripts
- Seed data verification

### Planned Coverage

1. **Unit Tests:**
   - Domain entity behavior
   - Service layer logic
   - Validator functions

2. **Integration Tests:**
   - Controller → Service → Repository
   - Idempotency key behavior
   - Tenant isolation enforcement

3. **Contract Tests:**
   - OpenAPI spec validation
   - Consumer contract tests (Pact)

4. **E2E Tests:**
   - Business creation flow
   - Settings update
   - Numbering sequence initialization
   - Idempotent retry scenarios

5. **Load Tests:**
   - Concurrent numbering operations
   - Idempotency key contention
   - Tenant isolation at scale

---

## Deployment Readiness

### Environment Configuration

**Required Environment Variables:**
```bash
# Application
SPRING_PROFILES_ACTIVE=production
SERVER_PORT=8080

# Database
DB_HOST=localhost
DB_PORT=5432
DB_NAME=bizsecure
DB_USERNAME=<vault-path>
DB_PASSWORD=<vault-path>

# JWT
JWT_SECRET_KEY=<vault-path>
JWT_EXPIRATION_MS=3600000

# Observability
ENVIRONMENT=production
LOG_LEVEL=INFO

# KMS (future)
KMS_ENDPOINT=<vault-path>
KMS_KEY_ID=<vault-path>
```

### Pre-Production Checklist

- [x] RFC-7807 error handling
- [x] Idempotency key support
- [x] Tenant isolation
- [x] Structured logging
- [x] W3C trace context
- [x] Seed data script
- [ ] OpenAPI spec published
- [ ] Metrics exposed (/actuator/metrics)
- [ ] Health checks (/actuator/health)
- [ ] Encryption at rest (KMS)
- [ ] Runbooks documented
- [ ] SLOs defined
- [ ] Alerting configured

### Performance Targets (SLOs)

**Availability:** 99.9% (month)

**Latency:**
- P50 < 100ms
- P95 < 250ms
- P99 < 500ms

**Throughput:**
- 100 RPS per instance (burst: 200 RPS)

**Numbering:**
- `next` success rate ≥ 99.99%
- Conflict resolution < 100ms

---

## Operational Notes

### Idempotency Key Cleanup

Run daily cleanup job:
```sql
DELETE FROM idempotency_keys 
WHERE expires_at < CURRENT_TIMESTAMP 
AND completed_at < (CURRENT_TIMESTAMP - INTERVAL '7 days');
```

Or via scheduled task:
```java
@Scheduled(cron = "0 0 2 * * *") // 2 AM daily
public void cleanupExpiredKeys() {
    int deleted = idempotencyService.cleanupExpiredKeys();
    log.info("Cleaned up {} expired idempotency keys", deleted);
}
```

### Monitoring Queries

**Stuck operations:**
```sql
SELECT * FROM idempotency_keys 
WHERE status = 'PROCESSING' 
AND created_at < NOW() - INTERVAL '10 minutes';
```

**Tenant isolation violations:**
```bash
grep "SECURITY: Tenant isolation violation" logs/security-audit.json | jq .
```

**Slow requests:**
```bash
grep "Slow request detected" logs/bizsecure-portal.json | jq .
```

---

## Next Steps

### Immediate (Sprint 1)
1. Implement Business Settings API endpoints
2. Add atomic numbering operations
3. Freeze OpenAPI spec

### Short-term (Sprint 2-3)
4. Domain events system
5. Micrometer metrics
6. Frontend integration (Problem+JSON, Idempotency-Key, X-Business-Id)

### Medium-term (Sprint 4-6)
7. Encryption architecture (KMS)
8. Contract tests
9. Load testing
10. Runbooks

### Long-term (Backlog)
11. Multi-region support
12. Advanced audit trail (event sourcing)
13. GraphQL API (optional)
14. Webhook system for events

---

## References

**Standards:**
- [RFC 7807 - Problem Details for HTTP APIs](https://tools.ietf.org/html/rfc7807)
- [W3C Trace Context](https://www.w3.org/TR/trace-context/)
- [OpenAPI 3.0](https://swagger.io/specification/)

**Patterns:**
- [Enterprise Integration Patterns](https://www.enterpriseintegrationpatterns.com/)
- [Clean Architecture](https://blog.cleancoder.com/uncle-bob/2012/08/13/the-clean-architecture.html)

**Observability:**
- [OpenTelemetry](https://opentelemetry.io/)
- [The Twelve-Factor App - Logs](https://12factor.net/logs)

---

## Changelog

**2025-10-09:**
- ✅ RFC-7807 Problem+JSON error handling
- ✅ Idempotency-Key support (database, service, interceptor)
- ✅ X-Business-Id tenant isolation
- ✅ Structured JSON logging with MDC
- ✅ W3C trace context propagation
- ✅ Idempotent business seeding (Acme & Boune SARL)

---

**Document Version:** 1.0
**Last Updated:** 2025-10-09
**Maintained By:** BizSecure Engineering Team

