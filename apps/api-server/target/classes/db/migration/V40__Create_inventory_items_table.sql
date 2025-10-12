-- Create inventory_items table for tracking inventory items
-- This table stores core inventory item information

CREATE TABLE IF NOT EXISTS inventory_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID NOT NULL,
    name VARCHAR(255) NOT NULL,
    sku VARCHAR(100),
    description TEXT,
    category VARCHAR(100),
    unit_of_measure VARCHAR(50) NOT NULL DEFAULT 'UNIT',
    reorder_point INTEGER DEFAULT 0,
    reorder_quantity INTEGER DEFAULT 0,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    
    -- Audit fields
    created_by UUID NOT NULL,
    updated_by UUID,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for fast lookups
CREATE INDEX IF NOT EXISTS idx_inventory_items_business_id ON inventory_items(business_id);
CREATE INDEX IF NOT EXISTS idx_inventory_items_sku ON inventory_items(sku);
CREATE INDEX IF NOT EXISTS idx_inventory_items_category ON inventory_items(category);
CREATE INDEX IF NOT EXISTS idx_inventory_items_name ON inventory_items(name);
CREATE INDEX IF NOT EXISTS idx_inventory_items_is_active ON inventory_items(is_active);

-- Composite indexes for common queries
CREATE INDEX IF NOT EXISTS idx_inventory_items_business_active ON inventory_items(business_id, is_active);
CREATE INDEX IF NOT EXISTS idx_inventory_items_business_category ON inventory_items(business_id, category);

-- Create trigger to update updated_at timestamp
CREATE TRIGGER update_inventory_items_updated_at 
    BEFORE UPDATE ON inventory_items 
    FOR EACH ROW 
    EXECUTE FUNCTION update_updated_at_column();

-- Add foreign key constraints
ALTER TABLE inventory_items 
    ADD CONSTRAINT fk_inventory_items_business 
    FOREIGN KEY (business_id) REFERENCES businesses(id) ON DELETE CASCADE;

ALTER TABLE inventory_items 
    ADD CONSTRAINT fk_inventory_items_created_by 
    FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE RESTRICT;

ALTER TABLE inventory_items 
    ADD CONSTRAINT fk_inventory_items_updated_by 
    FOREIGN KEY (updated_by) REFERENCES users(id) ON DELETE RESTRICT;

-- Add check constraints
ALTER TABLE inventory_items 
    ADD CONSTRAINT check_inventory_item_name_length 
    CHECK (LENGTH(TRIM(name)) >= 2);

ALTER TABLE inventory_items 
    ADD CONSTRAINT check_inventory_item_reorder_point 
    CHECK (reorder_point >= 0);

ALTER TABLE inventory_items 
    ADD CONSTRAINT check_inventory_item_reorder_quantity 
    CHECK (reorder_quantity >= 0);

-- Add unique constraint for SKU per business
CREATE UNIQUE INDEX IF NOT EXISTS idx_inventory_items_business_sku_unique 
    ON inventory_items(business_id, sku) 
    WHERE sku IS NOT NULL AND sku != '';

-- Add comments for documentation
COMMENT ON TABLE inventory_items IS 'Core inventory items tracked across warehouses';
COMMENT ON COLUMN inventory_items.sku IS 'Stock Keeping Unit - unique identifier per business';
COMMENT ON COLUMN inventory_items.unit_of_measure IS 'Unit of measure (UNIT, BOX, KG, LITER, etc.)';
COMMENT ON COLUMN inventory_items.reorder_point IS 'Minimum quantity before reorder alert';
COMMENT ON COLUMN inventory_items.reorder_quantity IS 'Quantity to order when reorder point reached';

