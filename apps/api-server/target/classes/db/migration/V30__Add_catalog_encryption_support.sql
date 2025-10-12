-- V30: Add encryption support for catalog module
-- Adds encryption metadata columns to products table for sensitive data protection
-- Follows Business module encryption pattern

-- Add encryption columns to products table
ALTER TABLE products 
ADD COLUMN IF NOT EXISTS is_encrypted BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS encryption_version INTEGER DEFAULT 1;

-- Add encrypted storage columns for sensitive data
ALTER TABLE products
ADD COLUMN IF NOT EXISTS cost_price_encrypted TEXT,
ADD COLUMN IF NOT EXISTS supplier_ref_encrypted TEXT;

-- Add indexes for encryption metadata
CREATE INDEX IF NOT EXISTS idx_products_is_encrypted 
    ON products(is_encrypted) 
    WHERE is_encrypted = TRUE;

CREATE INDEX IF NOT EXISTS idx_products_encryption_version 
    ON products(encryption_version);

-- Add comments
COMMENT ON COLUMN products.is_encrypted IS 'Indicates if sensitive product fields are encrypted';
COMMENT ON COLUMN products.encryption_version IS 'Version of encryption algorithm used (for key rotation)';
COMMENT ON COLUMN products.cost_price_encrypted IS 'Encrypted cost price (sensitive financial data)';
COMMENT ON COLUMN products.supplier_ref_encrypted IS 'Encrypted supplier reference (business sensitive)';

