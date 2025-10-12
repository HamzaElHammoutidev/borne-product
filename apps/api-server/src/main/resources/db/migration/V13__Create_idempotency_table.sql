-- Migration: Create idempotency keys table
-- Author: BizSecure Engineering Team
-- Date: 2025-10-12

-- Create idempotency_keys table for request deduplication
CREATE TABLE IF NOT EXISTS idempotency_keys (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    idempotency_key VARCHAR(255) NOT NULL UNIQUE,
    operation VARCHAR(100) NOT NULL,
    business_id UUID NOT NULL,
    user_id UUID,
    request_hash VARCHAR(64),
    response_status INTEGER,
    response_body TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    expires_at TIMESTAMP NOT NULL,
    
    -- Composite index for fast lookups
    CONSTRAINT idx_idempotency_key_operation UNIQUE(idempotency_key, operation)
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_idempotency_business_id ON idempotency_keys(business_id);
CREATE INDEX IF NOT EXISTS idx_idempotency_created_at ON idempotency_keys(created_at);
CREATE INDEX IF NOT EXISTS idx_idempotency_expires_at ON idempotency_keys(expires_at);

-- Add comments for documentation
COMMENT ON TABLE idempotency_keys IS 'Stores idempotency keys for request deduplication (TTL: 24 hours)';
COMMENT ON COLUMN idempotency_keys.idempotency_key IS 'Client-provided idempotency key (UUID recommended)';
COMMENT ON COLUMN idempotency_keys.operation IS 'Operation type (e.g., CREATE_INVOICE, UPDATE_INVOICE)';
COMMENT ON COLUMN idempotency_keys.request_hash IS 'SHA-256 hash of request body for validation';
COMMENT ON COLUMN idempotency_keys.response_body IS 'Cached response body for idempotent replay';
COMMENT ON COLUMN idempotency_keys.expires_at IS 'Expiration timestamp (24 hours from creation)';

