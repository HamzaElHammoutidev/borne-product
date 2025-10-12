# BizSecure Business Module - Operational Runbooks

## Overview

This document provides **step-by-step procedures** for operating the Business Module in production. Use these runbooks for:
- Incident response
- Routine maintenance
- Performance tuning
- Troubleshooting
- Key rotation
- Database operations

**Target Audience:** Operations team, SREs, DBAs, On-call engineers

---

## 🚨 Incident Response Playbooks

### Playbook 1: High Error Rate (> 1% for 10 minutes)

**Symptoms:**
- Error rate > 1%
- Multiple 500 errors in logs
- User reports of failures

**Investigation Steps:**

1. **Check error dashboard:**
   ```bash
   # View recent errors with trace IDs
   grep '"level":"ERROR"' logs/bizsecure-portal.json | tail -50 | jq '.message, .traceId'
   ```

2. **Check for specific error types:**
   ```bash
   # Database connection errors
   grep -i "connection" logs/bizsecure-portal.json | jq '.message, .traceId'
   
   # Optimistic lock errors (numbering conflicts)
   grep -i "optimistic" logs/bizsecure-portal.json | jq '.message, .traceId'
   
   # Tenant isolation violations
   grep -i "tenant isolation" logs/security-audit.json | jq '.message, .businessId'
   ```

3. **Check database status:**
   ```sql
   -- Connection pool status
   SELECT * FROM pg_stat_activity WHERE datname = 'bizsecure';
   
   -- Long-running queries
   SELECT pid, now() - query_start as duration, query 
   FROM pg_stat_activity 
   WHERE state != 'idle' 
   ORDER BY duration DESC LIMIT 10;
   ```

4. **Check idempotency key issues:**
   ```sql
   -- Stuck processing operations
   SELECT * FROM idempotency_keys 
   WHERE status = 'PROCESSING' 
   AND created_at < NOW() - INTERVAL '10 minutes'
   ORDER BY created_at DESC;
   ```

**Resolution Steps:**

- **If database connection pool exhausted:**
  ```bash
  # Restart application (rolling restart)
  kubectl rollout restart deployment/bizsecure-api
  ```

- **If stuck idempotency keys:**
  ```sql
  -- Mark stuck keys as failed (allows retry)
  UPDATE idempotency_keys 
  SET status = 'FAILED', 
      error_message = 'Timeout - marked as failed for retry',
      error_code = 'TIMEOUT'
  WHERE status = 'PROCESSING' 
  AND created_at < NOW() - INTERVAL '10 minutes';
  ```

- **If specific service degradation:**
  ```bash
  # Enable circuit breaker / feature flag
  kubectl set env deployment/bizsecure-api FEATURE_BUSINESS_SETTINGS=false
  ```

**Post-Incident:**
- Document root cause in incident report
- Update monitoring thresholds if false positive
- Review and update this runbook

---

### Playbook 2: Numbering Sequence Conflicts (> 10 conflicts/minute)

**Symptoms:**
- High retry rate on `/numbering/next`
- Optimistic lock exceptions in logs
- Slow number generation (> 500ms P99)

**Investigation Steps:**

1. **Check conflict rate:**
   ```bash
   # Count optimistic lock errors in last hour
   grep "Optimistic lock conflict" logs/bizsecure-portal.json \
     | grep -E "$(date -u -d '1 hour ago' '+%Y-%m-%d')" \
     | wc -l
   ```

2. **Identify hot sequences:**
   ```sql
   -- Sequences with high version numbers (frequent updates)
   SELECT business_id, sequence_type, sequence_year, version, current_number
   FROM numbering_sequences
   WHERE version > 100
   ORDER BY version DESC
   LIMIT 20;
   ```

3. **Check concurrent load:**
   ```sql
   -- Active transactions modifying numbering_sequences
   SELECT * FROM pg_locks 
   WHERE relation = 'numbering_sequences'::regclass;
   ```

**Resolution Steps:**

