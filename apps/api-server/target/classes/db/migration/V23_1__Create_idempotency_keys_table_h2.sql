-- V23.1: Create idempotency_keys table for H2 database
-- H2-compatible version of idempotency keys table
-- Enables safe retry of POST/PUT operations

CREATE TABLE IF NOT EXISTS idempotency_keys (
    id UUID PRIMARY KEY DEFAULT RANDOM_UUID(),
    
    -- Idempotency key (client-provided)
    idempotency_key VARCHAR(255) NOT NULL,
    
    -- Request context
    request_path VARCHAR(500) NOT NULL,
    request_method VARCHAR(10) NOT NULL,
    request_fingerprint VARCHAR(255),
    
    -- Tenant isolation
    business_id UUID,
    user_id UUID,
    
    -- Response storage
    response_status INTEGER,
    response_body TEXT,
    response_headers VARCHAR(4000),  -- H2: Use VARCHAR instead of JSONB
    
    -- State tracking
    status VARCHAR(20) NOT NULL DEFAULT 'PROCESSING',
    
    -- Error details (if failed)
    error_message TEXT,
    error_code VARCHAR(50),
    
    -- Timing
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    completed_at TIMESTAMP,
    expires_at TIMESTAMP NOT NULL,
    
    -- Audit
    trace_id VARCHAR(255),
    
    CONSTRAINT chk_idempotency_status CHECK (status IN ('PROCESSING', 'COMPLETED', 'FAILED')),
    CONSTRAINT chk_idempotency_method CHECK (request_method IN ('POST', 'PUT', 'PATCH', 'DELETE'))
);

-- Unique index for deduplication (H2 doesn't support partial WHERE in index)
CREATE UNIQUE INDEX IF NOT EXISTS idx_idempotency_keys_unique 
    ON idempotency_keys(idempotency_key, request_path, request_method, status);

-- Index for cleanup of expired keys
CREATE INDEX IF NOT EXISTS idx_idempotency_keys_expires_at 
    ON idempotency_keys(expires_at);

-- Index for tenant lookups
CREATE INDEX IF NOT EXISTS idx_idempotency_keys_business_id 
    ON idempotency_keys(business_id);

-- Index for user lookups (audit)
CREATE INDEX IF NOT EXISTS idx_idempotency_keys_user_id 
    ON idempotency_keys(user_id);

-- Index for trace correlation
CREATE INDEX IF NOT EXISTS idx_idempotency_keys_trace_id 
    ON idempotency_keys(trace_id);

-- Note: H2 doesn't support COMMENT ON statements
-- See entity class IdempotencyKey.java for column documentation

