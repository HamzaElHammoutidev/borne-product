# BizSecure Business Module - Encryption Architecture Design

## Overview

This document outlines the **enterprise-level encryption architecture** for the Business Module, following the playbook guidelines for data protection at rest, in transit, and in backups.

**Status:** Design Phase (Implementation Ready)
**Target:** Production deployment with KMS/Vault integration
**Compliance:** GDPR, PCI-DSS ready

---

## 1. Encryption Scope & Classification

### Data Classification (Business Module)

#### **Public/Low Sensitivity** (No column encryption)
- `country`, `locale`, `timezone`
- `is_active`, `fiscal_year_end`
- `company_size`, `industry`
- Feature flags, template preferences
- Audit timestamps

#### **Moderate Sensitivity** (Deterministic encryption)
- `business_name` - For search/indexing while protecting identity
- `city`, `postal_code` - Geographic PII
- `ice`, `rc`, `cnss` - Moroccan business identifiers (searchable)
- `phone` - Contact information

#### **High Sensitivity** (Randomized AEAD encryption)
- `email` - Personal identifiable information
- `tax_id`, `if_field` - Tax identifiers
- `address` - Full address (not searchable)
- Business settings: `email_signature`, `footer_text`, `payment_instructions`

#### **Secrets** (KMS-encrypted, never logged)
- API keys (future)
- Webhook secrets (future)
- Integration credentials (future)

---

## 2. Key Management Architecture

### Key Hierarchy

```
Root Key (KMS-managed, non-exportable)
  └─> Master KEK (Key Encryption Key)
        ├─> Tenant KEK (per-business, optional)
        │     └─> Field DEK (Data Encryption Key)
        └─> Global DEK (for cross-tenant search)
```

### Key Types

**KEK (Key Encryption Key):**
- Stored in KMS/Vault Transit
- Used to wrap/unwrap DEKs
- Never leaves KMS
- Rotated every 12 months

**DEK (Data Encryption Key):**
- 256-bit AES key
- Encrypted at rest (wrapped by KEK)
- Cached in memory (with TTL)
- Per-field or per-tenant

**Search Key (Blind Index Key):**
- HMAC-SHA256 key
- Used for encrypted field search
- Per-field basis
- Allows exact-match queries

---

## 3. Encryption Methods

### A) Envelope Encryption (AEAD)

**Algorithm:** AES-256-GCM (Galois/Counter Mode)

**Process:**
1. Generate random 96-bit nonce (IV)
2. Encrypt plaintext with DEK → ciphertext + auth tag
3. Store: `nonce || ciphertext || tag` (concatenated)
4. DEK is encrypted with KEK and stored separately

**Storage Format:**
```
encrypted_field: <base64(nonce || ciphertext || tag)>
field_dek_id: <uuid>  -- Reference to encrypted DEK
field_nonce: <base64(nonce)>  -- Stored separately for indexing
```

**Use Cases:**
- High-sensitivity fields (email, address)
- No search required
- Maximum security

---

### B) Deterministic Encryption (SIV Mode)

**Algorithm:** AES-256-SIV (Synthetic IV)

**Process:**
1. Derive IV from plaintext + tenant salt
2. Encrypt with DEK → deterministic ciphertext
3. Same plaintext always → same ciphertext (within tenant)

**Storage Format:**
```
encrypted_field: <base64(ciphertext)>
field_dek_id: <uuid>
```

**Use Cases:**
- Moderate-sensitivity fields requiring search
- `business_name`, `ice`, `rc`
- Enables WHERE clauses on encrypted data

---

### C) Blind Index (for searchable encrypted fields)

**Algorithm:** HMAC-SHA256

**Process:**
1. Hash plaintext with blind index key → hash
2. Store hash alongside encrypted value
3. Search via hash comparison

**Storage Format:**
```
encrypted_field: <base64(ciphertext)>
field_blind_index: <base64(hmac_sha256(plaintext, blind_key))>
```

**Query Pattern:**
```sql
-- Instead of: WHERE business_name = 'Acme SARL'
-- Use: WHERE business_name_blind_index = hmac_sha256('Acme SARL', blind_key)
```

**Use Cases:**
- Exact-match queries on encrypted fields
- Case-insensitive search (normalize before hashing)
- Complements deterministic encryption

---

## 4. Database Schema Enhancements

### Migration: V26__Add_encryption_support.sql