- **If specific business has high load:**
  ```sql
  -- Check if annual reset needed
  SELECT * FROM numbering_sequences
  WHERE business_id = '<business-uuid>'
  AND annual_reset = true
  AND sequence_year < EXTRACT(YEAR FROM CURRENT_DATE);
  
  -- Manual annual reset if needed
  UPDATE numbering_sequences
  SET sequence_year = EXTRACT(YEAR FROM CURRENT_DATE),
      current_number = 1,
      version = version + 1
  WHERE business_id = '<business-uuid>'
  AND annual_reset = true
  AND sequence_year < EXTRACT(YEAR FROM CURRENT_DATE);
  ```

- **If retry backoff insufficient:**
  ```bash
  # Increase retry delays (requires code deployment)
  # Update AtomicNumberingService:
  # INITIAL_BACKOFF = 100ms (from 50ms)
  # MAX_BACKOFF = 1000ms (from 500ms)
  ```

- **If persistent hot spots:**
  ```sql
  -- Consider splitting sequences by prefix for load distribution
  -- Example: INV-A, INV-B, INV-C instead of single INV
  ```

**Post-Incident:**
- Review load testing results
- Consider horizontal scaling
- Optimize retry strategy

---

### Playbook 3: Tenant Isolation Violation Detected

**Symptoms:**
- Security audit logs show "Tenant isolation violation"
- 403 Forbidden errors for legitimate users
- Cross-tenant data access attempts

**Investigation Steps:**

1. **Review security audit logs:**
   ```bash
   # Find all tenant violations
   grep "Tenant isolation violation" logs/security-audit.json \
     | jq '{time: .timestamp, user: .userId, attempted: .businessId, traceId: .traceId}'
   ```

2. **Check user's assigned business:**
   ```sql
   SELECT u.id, u.email, u.business_id, b.business_name
   FROM users u
   LEFT JOIN businesses b ON u.business_id = b.id
   WHERE u.id = '<user-uuid>';
   ```

3. **Check JWT claims:**
   ```bash
   # Decode JWT to verify business_id claim
   echo "<jwt-token>" | jq -R 'split(".") | .[1] | @base64d | fromjson'
   ```

**Resolution Steps:**

- **If false positive (superadmin):**
  ```bash
  # Verify superadmin role
  SELECT email, role FROM users WHERE id = '<user-uuid>';
  ```

- **If JWT claim mismatch:**
  ```sql
  -- Update user's business assignment
  UPDATE users 
  SET business_id = '<correct-business-uuid>'
  WHERE id = '<user-uuid>';
  
  -- User must re-login to get new JWT
  ```

- **If malicious attempt:**
  ```sql
  -- Suspend user account
  UPDATE users 
  SET is_active = false,
      updated_at = CURRENT_TIMESTAMP
  WHERE id = '<user-uuid>';
  
  -- Log security incident
  INSERT INTO security_incidents (user_id, type, description, created_at)
  VALUES ('<user-uuid>', 'TENANT_VIOLATION', 'Attempted cross-tenant access', CURRENT_TIMESTAMP);
  ```

**Post-Incident:**
- Review logs for pattern (single user vs coordinated attack)
- Update IP blocklist if needed
- Notify security team
- Document in incident log

---

### Playbook 4: Idempotency Key Table Growing Too Large

**Symptoms:**
- `idempotency_keys` table > 1M rows
- Slow inserts on idempotency key creation
- Disk space alerts

**Investigation Steps:**

1. **Check table size:**
   ```sql
   SELECT 
     pg_size_pretty(pg_total_relation_size('idempotency_keys')) as total_size,
     COUNT(*) as row_count,
     COUNT(*) FILTER (WHERE status = 'PROCESSING') as processing_count,
     COUNT(*) FILTER (WHERE status = 'COMPLETED') as completed_count,
     COUNT(*) FILTER (WHERE status = 'FAILED') as failed_count,
     COUNT(*) FILTER (WHERE expires_at < CURRENT_TIMESTAMP) as expired_count
   FROM idempotency_keys;
   ```

