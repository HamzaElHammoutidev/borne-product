-- Create businesses table
CREATE TABLE IF NOT EXISTS businesses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_name VARCHAR(255) NOT NULL,
    address TEXT,
    tax_id VARCHAR(100),
    phone VARCHAR(20),
    email VARCHAR(255),
    website VARCHAR(255),
    logo VARCHAR(500),
    ice VARCHAR(50),
    rc VARCHAR(50),
    cnss VARCHAR(50),
    if_field VARCHAR(50),
    patent VARCHAR(50),
    owner_id UUID NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Create index on owner_id for faster lookups
CREATE INDEX IF NOT EXISTS idx_businesses_owner_id ON businesses(owner_id);

-- Create index on business_name for faster lookups
CREATE INDEX IF NOT EXISTS idx_businesses_business_name ON businesses(business_name);

-- Create trigger to update updated_at timestamp
CREATE TRIGGER update_businesses_updated_at 
    BEFORE UPDATE ON businesses 
    FOR EACH ROW 
    EXECUTE FUNCTION update_updated_at_column();

-- Add foreign key constraint to users table
ALTER TABLE businesses 
    ADD CONSTRAINT fk_businesses_owner_id 
    FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE CASCADE;