```sql
-- Add encryption metadata columns to businesses table
ALTER TABLE businesses
ADD COLUMN encryption_version INTEGER NOT NULL DEFAULT 1,
ADD COLUMN business_name_encrypted TEXT,
ADD COLUMN business_name_blind_index VARCHAR(64),
ADD COLUMN email_encrypted TEXT,
ADD COLUMN email_blind_index VARCHAR(64),
ADD COLUMN address_encrypted TEXT,
ADD COLUMN ice_encrypted TEXT,
ADD COLUMN ice_blind_index VARCHAR(64),
ADD COLUMN phone_encrypted TEXT,
ADD COLUMN dek_id UUID;

-- Indexes for blind index searches
CREATE INDEX idx_businesses_name_blind ON businesses(business_name_blind_index);
CREATE INDEX idx_businesses_email_blind ON businesses(email_blind_index);
CREATE INDEX idx_businesses_ice_blind ON businesses(ice_blind_index);

-- Encryption keys table (DEKs stored encrypted by KEK)
CREATE TABLE encryption_keys (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    key_type VARCHAR(20) NOT NULL,  -- DEK, BLIND_INDEX
    encrypted_key TEXT NOT NULL,    -- DEK encrypted by KEK
    kek_version INTEGER NOT NULL,   -- KEK version used
    algorithm VARCHAR(50) NOT NULL, -- AES-256-GCM, AES-256-SIV
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    rotated_at TIMESTAMP,
    is_active BOOLEAN NOT NULL DEFAULT true,
    
    -- Tenant scope (NULL = global key)
    business_id UUID,
    
    CONSTRAINT chk_key_type CHECK (key_type IN ('DEK', 'BLIND_INDEX', 'SEARCH'))
);

CREATE INDEX idx_encryption_keys_business ON encryption_keys(business_id);
CREATE INDEX idx_encryption_keys_active ON encryption_keys(is_active) WHERE is_active = true;
```

---

## 5. KMS/Vault Integration

### Configuration

**Vault Transit Engine:**
```hcl
# Enable transit secrets engine
vault secrets enable transit

# Create encryption key
vault write -f transit/keys/bizsecure-kek \
  type=aes256-gcm96 \
  exportable=false \
  allow_plaintext_backup=false

# Create policy
vault policy write bizsecure-app - <<EOF
path "transit/encrypt/bizsecure-kek" {
  capabilities = ["create", "update"]
}
path "transit/decrypt/bizsecure-kek" {
  capabilities = ["create", "update"]
}
path "transit/rewrap/bizsecure-kek" {
  capabilities = ["create", "update"]
}
EOF
```

**Application Configuration:**
```yaml
# application.yml
encryption:
  provider: vault  # or aws-kms, gcp-kms
  vault:
    address: ${VAULT_ADDR}
    token: ${VAULT_TOKEN}  # Or AppRole auth
    transit:
      mount: transit
      key-name: bizsecure-kek
  cache:
    ttl-minutes: 60  # Cache DEKs for 1 hour
    max-size: 1000
```

---

## 6. Implementation Classes (Design)

### EncryptionService Interface

```java
public interface EncryptionService {
    
    /**
     * Encrypt field with AEAD (randomized)
     * Returns: nonce||ciphertext||tag
     */
    String encryptAEAD(String plaintext, UUID dekId);
    
    /**
     * Decrypt AEAD encrypted field
     */
    String decryptAEAD(String encrypted, UUID dekId);
    
    /**
     * Encrypt field deterministically (for search)
     * Returns: ciphertext (same for same input within tenant)
     */
    String encryptDeterministic(String plaintext, UUID dekId, UUID tenantId);
    
    /**
     * Decrypt deterministic encrypted field
     */
    String decryptDeterministic(String encrypted, UUID dekId);
    
    /**
     * Generate blind index for searchable encryption
     * Returns: HMAC-SHA256 hash
     */
    String generateBlindIndex(String plaintext, UUID blindKeyId, UUID tenantId);
    
    /**
     * Generate new DEK
     */
    UUID generateDEK(UUID tenantId, String algorithm);
    
    /**
     * Rotate DEK (re-encrypt all data with new key)
     */
    void rotateDEK(UUID oldDekId, UUID newDekId);
}
```

### VaultEncryptionService Implementation