2. **Check oldest entries:**
   ```sql
   SELECT created_at, expires_at, status 
   FROM idempotency_keys 
   ORDER BY created_at ASC 
   LIMIT 10;
   ```

**Resolution Steps:**

- **Run cleanup job:**
  ```sql
   -- Delete expired keys older than 7 days
   DELETE FROM idempotency_keys 
   WHERE expires_at < CURRENT_TIMESTAMP 
   AND (completed_at::timestamp) < (CURRENT_TIMESTAMP - INTERVAL '7 days')
   LIMIT 10000; -- Batch delete to avoid long locks
   
   -- Run in loop until complete:
   DO $$
   DECLARE
     deleted_count INT;
   BEGIN
     LOOP
       DELETE FROM idempotency_keys 
       WHERE id IN (
         SELECT id FROM idempotency_keys
         WHERE expires_at < CURRENT_TIMESTAMP
         AND (completed_at::timestamp) < (CURRENT_TIMESTAMP - INTERVAL '7 days')
         LIMIT 10000
       );
       
       GET DIAGNOSTICS deleted_count = ROW_COUNT;
       RAISE NOTICE 'Deleted % rows', deleted_count;
       
       EXIT WHEN deleted_count = 0;
       PERFORM pg_sleep(1); -- Pause between batches
     END LOOP;
   END $$;
   ```

- **Schedule automated cleanup:**
  ```bash
  # Add cron job (runs daily at 2 AM)
  0 2 * * * psql -d bizsecure -c "DELETE FROM idempotency_keys WHERE expires_at < CURRENT_TIMESTAMP AND (completed_at::timestamp) < (CURRENT_TIMESTAMP - INTERVAL '7 days') LIMIT 100000;"
  ```

- **Reduce TTL if needed:**
  ```java
  // In IdempotencyService.java
  private static final int DEFAULT_TTL_HOURS = 12; // Reduce from 24 to 12
  ```

**Post-Incident:**
- Monitor table growth rate
- Adjust cleanup frequency
- Consider partitioning by date

---

## 🔧 Routine Maintenance Procedures

### Procedure 1: Database Migrations

**Prerequisites:**
- Database backup created
- Migrations tested in staging
- Rollback plan documented

**Steps:**

1. **Create backup:**
   ```bash
   pg_dump -h <host> -U <user> -d bizsecure -F c -f backup_$(date +%Y%m%d_%H%M%S).dump
   ```

2. **Apply migrations:**
   ```bash
   cd bizsecure-portal/apps/api-server
   ./mvnw flyway:migrate -Dflyway.url=jdbc:postgresql://<host>:5432/bizsecure
   ```

3. **Verify migration:**
   ```sql
   SELECT version, description, installed_on, success 
   FROM flyway_schema_history 
   ORDER BY installed_on DESC 
   LIMIT 5;
   ```

4. **Test critical paths:**
   ```bash
   # Test business creation
   curl -X POST http://localhost:8080/api/v1/businesses \
     -H "Authorization: Bearer <token>" \
     -H "Content-Type: application/json" \
     -H "Idempotency-Key: $(uuidgen)" \
     -d '{"businessName": "Test Co", "ownerId": "<uuid>"}'
   
   # Test settings retrieval
   curl http://localhost:8080/api/v1/businesses/<id>/settings \
     -H "Authorization: Bearer <token>" \
     -H "X-Business-Id: <id>"
   ```

5. **Monitor for errors:**
   ```bash
   tail -f logs/bizsecure-portal.json | jq 'select(.level == "ERROR")'
   ```

**Rollback (if needed):**
```bash
# Restore from backup
pg_restore -h <host> -U <user> -d bizsecure -c backup_<timestamp>.dump

# Or use Flyway undo (if configured)
./mvnw flyway:undo
```

---

### Procedure 2: Idempotency Key Cleanup (Daily)

**Schedule:** Daily at 2 AM (low traffic)

**Steps:**

