-- Migration: Create webhook outbox table for reliable event delivery
-- Author: BizSecure Engineering Team
-- Date: 2025-10-12

-- Create webhook_events table using outbox pattern
CREATE TABLE IF NOT EXISTS webhook_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID NOT NULL,
    event_type VARCHAR(100) NOT NULL,
    aggregate_type VARCHAR(50) NOT NULL,
    aggregate_id UUID NOT NULL,
    payload JSONB NOT NULL,
    signature VARCHAR(256),
    status VARCHAR(20) NOT NULL DEFAULT 'PENDING',
    retry_count INTEGER DEFAULT 0,
    max_retries INTEGER DEFAULT 3,
    next_retry_at TIMESTAMP,
    last_error TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    processed_at TIMESTAMP,
    
    CONSTRAINT chk_webhook_status CHECK (status IN ('PENDING', 'PROCESSING', 'DELIVERED', 'FAILED', 'CANCELLED'))
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_webhook_business_id ON webhook_events(business_id);
CREATE INDEX IF NOT EXISTS idx_webhook_status ON webhook_events(status);
CREATE INDEX IF NOT EXISTS idx_webhook_event_type ON webhook_events(event_type);
CREATE INDEX IF NOT EXISTS idx_webhook_aggregate ON webhook_events(aggregate_type, aggregate_id);
CREATE INDEX IF NOT EXISTS idx_webhook_created_at ON webhook_events(created_at);
CREATE INDEX IF NOT EXISTS idx_webhook_next_retry ON webhook_events(next_retry_at) WHERE status = 'PENDING';

-- Create webhook_subscribers table for endpoint configuration
CREATE TABLE IF NOT EXISTS webhook_subscribers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID NOT NULL,
    endpoint_url VARCHAR(500) NOT NULL,
    secret_key VARCHAR(256) NOT NULL,
    event_types VARCHAR ARRAY,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    last_success_at TIMESTAMP,
    last_failure_at TIMESTAMP,
    failure_count INTEGER DEFAULT 0
);

-- Create indexes for webhook subscribers
CREATE INDEX IF NOT EXISTS idx_webhook_sub_business_id ON webhook_subscribers(business_id);
CREATE INDEX IF NOT EXISTS idx_webhook_sub_is_active ON webhook_subscribers(is_active);

-- Add comments for documentation
COMMENT ON TABLE webhook_events IS 'Outbox pattern for reliable webhook event delivery';
COMMENT ON COLUMN webhook_events.event_type IS 'Event type (e.g., INVOICE_CREATED, INVOICE_PAID, INVOICE_OVERDUE)';
COMMENT ON COLUMN webhook_events.aggregate_type IS 'Aggregate root type (e.g., INVOICE, PAYMENT)';
COMMENT ON COLUMN webhook_events.payload IS 'Event payload in JSON format';
COMMENT ON COLUMN webhook_events.signature IS 'HMAC-SHA256 signature for webhook verification';
COMMENT ON COLUMN webhook_events.status IS 'Delivery status (PENDING, PROCESSING, DELIVERED, FAILED, CANCELLED)';

COMMENT ON TABLE webhook_subscribers IS 'Webhook endpoint subscriptions for businesses';
COMMENT ON COLUMN webhook_subscribers.endpoint_url IS 'HTTPS URL to receive webhook events';
COMMENT ON COLUMN webhook_subscribers.secret_key IS 'Secret key for HMAC signature generation';
COMMENT ON COLUMN webhook_subscribers.event_types IS 'Array of subscribed event types (null = all events)';

