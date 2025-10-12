-- Create clients table with enterprise features
CREATE TABLE IF NOT EXISTS clients (
    -- Identity
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID NOT NULL,
    
    -- Basic Information
    name VARCHAR(255) NOT NULL,
    ice VARCHAR(50),
    rc VARCHAR(50),
    address TEXT,
    email VARCHAR(255),
    phone VARCHAR(50),
    
    -- Extended Information
    city VARCHAR(100),
    postal_code VARCHAR(20),
    country VARCHAR(100) DEFAULT 'Morocco',
    contact_person VARCHAR(255),
    website VARCHAR(255),
    
    -- Categorization & Segmentation
    client_type VARCHAR(50) DEFAULT 'INDIVIDUAL',
    industry VARCHAR(100),
    tags VARCHAR ARRAY,
    notes TEXT,
    
    -- Payment Terms
    payment_terms INTEGER DEFAULT 30,
    credit_limit DECIMAL(15,2),
    tax_exempt BOOLEAN DEFAULT FALSE,
    
    -- Financial Tracking
    last_invoice_date TIMESTAMP,
    total_invoiced DECIMAL(15,2) DEFAULT 0,
    total_paid DECIMAL(15,2) DEFAULT 0,
    outstanding_balance DECIMAL(15,2) DEFAULT 0,
    
    -- Encryption metadata
    is_encrypted BOOLEAN DEFAULT FALSE,
    encryption_version INTEGER DEFAULT 1,
    
    -- Status & Audit
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by UUID,
    updated_by UUID
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_clients_business_id ON clients(business_id);
CREATE INDEX IF NOT EXISTS idx_clients_email ON clients(email);
CREATE INDEX IF NOT EXISTS idx_clients_ice ON clients(ice);
CREATE INDEX IF NOT EXISTS idx_clients_name ON clients(name);
CREATE INDEX IF NOT EXISTS idx_clients_is_active ON clients(is_active);
CREATE INDEX IF NOT EXISTS idx_clients_client_type ON clients(client_type);

-- Add foreign key constraint to businesses table
ALTER TABLE clients 
    ADD CONSTRAINT fk_clients_business_id 
    FOREIGN KEY (business_id) REFERENCES businesses(id) ON DELETE CASCADE;

