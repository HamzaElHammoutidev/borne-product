-- Enhance invoices table with additional fields for enterprise-level features
-- Migration: V9__Enhance_invoices_table.sql

-- Add new columns to invoices table
ALTER TABLE invoices 
ADD COLUMN IF NOT EXISTS priority VARCHAR(10) DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high')),
ADD COLUMN IF NOT EXISTS currency VARCHAR(3) DEFAULT 'EUR' CHECK (currency ~ '^[A-Z]{3}$'),
ADD COLUMN IF NOT EXISTS last_payment_date DATE,
ADD COLUMN IF NOT EXISTS status_changed_at TIMESTAMP,
ADD COLUMN IF NOT EXISTS status_changed_by UUID,
ADD COLUMN IF NOT EXISTS last_modified_by UUID,
ADD COLUMN IF NOT EXISTS version INTEGER DEFAULT 1,
ADD COLUMN IF NOT EXISTS terms TEXT;

-- Create invoice_tags table for storing invoice tags
CREATE TABLE IF NOT EXISTS invoice_tags (
    invoice_id UUID NOT NULL,
    tag VARCHAR(50) NOT NULL,
    PRIMARY KEY (invoice_id, tag),
    FOREIGN KEY (invoice_id) REFERENCES invoices(id) ON DELETE CASCADE
);

-- Add indexes for better performance
CREATE INDEX IF NOT EXISTS idx_invoices_priority ON invoices(priority);
CREATE INDEX IF NOT EXISTS idx_invoices_currency ON invoices(currency);
CREATE INDEX IF NOT EXISTS idx_invoices_last_payment_date ON invoices(last_payment_date);
CREATE INDEX IF NOT EXISTS idx_invoices_status_changed_at ON invoices(status_changed_at);
CREATE INDEX IF NOT EXISTS idx_invoices_status_changed_by ON invoices(status_changed_by);
CREATE INDEX IF NOT EXISTS idx_invoices_last_modified_by ON invoices(last_modified_by);
CREATE INDEX IF NOT EXISTS idx_invoices_version ON invoices(version);
CREATE INDEX IF NOT EXISTS idx_invoice_tags_tag ON invoice_tags(tag);

-- Update existing invoices to have default values
UPDATE invoices 
SET priority = 'medium', 
    currency = 'EUR', 
    version = 1 
WHERE priority IS NULL OR currency IS NULL OR version IS NULL;

-- Add constraints
ALTER TABLE invoices 
ALTER COLUMN priority SET NOT NULL,
ALTER COLUMN currency SET NOT NULL,
ALTER COLUMN version SET NOT NULL;

-- Add comments for documentation
COMMENT ON COLUMN invoices.priority IS 'Priority level of the invoice (low, medium, high)';
COMMENT ON COLUMN invoices.currency IS 'Currency code (ISO 4217)';
COMMENT ON COLUMN invoices.last_payment_date IS 'Date of the most recent payment';
COMMENT ON COLUMN invoices.status_changed_at IS 'Timestamp when status was last changed';
COMMENT ON COLUMN invoices.status_changed_by IS 'User ID who last changed the status';
COMMENT ON COLUMN invoices.last_modified_by IS 'User ID who last modified the invoice';
COMMENT ON COLUMN invoices.version IS 'Version number for optimistic locking';
COMMENT ON COLUMN invoices.terms IS 'Terms and conditions for the invoice';

COMMENT ON TABLE invoice_tags IS 'Tags associated with invoices for categorization and filtering';
COMMENT ON COLUMN invoice_tags.invoice_id IS 'Reference to the invoice';
COMMENT ON COLUMN invoice_tags.tag IS 'Tag value (max 50 characters)';