1. **Check table size before cleanup:**
   ```sql
   SELECT COUNT(*) as total, 
          pg_size_pretty(pg_total_relation_size('idempotency_keys')) as size
   FROM idempotency_keys;
   ```

2. **Run cleanup (batched for safety):**
   ```sql
   DO $$
   DECLARE
     total_deleted INT := 0;
     batch_deleted INT;
   BEGIN
     LOOP
       DELETE FROM idempotency_keys 
       WHERE id IN (
         SELECT id FROM idempotency_keys
         WHERE expires_at < CURRENT_TIMESTAMP
         AND (completed_at::timestamp) < (CURRENT_TIMESTAMP - INTERVAL '7 days')
         LIMIT 10000
       );
       
       GET DIAGNOSTICS batch_deleted = ROW_COUNT;
       total_deleted := total_deleted + batch_deleted;
       
       EXIT WHEN batch_deleted = 0;
       PERFORM pg_sleep(0.5);
     END LOOP;
     
     RAISE NOTICE 'Cleanup complete: deleted % keys', total_deleted;
   END $$;
   ```

3. **Verify cleanup:**
   ```sql
   SELECT COUNT(*) as remaining, 
          COUNT(*) FILTER (WHERE expires_at < CURRENT_TIMESTAMP) as expired
   FROM idempotency_keys;
   ```

4. **Vacuum table (monthly):**
   ```sql
   VACUUM ANALYZE idempotency_keys;
   ```

---

### Procedure 3: Annual Numbering Sequence Reset

**When:** At the start of each fiscal year (typically January 1)

**Prerequisites:**
- All pending documents finalized
- Backup created
- Users notified of maintenance window

**Steps:**

1. **Identify sequences needing reset:**
   ```sql
   SELECT business_id, sequence_type, sequence_year, current_number, version
   FROM numbering_sequences
   WHERE annual_reset = true
   AND sequence_year < EXTRACT(YEAR FROM CURRENT_DATE)
   ORDER BY business_id, sequence_type;
   ```

2. **Create audit snapshot:**
   ```sql
   CREATE TABLE numbering_sequences_snapshot_<YYYY> AS
   SELECT * FROM numbering_sequences
   WHERE sequence_year = <previous-year>;
   ```

3. **Reset sequences (or let automatic reset handle it):**
   ```sql
   -- Option A: Manual reset (for control)
   UPDATE numbering_sequences
   SET sequence_year = EXTRACT(YEAR FROM CURRENT_DATE),
       current_number = 1,
       version = version + 1,
       updated_at = CURRENT_TIMESTAMP
   WHERE annual_reset = true
   AND sequence_year < EXTRACT(YEAR FROM CURRENT_DATE);
   
   -- Option B: Let automatic reset happen on first use (recommended)
   -- The AtomicNumberingService.resetForNewYear() will handle this
   ```

4. **Verify reset:**
   ```sql
   SELECT business_id, sequence_type, sequence_year, current_number
   FROM numbering_sequences
   WHERE sequence_year = EXTRACT(YEAR FROM CURRENT_DATE)
   ORDER BY business_id, sequence_type;
   ```

5. **Test number generation:**
   ```bash
   # Test invoice number generation
   curl -X POST "http://localhost:8080/api/v1/businesses/<id>/numbering/next?type=invoice" \
     -H "Authorization: Bearer <token>" \
     -H "X-Business-Id: <id>"
   ```

---

### Procedure 4: Log Retention and Rotation

**Schedule:** Weekly review, daily rotation

**Steps:**

1. **Check log file sizes:**
   ```bash
   du -sh logs/*
   ls -lh logs/*.json
   ```

2. **Rotate logs (handled by logback, verify):**
   ```bash
   # Logback rotates automatically, check rotated files
   ls -lh logs/bizsecure-portal.*.json.gz
   ```

