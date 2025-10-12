-- V23: Create idempotency_keys table for idempotent operations
-- Enables safe retry of POST/PUT operations across distributed systems
-- Implements enterprise-level deduplication with TTL

CREATE TABLE IF NOT EXISTS idempotency_keys (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    
    -- Idempotency key (client-provided)
    idempotency_key VARCHAR(255) NOT NULL,
    
    -- Request context
    request_path VARCHAR(500) NOT NULL,
    request_method VARCHAR(10) NOT NULL,
    request_fingerprint VARCHAR(255),  -- Hash of request body for additional safety
    
    -- Tenant isolation
    business_id UUID,
    user_id UUID,
    
    -- Response storage
    response_status INTEGER,
    response_body TEXT,
    response_headers JSONB,
    
    -- State tracking
    status VARCHAR(20) NOT NULL DEFAULT 'PROCESSING',
    -- PROCESSING: operation in progress
    -- COMPLETED: operation completed successfully
    -- FAILED: operation failed
    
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

-- Unique constraint: one key per (key + path + method) combination
-- This prevents the same idempotency key from being reused for different operations
CREATE UNIQUE INDEX idx_idempotency_keys_unique 
    ON idempotency_keys(idempotency_key, request_path, request_method)
    WHERE status != 'FAILED';  -- Allow retry of failed operations

-- Index for cleanup of expired keys
CREATE INDEX idx_idempotency_keys_expires_at 
    ON idempotency_keys(expires_at) 
    WHERE expires_at < CURRENT_TIMESTAMP;

-- Index for tenant lookups
CREATE INDEX idx_idempotency_keys_business_id 
    ON idempotency_keys(business_id) 
    WHERE business_id IS NOT NULL;

-- Index for user lookups (audit)
CREATE INDEX idx_idempotency_keys_user_id 
    ON idempotency_keys(user_id) 
    WHERE user_id IS NOT NULL;

-- Index for trace correlation
CREATE INDEX idx_idempotency_keys_trace_id 
    ON idempotency_keys(trace_id) 
    WHERE trace_id IS NOT NULL;

-- Foreign keys
ALTER TABLE idempotency_keys
    ADD CONSTRAINT fk_idempotency_keys_business_id
    FOREIGN KEY (business_id) REFERENCES businesses(id) ON DELETE CASCADE;

ALTER TABLE idempotency_keys
    ADD CONSTRAINT fk_idempotency_keys_user_id
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL;

-- Comments for documentation
COMMENT ON TABLE idempotency_keys IS 'Stores idempotency keys to prevent duplicate operations in distributed systems';
COMMENT ON COLUMN idempotency_keys.idempotency_key IS 'Client-provided UUID for request deduplication';
COMMENT ON COLUMN idempotency_keys.request_fingerprint IS 'Hash of request body to ensure identical requests';
COMMENT ON COLUMN idempotency_keys.expires_at IS 'TTL for key (typically 24 hours); cleanup job removes expired entries';
COMMENT ON COLUMN idempotency_keys.status IS 'PROCESSING=in flight, COMPLETED=done, FAILED=error (can retry)';

-- Scheduled cleanup job (PostgreSQL syntax - adjust for your DB)
-- Run this via cron or application scheduler:
-- DELETE FROM idempotency_keys WHERE expires_at < CURRENT_TIMESTAMP AND completed_at < (CURRENT_TIMESTAMP - INTERVAL '7 days');

