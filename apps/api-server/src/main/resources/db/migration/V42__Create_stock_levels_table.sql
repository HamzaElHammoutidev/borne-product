-- Create stock_levels table for tracking inventory quantities per warehouse
-- Represents the current stock level of each item at each warehouse location

CREATE TABLE IF NOT EXISTS stock_levels (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID NOT NULL,
    inventory_item_id UUID NOT NULL,
    warehouse_id UUID NOT NULL,
    quantity_on_hand DECIMAL(15,3) NOT NULL DEFAULT 0,
    quantity_reserved DECIMAL(15,3) NOT NULL DEFAULT 0,
    last_counted_at TIMESTAMP,
    last_movement_at TIMESTAMP,
    
    -- Audit fields
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for fast lookups
CREATE INDEX IF NOT EXISTS idx_stock_levels_business_id ON stock_levels(business_id);
CREATE INDEX IF NOT EXISTS idx_stock_levels_inventory_item_id ON stock_levels(inventory_item_id);
CREATE INDEX IF NOT EXISTS idx_stock_levels_warehouse_id ON stock_levels(warehouse_id);

-- Composite indexes for common queries
CREATE INDEX IF NOT EXISTS idx_stock_levels_item_warehouse ON stock_levels(inventory_item_id, warehouse_id);
CREATE INDEX IF NOT EXISTS idx_stock_levels_warehouse_item ON stock_levels(warehouse_id, inventory_item_id);
CREATE INDEX IF NOT EXISTS idx_stock_levels_business_item ON stock_levels(business_id, inventory_item_id);
CREATE INDEX IF NOT EXISTS idx_stock_levels_business_warehouse ON stock_levels(business_id, warehouse_id);

-- Create trigger to update updated_at timestamp
CREATE TRIGGER update_stock_levels_updated_at 
    BEFORE UPDATE ON stock_levels 
    FOR EACH ROW 
    EXECUTE FUNCTION update_updated_at_column();

-- Add foreign key constraints
ALTER TABLE stock_levels 
    ADD CONSTRAINT fk_stock_levels_business 
    FOREIGN KEY (business_id) REFERENCES businesses(id) ON DELETE CASCADE;

ALTER TABLE stock_levels 
    ADD CONSTRAINT fk_stock_levels_inventory_item 
    FOREIGN KEY (inventory_item_id) REFERENCES inventory_items(id) ON DELETE CASCADE;

ALTER TABLE stock_levels 
    ADD CONSTRAINT fk_stock_levels_warehouse 
    FOREIGN KEY (warehouse_id) REFERENCES warehouse_locations(id) ON DELETE CASCADE;

-- Add check constraints
ALTER TABLE stock_levels 
    ADD CONSTRAINT check_stock_levels_quantity_on_hand 
    CHECK (quantity_on_hand >= 0);

ALTER TABLE stock_levels 
    ADD CONSTRAINT check_stock_levels_quantity_reserved 
    CHECK (quantity_reserved >= 0);

ALTER TABLE stock_levels 
    ADD CONSTRAINT check_stock_levels_reserved_not_exceeds_on_hand 
    CHECK (quantity_reserved <= quantity_on_hand);

-- Unique constraint: one stock level record per item per warehouse
CREATE UNIQUE INDEX IF NOT EXISTS idx_stock_levels_item_warehouse_unique 
    ON stock_levels(inventory_item_id, warehouse_id);

-- Add comments for documentation
COMMENT ON TABLE stock_levels IS 'Current stock levels for each inventory item at each warehouse';
COMMENT ON COLUMN stock_levels.quantity_on_hand IS 'Total physical quantity available at this warehouse';
COMMENT ON COLUMN stock_levels.quantity_reserved IS 'Quantity reserved for orders/transfers';
COMMENT ON COLUMN stock_levels.last_counted_at IS 'Last physical inventory count timestamp';
COMMENT ON COLUMN stock_levels.last_movement_at IS 'Last stock movement timestamp';

-- Add computed column for available quantity (virtual column in queries)
-- quantity_available = quantity_on_hand - quantity_reserved

