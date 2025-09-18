-- Create business_settings table
CREATE TABLE IF NOT EXISTS business_settings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID NOT NULL,
    default_vat_rate INTEGER DEFAULT 20,
    default_currency VARCHAR(10) DEFAULT 'MAD',
    quote_validity_days INTEGER DEFAULT 30,
    invoice_payment_terms INTEGER DEFAULT 30,
    email_signature TEXT,
    footer_text TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Create index on business_id for faster lookups
CREATE INDEX IF NOT EXISTS idx_business_settings_business_id ON business_settings(business_id);

-- Create trigger to update updated_at timestamp
CREATE TRIGGER update_business_settings_updated_at 
    BEFORE UPDATE ON business_settings 
    FOR EACH ROW 
    EXECUTE FUNCTION update_updated_at_column();

-- Add foreign key constraint to businesses table
ALTER TABLE business_settings 
    ADD CONSTRAINT fk_business_settings_business_id 
    FOREIGN KEY (business_id) REFERENCES businesses(id) ON DELETE CASCADE;
