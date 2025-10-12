-- Create stock_movements table for inventory tracking
-- This table tracks all stock changes: purchases, sales, adjustments, returns, etc.

CREATE TABLE IF NOT EXISTS stock_movements (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID NOT NULL,
    product_id UUID NOT NULL,
    movement_type VARCHAR(50) NOT NULL,
    quantity DECIMAL(10,3) NOT NULL,
    previous_quantity DECIMAL(10,3),
    new_quantity DECIMAL(10,3),
    unit_cost DECIMAL(10,2),
    reference VARCHAR(255),
    notes VARCHAR(500),
    movement_date TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    user_id UUID NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for faster lookups
CREATE INDEX IF NOT EXISTS idx_stock_movements_business_id ON stock_movements(business_id);
CREATE INDEX IF NOT EXISTS idx_stock_movements_product_id ON stock_movements(product_id);
CREATE INDEX IF NOT EXISTS idx_stock_movements_movement_type ON stock_movements(movement_type);
CREATE INDEX IF NOT EXISTS idx_stock_movements_movement_date ON stock_movements(movement_date);
CREATE INDEX IF NOT EXISTS idx_stock_movements_user_id ON stock_movements(user_id);
CREATE INDEX IF NOT EXISTS idx_stock_movements_reference ON stock_movements(reference);

-- Create composite indexes for common queries
CREATE INDEX IF NOT EXISTS idx_stock_movements_business_product ON stock_movements(business_id, product_id);
CREATE INDEX IF NOT EXISTS idx_stock_movements_product_date ON stock_movements(product_id, movement_date);

-- Create trigger to update updated_at timestamp
CREATE TRIGGER update_stock_movements_updated_at 
    BEFORE UPDATE ON stock_movements 
    FOR EACH ROW 
    EXECUTE FUNCTION update_updated_at_column();

-- Add foreign key constraints
ALTER TABLE stock_movements 
    ADD CONSTRAINT fk_stock_movements_business 
    FOREIGN KEY (business_id) REFERENCES businesses(id) ON DELETE CASCADE;

ALTER TABLE stock_movements 
    ADD CONSTRAINT fk_stock_movements_product 
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE;

ALTER TABLE stock_movements 
    ADD CONSTRAINT fk_stock_movements_user 
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE RESTRICT;

-- Add check constraints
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
        'ADJUSTMENT'
    ));

ALTER TABLE stock_movements 
    ADD CONSTRAINT check_stock_movement_quantity 
    CHECK (quantity != 0);

-- Add comments to document the table structure
COMMENT ON TABLE stock_movements IS 'Tracks all stock movements for inventory management';
COMMENT ON COLUMN stock_movements.movement_type IS 'Type of stock movement: PURCHASE, SALE, ADJUSTMENT, etc.';
COMMENT ON COLUMN stock_movements.quantity IS 'Quantity changed (positive for incoming, negative for outgoing)';
COMMENT ON COLUMN stock_movements.previous_quantity IS 'Stock quantity before this movement';
COMMENT ON COLUMN stock_movements.new_quantity IS 'Stock quantity after this movement';
COMMENT ON COLUMN stock_movements.reference IS 'Reference document (invoice number, purchase order, etc.)';
COMMENT ON COLUMN stock_movements.notes IS 'Additional notes about the movement';
