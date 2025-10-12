-- V22: Enhance numbering system for enterprise requirements
-- This migration upgrades the numbering system to support year-based numbering,
-- audit trails, document tracking, and advanced business rules

-- First, add new columns to existing numbering_sequences table
ALTER TABLE numbering_sequences 
ADD COLUMN IF NOT EXISTS sequence_year INTEGER NOT NULL DEFAULT EXTRACT(YEAR FROM CURRENT_DATE),
ADD COLUMN IF NOT EXISTS seq_length INTEGER NOT NULL DEFAULT 5,
ADD COLUMN IF NOT EXISTS assignment_mode VARCHAR(20) NOT NULL DEFAULT 'ON_ISSUE' CHECK (assignment_mode IN ('ON_ISSUE', 'ON_RESERVE')),
ADD COLUMN IF NOT EXISTS annual_reset BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN IF NOT EXISTS updated_by UUID,
ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT true;

-- Update the sequence_type constraint to include credit_note
ALTER TABLE numbering_sequences 
DROP CONSTRAINT IF EXISTS numbering_sequences_sequence_type_check;

ALTER TABLE numbering_sequences 
ADD CONSTRAINT numbering_sequences_sequence_type_check 
CHECK (sequence_type IN ('quote', 'invoice', 'credit_note'));

-- Update the unique constraint to include year and prefix for year-based numbering
ALTER TABLE numbering_sequences 
DROP CONSTRAINT IF EXISTS uk_numbering_sequences_business_type;

ALTER TABLE numbering_sequences 
ADD CONSTRAINT uk_numbering_sequences_business_type_year_prefix 
UNIQUE (business_id, sequence_type, sequence_year, prefix);

-- Add foreign key for updated_by
ALTER TABLE numbering_sequences 
ADD CONSTRAINT fk_numbering_sequences_updated_by 
FOREIGN KEY (updated_by) REFERENCES users(id) ON DELETE SET NULL;

-- Create document_numbers table for tracking issued numbers
CREATE TABLE IF NOT EXISTS document_numbers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID NOT NULL,
    doc_type VARCHAR(20) NOT NULL CHECK (doc_type IN ('quote', 'invoice', 'credit_note')),
    doc_year INTEGER NOT NULL,
    prefix VARCHAR(10) NOT NULL,
    seq INTEGER NOT NULL,
    number VARCHAR(50) NOT NULL,
    document_id UUID, -- References the actual document (quote, invoice, etc.)
    document_table VARCHAR(50), -- Table name for the document (quotes, invoices, etc.)
    status VARCHAR(20) NOT NULL DEFAULT 'ISSUED' CHECK (status IN ('ISSUED', 'RESERVED', 'CANCELLED')),
    issued_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    issued_by UUID,
    cancelled_at TIMESTAMP,
    cancelled_by UUID,
    cancellation_reason TEXT,
    meta JSONB, -- Additional metadata like notes, reasons, etc.
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for document_numbers table
CREATE INDEX IF NOT EXISTS idx_document_numbers_business_id ON document_numbers(business_id);
CREATE INDEX IF NOT EXISTS idx_document_numbers_doc_type ON document_numbers(doc_type);
CREATE INDEX IF NOT EXISTS idx_document_numbers_year ON document_numbers(year);
CREATE INDEX IF NOT EXISTS idx_document_numbers_number ON document_numbers(number);
CREATE INDEX IF NOT EXISTS idx_document_numbers_document_id ON document_numbers(document_id);
CREATE INDEX IF NOT EXISTS idx_document_numbers_status ON document_numbers(status);
CREATE INDEX IF NOT EXISTS idx_document_numbers_issued_at ON document_numbers(issued_at);

-- Create composite indexes for common queries
CREATE INDEX IF NOT EXISTS idx_document_numbers_business_type_year ON document_numbers(business_id, doc_type, year);
CREATE INDEX IF NOT EXISTS idx_document_numbers_business_type_prefix ON document_numbers(business_id, doc_type, prefix);

-- Add foreign key constraints for document_numbers
ALTER TABLE document_numbers 
ADD CONSTRAINT fk_document_numbers_business_id 
FOREIGN KEY (business_id) REFERENCES businesses(id) ON DELETE CASCADE;

ALTER TABLE document_numbers 
ADD CONSTRAINT fk_document_numbers_issued_by 
FOREIGN KEY (issued_by) REFERENCES users(id) ON DELETE SET NULL;

ALTER TABLE document_numbers 
ADD CONSTRAINT fk_document_numbers_cancelled_by 
FOREIGN KEY (cancelled_by) REFERENCES users(id) ON DELETE SET NULL;

-- Create trigger to update updated_at timestamp for document_numbers
CREATE TRIGGER update_document_numbers_updated_at 
    BEFORE UPDATE ON document_numbers 
    FOR EACH ROW 
    EXECUTE FUNCTION update_updated_at_column();

