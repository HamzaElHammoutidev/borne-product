-- Create warehouse_locations table for managing warehouse/storage locations
-- Supports multi-warehouse inventory tracking

CREATE TABLE IF NOT EXISTS warehouse_locations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID NOT NULL,
    name VARCHAR(255) NOT NULL,
    code VARCHAR(50) NOT NULL,
    address TEXT,
    city VARCHAR(100),
    postal_code VARCHAR(20),
    country VARCHAR(100) DEFAULT 'Morocco',
    is_primary BOOLEAN NOT NULL DEFAULT FALSE,
    capacity INTEGER,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    manager_id UUID,
    
    -- Audit fields
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for fast lookups
CREATE INDEX IF NOT EXISTS idx_warehouse_locations_business_id ON warehouse_locations(business_id);
CREATE INDEX IF NOT EXISTS idx_warehouse_locations_code ON warehouse_locations(code);
CREATE INDEX IF NOT EXISTS idx_warehouse_locations_is_active ON warehouse_locations(is_active);
CREATE INDEX IF NOT EXISTS idx_warehouse_locations_is_primary ON warehouse_locations(is_primary);
CREATE INDEX IF NOT EXISTS idx_warehouse_locations_manager_id ON warehouse_locations(manager_id);

-- Composite indexes
CREATE INDEX IF NOT EXISTS idx_warehouse_locations_business_active ON warehouse_locations(business_id, is_active);
CREATE INDEX IF NOT EXISTS idx_warehouse_locations_business_primary ON warehouse_locations(business_id, is_primary);

-- Create trigger to update updated_at timestamp
CREATE TRIGGER update_warehouse_locations_updated_at 
    BEFORE UPDATE ON warehouse_locations 
    FOR EACH ROW 
    EXECUTE FUNCTION update_updated_at_column();

-- Add foreign key constraints
ALTER TABLE warehouse_locations 
    ADD CONSTRAINT fk_warehouse_locations_business 
    FOREIGN KEY (business_id) REFERENCES businesses(id) ON DELETE CASCADE;

ALTER TABLE warehouse_locations 
    ADD CONSTRAINT fk_warehouse_locations_manager 
    FOREIGN KEY (manager_id) REFERENCES users(id) ON DELETE SET NULL;

-- Add check constraints
ALTER TABLE warehouse_locations 
    ADD CONSTRAINT check_warehouse_name_length 
    CHECK (LENGTH(TRIM(name)) >= 2);

ALTER TABLE warehouse_locations 
    ADD CONSTRAINT check_warehouse_code_length 
    CHECK (LENGTH(TRIM(code)) >= 2);

ALTER TABLE warehouse_locations 
    ADD CONSTRAINT check_warehouse_capacity 
    CHECK (capacity IS NULL OR capacity > 0);

-- Unique constraint: code must be unique per business
CREATE UNIQUE INDEX IF NOT EXISTS idx_warehouse_locations_business_code_unique 
    ON warehouse_locations(business_id, code);

-- Ensure only one primary warehouse per business
CREATE UNIQUE INDEX IF NOT EXISTS idx_warehouse_locations_business_primary_unique 
    ON warehouse_locations(business_id, is_primary) 
    WHERE is_primary = TRUE;

-- Add comments for documentation
COMMENT ON TABLE warehouse_locations IS 'Physical warehouse/storage locations for inventory';
COMMENT ON COLUMN warehouse_locations.code IS 'Unique warehouse code per business (e.g., WH-MAIN, WH-01)';
COMMENT ON COLUMN warehouse_locations.is_primary IS 'Primary warehouse flag - only one per business';
COMMENT ON COLUMN warehouse_locations.capacity IS 'Maximum storage capacity (optional, business-defined unit)';
COMMENT ON COLUMN warehouse_locations.manager_id IS 'User responsible for this warehouse';