3. **Archive old logs to S3/GCS:**
   ```bash
   # Archive logs older than 30 days
   find logs/ -name "*.json.gz" -mtime +30 -exec aws s3 cp {} s3://bizsecure-logs/archive/ \;
   
   # Delete local copies after archiving
   find logs/ -name "*.json.gz" -mtime +30 -delete
   ```

4. **Verify log aggregation (ELK/Splunk):**
   ```bash
   # Check last indexed timestamp
   curl -X GET "http://elasticsearch:9200/bizsecure-logs/_search?pretty" \
     -H 'Content-Type: application/json' \
     -d '{"size": 1, "sort": [{"timestamp": "desc"}]}'
   ```

---

## 🔐 Security Procedures

### Procedure 5: JWT Secret Key Rotation

**Frequency:** Quarterly or on compromise

**Prerequisites:**
- New secret generated and stored in Vault
- Rollback plan documented
- Users notified of potential re-authentication

**Steps:**

1. **Generate new secret:**
   ```bash
   # Generate 512-bit secret
   openssl rand -base64 64
   ```

2. **Store in Vault:**
   ```bash
   vault kv put secret/bizsecure/jwt-new secret="<new-secret>"
   ```

3. **Deploy with dual-key support (transition period):**
   ```yaml
   # application.yml
   jwt:
     secret:
       current: ${VAULT_JWT_SECRET_NEW}
       previous: ${VAULT_JWT_SECRET_OLD}  # For validating old tokens
   ```

4. **Update verification logic:**
   ```java
   // Try current key, fall back to previous
   public boolean validateToken(String token) {
     try {
       return validateWithKey(token, currentSecret);
     } catch (Exception e) {
       return validateWithKey(token, previousSecret);
     }
   }
   ```

5. **Monitor for validation failures:**
   ```bash
   grep "JWT validation failed" logs/security-audit.json | jq '.traceId, .userId'
   ```

6. **After transition period (7 days), remove old key:**
   ```yaml
   jwt:
     secret: ${VAULT_JWT_SECRET_NEW}
   ```

---

### Procedure 6: Database Credential Rotation

**Frequency:** Monthly or on compromise

**Steps:**

1. **Create new database user:**
   ```sql
   CREATE USER bizsecure_new WITH PASSWORD '<vault-generated>';
   GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO bizsecure_new;
   GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO bizsecure_new;
   ```

2. **Update connection pool (zero-downtime):**
   ```bash
   # Update secret in Vault
   vault kv put secret/bizsecure/db-new username=bizsecure_new password=<password>
   
   # Rolling restart with new credentials
   kubectl set env deployment/bizsecure-api DB_USERNAME=bizsecure_new DB_PASSWORD_VAULT_PATH=secret/bizsecure/db-new
   kubectl rollout restart deployment/bizsecure-api
   ```

3. **Verify connectivity:**
   ```bash
   # Check application logs for connection errors
   kubectl logs -f deployment/bizsecure-api | grep -i "database\|connection"
   ```

4. **Revoke old user (after verification):**
   ```sql
   REVOKE ALL PRIVILEGES ON ALL TABLES IN SCHEMA public FROM bizsecure_old;
   DROP USER bizsecure_old;
   ```

---

## 📊 Monitoring & Alerting

### SLO Definitions

**Availability SLO:** 99.9% (43.2 minutes downtime per month)

**Latency SLOs:**
- P50 < 100ms
- P95 < 250ms
- P99 < 500ms

**Error Rate SLO:** < 0.1% (1 error per 1000 requests)

**Numbering Success Rate:** ≥ 99.99% (1 failure per 10,000 operations)

### Alert Thresholds

```yaml
alerts:
  - name: High Error Rate
    condition: error_rate > 1% for 10 minutes
    severity: critical
    action: Page on-call
    
  - name: High Latency
    condition: p99_latency > 800ms for 15 minutes
    severity: warning
    action: Notify team
    
  - name: Numbering Conflicts
    condition: numbering_conflicts > 10 per minute
    severity: warning
    action: Notify team
    
  - name: Tenant Isolation Violation
    condition: any tenant violation
    severity: critical
    action: Page security team
    
  - name: Database Connection Pool Exhausted
    condition: active_connections > 95% of pool
    severity: critical
    action: Page on-call
    
  - name: Stuck Idempotency Keys
    condition: processing keys > 10 minutes old
    severity: warning
    action: Auto-remediate (mark as failed)
```

