-- ============================================================================
-- Flyway Migration: Add Client Contacts Table
-- Version: V1
-- Description: Creates client_contacts table for managing multiple contacts per client
-- Author: BizSecure Engineering Team
-- Date: October 10, 2025
-- ============================================================================

-- Create client_contacts table
CREATE TABLE IF NOT EXISTS client_contacts (
    -- Primary key
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    
    -- Foreign key to clients table
    client_id UUID NOT NULL,
    
    -- Contact information
    full_name VARCHAR(255) NOT NULL,
    email VARCHAR(255),
    phone VARCHAR(20),
    position VARCHAR(100),
    
    -- Primary contact flag
    is_primary BOOLEAN NOT NULL DEFAULT FALSE,
    
    -- Soft delete support
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    
    -- Additional notes
    notes VARCHAR(500),
    
    -- Audit fields
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by UUID,
    updated_by UUID,
    
    -- Constraints
    CONSTRAINT chk_contact_has_method CHECK (
        email IS NOT NULL AND email != '' OR 
        phone IS NOT NULL AND phone != ''
    ),
    CONSTRAINT chk_email_format CHECK (
        email IS NULL OR 
        email ~* '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}$'
    ),
    CONSTRAINT fk_contacts_client FOREIGN KEY (client_id) 
        REFERENCES clients(id) ON DELETE CASCADE
);

-- Create indexes for performance
CREATE INDEX idx_contacts_client_id ON client_contacts(client_id);
CREATE INDEX idx_contacts_is_primary ON client_contacts(is_primary) WHERE is_primary = TRUE;
CREATE INDEX idx_contacts_is_active ON client_contacts(is_active) WHERE is_active = TRUE;
CREATE INDEX idx_contacts_created_at ON client_contacts(created_at DESC);

-- Optional: Partial unique index to ensure only one primary contact per client
-- This is commented out as service layer also enforces this rule
-- Uncomment if you want DB-level enforcement
-- CREATE UNIQUE INDEX idx_contacts_one_primary_per_client 
--     ON client_contacts(client_id) 
--     WHERE is_primary = TRUE AND is_active = TRUE;

-- Create trigger to automatically update updated_at timestamp
CREATE OR REPLACE FUNCTION update_contacts_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_contacts_updated_at
    BEFORE UPDATE ON client_contacts
    FOR EACH ROW
    EXECUTE FUNCTION update_contacts_updated_at();

-- Add comments for documentation
COMMENT ON TABLE client_contacts IS 'Contact persons associated with clients. Each client can have multiple contacts.';
COMMENT ON COLUMN client_contacts.client_id IS 'Foreign key to clients table';
COMMENT ON COLUMN client_contacts.full_name IS 'Full name of the contact person';
COMMENT ON COLUMN client_contacts.email IS 'Email address (at least one of email or phone required)';
COMMENT ON COLUMN client_contacts.phone IS 'Phone number (at least one of email or phone required)';
COMMENT ON COLUMN client_contacts.position IS 'Position/title/role (e.g., CEO, Accountant, Purchasing Manager)';
COMMENT ON COLUMN client_contacts.is_primary IS 'Flag indicating if this is the primary contact for the client';
COMMENT ON COLUMN client_contacts.is_active IS 'Soft delete flag. FALSE means contact is deleted.';
COMMENT ON COLUMN client_contacts.notes IS 'Additional notes about this contact';

-- ============================================================================
-- End of migration
-- ============================================================================