```java
@Service
public class VaultEncryptionService implements EncryptionService {
    
    private final VaultTemplate vaultTemplate;
    private final EncryptionKeyRepository keyRepository;
    private final LoadingCache<UUID, byte[]> dekCache;
    
    @Override
    public String encryptAEAD(String plaintext, UUID dekId) {
        // 1. Get DEK from cache or Vault
        byte[] dek = getDEK(dekId);
        
        // 2. Generate random nonce
        byte[] nonce = generateNonce(12);  // 96 bits
        
        // 3. Encrypt with AES-GCM
        Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
        GCMParameterSpec spec = new GCMParameterSpec(128, nonce);
        cipher.init(Cipher.ENCRYPT_MODE, new SecretKeySpec(dek, "AES"), spec);
        byte[] ciphertext = cipher.doFinal(plaintext.getBytes(UTF_8));
        
        // 4. Concatenate: nonce || ciphertext (tag is included in ciphertext)
        byte[] result = concat(nonce, ciphertext);
        
        return Base64.getEncoder().encodeToString(result);
    }
    
    private byte[] getDEK(UUID dekId) {
        // Try cache first
        byte[] cached = dekCache.getIfPresent(dekId);
        if (cached != null) return cached;
        
        // Fetch from database
        EncryptionKey key = keyRepository.findById(dekId)
            .orElseThrow(() -> new ResourceNotFoundException("EncryptionKey", dekId.toString()));
        
        // Decrypt DEK using Vault Transit
        VaultTransitContext ctx = VaultTransitContext.builder()
            .ciphertext(key.getEncryptedKey())
            .build();
        VaultDecryptionResult result = vaultTemplate.opsForTransit()
            .decrypt("bizsecure-kek", ctx);
        
        byte[] dek = Base64.getDecoder().decode(result.getPlaintext());
        
        // Cache for future use
        dekCache.put(dekId, dek);
        
        return dek;
    }
}
```

---

## 7. Migration Strategy (Zero-Downtime)

### Phase 1: Schema Expansion (Week 1)
- Add `*_encrypted` and `*_blind_index` columns
- Keep original columns intact
- Dual-write mode (write to both)

### Phase 2: Backfill Encryption (Week 2-3)
- Background worker encrypts existing data
- Batched updates (1000 rows at a time)
- Progress tracking table
- Pausable/resumable

### Phase 3: Read Switchover (Week 4)
- Application reads from `*_encrypted` columns
- Fall back to plaintext if encrypted is null
- Monitor for missing data

### Phase 4: Cleanup (Week 5)
- Verify all data encrypted
- Drop plaintext columns
- Rename `*_encrypted` → original column name

---

## 8. Key Rotation Playbook

### Rotation Triggers
- **Time-based:** Every 12 months (KEK), 24 months (DEK)
- **Compromise:** Immediate rotation
- **Compliance:** As required by policy

### KEK Rotation (No data re-encryption)

**Steps:**
1. Create new KEK version in Vault
2. Re-wrap all DEKs with new KEK
3. Update `kek_version` in `encryption_keys` table
4. Deprecate old KEK (keep for 30 days)
5. Delete old KEK after grace period

**Downtime:** Zero (dual-key support)

### DEK Rotation (Requires data re-encryption)

**Steps:**
1. Generate new DEK
2. Create background job to re-encrypt data
3. Track progress in `encryption_rotation_progress` table
4. Update `dek_id` references after re-encryption
5. Deactivate old DEK (keep for audit)

**Downtime:** Zero (rolling re-encryption)

---

## 9. Performance Considerations

### Encryption Overhead
- AEAD encryption: ~0.5ms per field
- Deterministic encryption: ~0.3ms per field
- Blind index generation: ~0.2ms per field
- DEK cache hit: < 0.1ms
- DEK cache miss (Vault call): ~5-10ms

### Optimization Strategies
1. **DEK Caching:** In-memory cache with 1-hour TTL
2. **Batch Operations:** Encrypt/decrypt in batches
3. **Connection Pooling:** Vault client connection pool
4. **Async Encryption:** Background jobs for bulk operations

### Expected Latency Impact
- API calls: +2-5ms (acceptable for P95 < 250ms SLO)
- Bulk operations: +20-30% (background jobs acceptable)

---

## 10. Security Controls

### Access Controls

**KMS/Vault:**
- Application has `encrypt/decrypt` only
- No `read/export` capabilities
- AppRole authentication (not static tokens)
- IP allowlist
- Audit logging enabled

**Database:**
- Encrypted columns: `SELECT` only (no direct `UPDATE`)
- Application service layer enforces encryption
- DBAs cannot read plaintext
- Separate schema for encryption keys

### Audit Trail

**Logged Operations:**
- Every encrypt/decrypt call → KMS audit log
- DEK creation/rotation → application audit log
- Key access → Vault audit log
- Failed decryption attempts → security alert