-- Create numbering_audit table for complete audit trail
CREATE TABLE IF NOT EXISTS numbering_audit (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID NOT NULL,
    doc_type VARCHAR(20) NOT NULL CHECK (doc_type IN ('quote', 'invoice', 'credit_note')),
    action VARCHAR(20) NOT NULL CHECK (action IN ('CREATE', 'UPDATE', 'ISSUE', 'CANCEL', 'RESERVE', 'RESET', 'DELETE')),
    sequence_id UUID, -- Reference to numbering_sequences.id
    document_number_id UUID, -- Reference to document_numbers.id
    payload_before JSONB, -- State before the action
    payload_after JSONB, -- State after the action
    actor_id UUID NOT NULL, -- User who performed the action
    actor_role VARCHAR(20), -- Role of the actor (SUPER_ADMIN, ADMIN, USER)
    ip_address INET,
    user_agent TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for numbering_audit table
CREATE INDEX IF NOT EXISTS idx_numbering_audit_business_id ON numbering_audit(business_id);
CREATE INDEX IF NOT EXISTS idx_numbering_audit_doc_type ON numbering_audit(doc_type);
CREATE INDEX IF NOT EXISTS idx_numbering_audit_action ON numbering_audit(action);
CREATE INDEX IF NOT EXISTS idx_numbering_audit_actor_id ON numbering_audit(actor_id);
CREATE INDEX IF NOT EXISTS idx_numbering_audit_created_at ON numbering_audit(created_at);
CREATE INDEX IF NOT EXISTS idx_numbering_audit_sequence_id ON numbering_audit(sequence_id);
CREATE INDEX IF NOT EXISTS idx_numbering_audit_document_number_id ON numbering_audit(document_number_id);

-- Create composite indexes for common audit queries
CREATE INDEX IF NOT EXISTS idx_numbering_audit_business_type_action ON numbering_audit(business_id, doc_type, action);
CREATE INDEX IF NOT EXISTS idx_numbering_audit_business_created_at ON numbering_audit(business_id, created_at);

-- Add foreign key constraints for numbering_audit
ALTER TABLE numbering_audit 
ADD CONSTRAINT fk_numbering_audit_business_id 
FOREIGN KEY (business_id) REFERENCES businesses(id) ON DELETE CASCADE;

ALTER TABLE numbering_audit 
ADD CONSTRAINT fk_numbering_audit_actor_id 
FOREIGN KEY (actor_id) REFERENCES users(id) ON DELETE CASCADE;

ALTER TABLE numbering_audit 
ADD CONSTRAINT fk_numbering_audit_sequence_id 
FOREIGN KEY (sequence_id) REFERENCES numbering_sequences(id) ON DELETE SET NULL;

ALTER TABLE numbering_audit 
ADD CONSTRAINT fk_numbering_audit_document_number_id 
FOREIGN KEY (document_number_id) REFERENCES document_numbers(id) ON DELETE SET NULL;

-- Create unique constraint to ensure no duplicate numbers per business
ALTER TABLE document_numbers 
ADD CONSTRAINT uk_document_numbers_business_number 
UNIQUE (business_id, number);

-- Create unique constraint to ensure no duplicate sequences per business/type/year/prefix
-- This is already handled by the updated constraint above

-- Add comments for documentation
COMMENT ON TABLE numbering_sequences IS 'Enhanced numbering sequences with year-based numbering and enterprise features';
COMMENT ON TABLE document_numbers IS 'Tracks all issued document numbers with full audit trail';
COMMENT ON TABLE numbering_audit IS 'Complete audit trail for all numbering system activities';

COMMENT ON COLUMN numbering_sequences.sequence_year IS 'Year for year-based numbering (e.g., 2025)';
COMMENT ON COLUMN numbering_sequences.seq_length IS 'Length of sequence number (e.g., 5 for 00001)';
COMMENT ON COLUMN numbering_sequences.assignment_mode IS 'When to assign numbers: ON_ISSUE or ON_RESERVE';
COMMENT ON COLUMN numbering_sequences.annual_reset IS 'Whether to reset sequence annually';
COMMENT ON COLUMN numbering_sequences.updated_by IS 'User who last updated this sequence';

COMMENT ON COLUMN document_numbers.seq IS 'Sequential number within the year/prefix combination';
COMMENT ON COLUMN document_numbers.number IS 'Full formatted number (e.g., 2025-FAC-00001)';
COMMENT ON COLUMN document_numbers.document_id IS 'Reference to the actual document';
COMMENT ON COLUMN document_numbers.document_table IS 'Table name of the referenced document';
COMMENT ON COLUMN document_numbers.status IS 'Current status of the number';
COMMENT ON COLUMN document_numbers.meta IS 'Additional metadata in JSON format';

COMMENT ON COLUMN numbering_audit.action IS 'Type of action performed on the numbering system';
COMMENT ON COLUMN numbering_audit.payload_before IS 'State before the action (JSON)';
COMMENT ON COLUMN numbering_audit.payload_after IS 'State after the action (JSON)';
COMMENT ON COLUMN numbering_audit.actor_role IS 'Role of the user who performed the action';