---

## 🎯 Performance Tuning

### Tuning 1: Database Connection Pool

**Check current usage:**
```sql
SELECT count(*), state 
FROM pg_stat_activity 
WHERE datname = 'bizsecure' 
GROUP BY state;
```

**Recommended settings:**
```yaml
# application.yml
spring:
  datasource:
    hikari:
      maximum-pool-size: 20  # Adjust based on load
      minimum-idle: 5
      connection-timeout: 30000
      idle-timeout: 600000
      max-lifetime: 1800000
```

### Tuning 2: Optimistic Lock Retry Strategy

**Current settings:**
- Max retries: 5
- Initial backoff: 50ms
- Max backoff: 500ms
- Multiplier: 1.5

**High-load adjustment:**
```java
// For high-concurrency environments
private static final int MAX_RETRIES = 7;  // Increase retries
private static final int INITIAL_BACKOFF = 25;  // Faster initial retry
private static final int MAX_BACKOFF = 1000;  // Higher cap
```

### Tuning 3: Log Buffer Settings

**For high throughput:**
```xml
<!-- logback-spring.xml -->
<appender name="ASYNC_JSON" class="ch.qos.logback.classic.AsyncAppender">
  <queueSize>1024</queueSize>  <!-- Increase from 512 -->
  <discardingThreshold>0</discardingThreshold>
  <neverBlock>false</neverBlock>
  <appender-ref ref="JSON_FILE"/>
</appender>
```

---

## 🔍 Troubleshooting Guide

### Issue: "Idempotency-Key header is required"

**Cause:** Client not sending Idempotency-Key for write operations

**Solution:**
```typescript
// Ensure enterpriseApiClient is used (not raw axios)
import { enterpriseApiClient } from '@/shared/infrastructure/api/enterpriseApiClient';

// Headers are injected automatically
await enterpriseApiClient.post('/business', data);
```

---

### Issue: "X-Business-Id header validation failed"

**Cause:** Business ID not set or mismatch with JWT

**Solution:**
```typescript
// Set business ID after authentication
enterpriseApiClient.setBusinessId(business.id);

// Or pass explicitly
await enterpriseApiClient.get('/business/settings', {
  businessId: business.id
});
```

---

### Issue: High number of optimistic lock conflicts

**Cause:** Concurrent requests to same sequence

**Solutions:**
1. **Increase retry backoff** (see Tuning 2)
2. **Distribute load across prefixes**
3. **Scale horizontally** (multiple app instances)

**Verify:**
```sql
SELECT business_id, sequence_type, version 
FROM numbering_sequences 
WHERE version > 50 
ORDER BY version DESC;
```

---

## 📞 Emergency Contacts

**On-Call Engineer:** See PagerDuty schedule

**Database Team:** db-team@bizsecure.ma

**Security Team:** security@bizsecure.ma

**Escalation Path:**
1. On-call engineer (PagerDuty)
2. Team lead
3. Engineering manager
4. CTO

---

## 📚 Reference Links

**Internal:**
- [Implementation Status](BUSINESS_MODULE_IMPLEMENTATION_STATUS.md)
- [Architecture Docs](docs/architecture/)
- [API Documentation](http://localhost:8080/swagger-ui.html)

**External:**
- [RFC-7807 Problem Details](https://tools.ietf.org/html/rfc7807)
- [W3C Trace Context](https://www.w3.org/TR/trace-context/)
- [PostgreSQL Performance](https://wiki.postgresql.org/wiki/Performance_Optimization)

---

**Document Version:** 1.0
**Last Updated:** 2025-10-09
**Maintained By:** BizSecure Operations Team
**Review Schedule:** Quarterly