**Audit Fields:**
```json
{
  "timestamp": "2025-10-09T14:23:45.123Z",
  "operation": "encrypt|decrypt|rotate",
  "field_name": "email",
  "dek_id": "...",
  "tenant_id": "...",
  "user_id": "...",
  "trace_id": "...",
  "success": true|false
}
```

---

## 11. Implementation Code Structure

### Java Classes (To Be Created)

```
common/
├── encryption/
│   ├── EncryptionService.java (interface)
│   ├── VaultEncryptionService.java (Vault implementation)
│   ├── AwsKmsEncryptionService.java (AWS KMS implementation)
│   ├── EncryptionKey.java (entity)
│   ├── EncryptionKeyRepository.java
│   ├── EncryptionConfig.java (Spring configuration)
│   ├── DEKCache.java (Caffeine cache)
│   ├── BlindIndexGenerator.java
│   └── EncryptionUtils.java (helpers)
├── converters/
│   ├── EncryptedStringConverter.java (JPA AttributeConverter)
│   └── DeterministicEncryptedConverter.java
└── exceptions/
    ├── EncryptionException.java
    ├── DecryptionException.java
    └── KeyNotFoundException.java
```

### Usage Example

```java
@Entity
@Table(name = "businesses")
public class BusinessEntity {
    
    // Plaintext field (migration transition)
    @Column(name = "email")
    private String emailPlaintext;
    
    // Encrypted field (AEAD)
    @Column(name = "email_encrypted")
    @Convert(converter = EncryptedStringConverter.class)
    private String email;
    
    // Blind index for search
    @Column(name = "email_blind_index")
    private String emailBlindIndex;
    
    // DEK reference
    @Column(name = "email_dek_id")
    private UUID emailDekId;
    
    // Setter with automatic encryption
    public void setEmail(String email) {
        this.email = email;  // Converter handles encryption
        this.emailBlindIndex = blindIndexGenerator.generate(email, emailDekId, businessId);
    }
}
```

---

## 12. Vault Transit Integration

### Encrypt Request

```bash
curl \
  --header "X-Vault-Token: $VAULT_TOKEN" \
  --request POST \
  --data '{"plaintext": "'"$(echo -n 'sensitive data' | base64)"'"}' \
  https://vault:8200/v1/transit/encrypt/bizsecure-kek
```

**Response:**
```json
{
  "data": {
    "ciphertext": "vault:v1:8SDd3WHDOjf7mq69CyCqYjBXAiQQAVZRkFM13ok481zoCmHnSeDX9vyf7w=="
  }
}
```

### Decrypt Request

```bash
curl \
  --header "X-Vault-Token: $VAULT_TOKEN" \
  --request POST \
  --data '{"ciphertext": "vault:v1:8SDd3WHDOjf7mq..."}' \
  https://vault:8200/v1/transit/decrypt/bizsecure-kek
```

---

## 13. Backup & DR Considerations

### Encrypted Backups

**PostgreSQL:**
```bash
# Backup with encryption
pg_dump -h localhost -U postgres bizsecure | \
  gpg --encrypt --recipient backup@bizsecure.ma | \
  aws s3 cp - s3://bizsecure-backups/$(date +%Y%m%d).sql.gpg

# Restore
aws s3 cp s3://bizsecure-backups/20251009.sql.gpg - | \
  gpg --decrypt | \
  psql -h localhost -U postgres bizsecure
```

**Key Backup:**
- KEKs are non-exportable (KMS-managed)
- DEKs are backed up encrypted by KEK
- Recovery requires KMS access
- **DR Plan:** Multi-region KMS replication

---

## 14. Compliance & Standards

### GDPR Compliance

**Right to Erasure:**
- Delete DEK → data becomes permanently unrecoverable
- No need to delete ciphertext (crypto-shredding)
- Audit log of deletion

**Right to Access:**
- Decrypt and export user's data
- Include encryption metadata in export

### PCI-DSS (Future - if storing payment data)

- KEKs in HSM or KMS (non-exportable)
- DEKs rotated annually
- Access logs retained for 1 year
- Quarterly key rotation review

---

## 15. Monitoring & Alerting

### Metrics to Track

```
# Encryption operations
encryption.encrypt.duration (P50, P95, P99)
encryption.decrypt.duration (P50, P95, P99)
encryption.cache.hit_rate (%)
encryption.cache.miss_total

# Key operations
encryption.dek.generated.total
encryption.dek.rotated.total
encryption.kek.rotated.total

# Errors
encryption.error.total (by type: key_not_found, kms_unavailable, decrypt_failed)
```

### Alerts

