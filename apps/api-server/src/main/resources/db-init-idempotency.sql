-- Create idempotency_keys table if it doesn't exist (H2 compatible)
CREATE TABLE IF NOT EXISTS idempotency_keys (
    id UUID DEFAULT RANDOM_UUID() PRIMARY KEY,
    idempotency_key VARCHAR(255) NOT NULL,
    request_path VARCHAR(500) NOT NULL,
    request_method VARCHAR(10) NOT NULL,
    request_fingerprint VARCHAR(255),
    business_id UUID,
    user_id UUID,
    response_status INTEGER,
    response_body CLOB,
    response_headers VARCHAR(4000),
    status VARCHAR(20) DEFAULT 'PROCESSING' NOT NULL,
    error_message CLOB,
    error_code VARCHAR(50),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
    completed_at TIMESTAMP,
    expires_at TIMESTAMP NOT NULL,
    trace_id VARCHAR(255)
);

CREATE INDEX IF NOT EXISTS idx_idempotency_lookup ON idempotency_keys(idempotency_key, request_path, request_method);
CREATE INDEX IF NOT EXISTS idx_idempotency_expires ON idempotency_keys(expires_at);
CREATE INDEX IF NOT EXISTS idx_idempotency_business ON idempotency_keys(business_id);

