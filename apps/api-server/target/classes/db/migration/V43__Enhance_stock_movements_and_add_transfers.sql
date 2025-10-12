-- Enhance existing stock_movements table (V19) with warehouse support
-- Add warehouse_id and new movement types for transfers

-- Add warehouse_id column to stock_movements
ALTER TABLE stock_movements 
    ADD COLUMN IF NOT EXISTS warehouse_id UUID;

-- Add foreign key constraint
ALTER TABLE stock_movements 
    ADD CONSTRAINT fk_stock_movements_warehouse 
    FOREIGN KEY (warehouse_id) REFERENCES warehouse_locations(id) ON DELETE SET NULL;

-- Create index for warehouse_id
CREATE INDEX IF NOT EXISTS idx_stock_movements_warehouse_id ON stock_movements(warehouse_id);

-- Create composite index for business + warehouse
CREATE INDEX IF NOT EXISTS idx_stock_movements_business_warehouse ON stock_movements(business_id, warehouse_id);

-- Update the check constraint to include new movement types
ALTER TABLE stock_movements 
    DROP CONSTRAINT IF EXISTS check_stock_movement_type;

ALTER TABLE stock_movements 
    ADD CONSTRAINT check_stock_movement_type 
    CHECK (movement_type IN (
        'PURCHASE', 
        'RETURN_CUSTOMER', 
        'ADJUSTMENT_IN', 
        'SALE', 
        'RETURN_SUPPLIER', 
        'ADJUSTMENT_OUT', 
        'LOSS', 
        'ADJUSTMENT',
        'TRANSFER_IN',
        'TRANSFER_OUT',
        'RECOUNT',
        'REORDER_TRIGGER'
    ));

-- Create inventory_transfers table for tracking warehouse-to-warehouse transfers
CREATE TABLE IF NOT EXISTS inventory_transfers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID NOT NULL,
    inventory_item_id UUID NOT NULL,
    from_warehouse_id UUID NOT NULL,
    to_warehouse_id UUID NOT NULL,
    quantity DECIMAL(15,3) NOT NULL,
    status VARCHAR(50) NOT NULL DEFAULT 'PENDING',
    reference VARCHAR(255),
    notes TEXT,
    
    -- Transfer tracking
    initiated_by UUID NOT NULL,
    initiated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    completed_by UUID,
    completed_at TIMESTAMP,
    cancelled_by UUID,
    cancelled_at TIMESTAMP,
    cancellation_reason TEXT,
    
    -- Audit fields
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for inventory_transfers
CREATE INDEX IF NOT EXISTS idx_inventory_transfers_business_id ON inventory_transfers(business_id);
CREATE INDEX IF NOT EXISTS idx_inventory_transfers_inventory_item_id ON inventory_transfers(inventory_item_id);
CREATE INDEX IF NOT EXISTS idx_inventory_transfers_from_warehouse_id ON inventory_transfers(from_warehouse_id);
CREATE INDEX IF NOT EXISTS idx_inventory_transfers_to_warehouse_id ON inventory_transfers(to_warehouse_id);
CREATE INDEX IF NOT EXISTS idx_inventory_transfers_status ON inventory_transfers(status);
CREATE INDEX IF NOT EXISTS idx_inventory_transfers_initiated_by ON inventory_transfers(initiated_by);
CREATE INDEX IF NOT EXISTS idx_inventory_transfers_initiated_at ON inventory_transfers(initiated_at);

-- Composite indexes
CREATE INDEX IF NOT EXISTS idx_inventory_transfers_business_status ON inventory_transfers(business_id, status);
CREATE INDEX IF NOT EXISTS idx_inventory_transfers_item_status ON inventory_transfers(inventory_item_id, status);

-- Create trigger to update updated_at timestamp
CREATE TRIGGER update_inventory_transfers_updated_at 
    BEFORE UPDATE ON inventory_transfers 
    FOR EACH ROW 
    EXECUTE FUNCTION update_updated_at_column();

-- Add foreign key constraints
ALTER TABLE inventory_transfers 
    ADD CONSTRAINT fk_inventory_transfers_business 
    FOREIGN KEY (business_id) REFERENCES businesses(id) ON DELETE CASCADE;

ALTER TABLE inventory_transfers 
    ADD CONSTRAINT fk_inventory_transfers_inventory_item 
    FOREIGN KEY (inventory_item_id) REFERENCES inventory_items(id) ON DELETE CASCADE;

ALTER TABLE inventory_transfers 
    ADD CONSTRAINT fk_inventory_transfers_from_warehouse 
    FOREIGN KEY (from_warehouse_id) REFERENCES warehouse_locations(id) ON DELETE RESTRICT;

ALTER TABLE inventory_transfers 
    ADD CONSTRAINT fk_inventory_transfers_to_warehouse 
    FOREIGN KEY (to_warehouse_id) REFERENCES warehouse_locations(id) ON DELETE RESTRICT;

ALTER TABLE inventory_transfers 
    ADD CONSTRAINT fk_inventory_transfers_initiated_by 
    FOREIGN KEY (initiated_by) REFERENCES users(id) ON DELETE RESTRICT;

ALTER TABLE inventory_transfers 
    ADD CONSTRAINT fk_inventory_transfers_completed_by 
    FOREIGN KEY (completed_by) REFERENCES users(id) ON DELETE RESTRICT;

ALTER TABLE inventory_transfers 
    ADD CONSTRAINT fk_inventory_transfers_cancelled_by 
    FOREIGN KEY (cancelled_by) REFERENCES users(id) ON DELETE RESTRICT;

-- Add check constraints
ALTER TABLE inventory_transfers 
    ADD CONSTRAINT check_inventory_transfer_quantity 
    CHECK (quantity > 0);

ALTER TABLE inventory_transfers 
    ADD CONSTRAINT check_inventory_transfer_different_warehouses 
    CHECK (from_warehouse_id != to_warehouse_id);

ALTER TABLE inventory_transfers 
    ADD CONSTRAINT check_inventory_transfer_status 
    CHECK (status IN ('PENDING', 'IN_TRANSIT', 'COMPLETED', 'CANCELLED'));

-- Add comments for documentation
COMMENT ON TABLE inventory_transfers IS 'Tracks inventory transfers between warehouses';
COMMENT ON COLUMN inventory_transfers.status IS 'Transfer status: PENDING, IN_TRANSIT, COMPLETED, CANCELLED';
COMMENT ON COLUMN inventory_transfers.reference IS 'Transfer reference number or external ID';
COMMENT ON COLUMN stock_movements.warehouse_id IS 'Warehouse where the movement occurred';