```yaml
- name: High Decryption Failure Rate
  condition: decryption_error_rate > 1% for 5 minutes
  severity: critical
  action: Page on-call + Check KMS connectivity
  
- name: KMS Unavailable
  condition: kms_connection_failed
  severity: critical
  action: Activate circuit breaker + Page SRE
  
- name: DEK Cache Miss Rate High
  condition: cache_miss_rate > 50% for 10 minutes
  severity: warning
  action: Increase cache size or TTL
```

---

## 16. Testing Strategy

### Unit Tests
- Encrypt → Decrypt round-trip
- Deterministic encryption consistency
- Blind index collision resistance
- KEK rotation (mock Vault)

### Integration Tests
- Full Vault Transit integration
- Key caching behavior
- Circuit breaker on KMS failure
- Migration simulation

### Performance Tests
- Encrypt/decrypt latency under load
- Cache hit rate optimization
- Concurrent encryption operations
- Bulk re-encryption performance

---

## 17. Rollout Plan

### Prerequisites
- [ ] Vault Transit engine configured
- [ ] Application AppRole created
- [ ] Encryption keys generated in Vault
- [ ] Staging environment tested
- [ ] Backup/restore procedures tested
- [ ] Runbook documented

### Phase 1: Infrastructure (Week 1)
- Deploy Vault cluster (HA setup)
- Configure transit engine
- Create KEK
- Test connectivity from app

### Phase 2: Code Deployment (Week 2)
- Deploy encryption service classes
- Deploy with dual-write enabled
- Monitor error rates

### Phase 3: Data Migration (Week 3-4)
- Run backfill encryption job
- Monitor progress (% encrypted)
- Validate data integrity

### Phase 4: Switchover (Week 5)
- Enable encrypted reads
- Monitor for issues
- Gradual rollout (10% → 50% → 100%)

### Phase 5: Cleanup (Week 6)
- Drop plaintext columns
- Remove dual-write code
- Performance optimization

---

## 18. Failure Modes & Circuit Breakers

### Scenario 1: Vault Unavailable

**Detection:**
- Connection timeout > 5s
- 3 consecutive failures

**Response:**
1. Open circuit breaker
2. Return 503 Service Unavailable
3. Page SRE team
4. Use cached DEKs (if available)

**Recovery:**
- Automatic retry with exponential backoff
- Close circuit after 3 successful calls

### Scenario 2: Decryption Failure

**Detection:**
- Invalid ciphertext
- DEK not found
- Authentication tag mismatch

**Response:**
1. Log security alert
2. Return 500 Internal Server Error
3. Include trace ID for investigation
4. Do NOT expose plaintext error details

### Scenario 3: DEK Cache Corruption

**Detection:**
- Decryption fails for previously working data
- Cache poisoning detected

**Response:**
1. Invalidate entire cache
2. Reload DEKs from Vault
3. Retry operation
4. Alert security team

---

## 19. Cost Estimation

### KMS/Vault Costs

**Vault (Self-Hosted):**
- Infrastructure: ~$500/month (HA cluster)
- Maintenance: 40 hours/month
- Total: ~$8,000/month

**AWS KMS:**
- KEK: $1/month per key
- API calls: $0.03/10,000 requests
- Estimated: ~$50-200/month (depending on volume)

**Recommendation:** AWS KMS for simplicity, Vault for advanced features

---

## 20. Decision Log

### Why AES-256-GCM?
✅ AEAD (authenticated encryption)
✅ Fast (hardware acceleration)
✅ NIST approved
✅ Widely supported

### Why Envelope Encryption?
✅ Separates data keys from encryption keys
✅ Enables key rotation without data re-encryption (KEK rotation)
✅ Reduces KMS API calls (DEK caching)
✅ Industry best practice

### Why Blind Indexes?
✅ Enables search on encrypted data
✅ Protects against rainbow tables (per-tenant salts)
✅ Minimal performance impact
✅ GDPR compliant (pseudonymization)

---

## 21. Next Steps

### Immediate (To Start Implementation)
1. Set up Vault cluster in staging
2. Create Vault policy and AppRole
3. Implement `EncryptionService` interface
4. Create migration V26
5. Write unit tests

### Short-term
6. Implement JPA converters
7. Create backfill encryption job
8. Test key rotation playbook
9. Load test encryption overhead

### Long-term
10. Multi-region key replication
11. Hardware Security Module (HSM) integration
12. Automated key rotation
13. Compliance audit preparation

---

**Document Version:** 1.0
**Last Updated:** 2025-10-09
**Status:** Design Complete - Ready for Implementation
**Maintained By:** BizSecure Security Team

