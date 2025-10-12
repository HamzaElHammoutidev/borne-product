-- Add supplier field to products table
-- This allows tracking the main supplier for each product

-- Add supplier column
ALTER TABLE products ADD COLUMN IF NOT EXISTS supplier VARCHAR(255);

-- Add index for supplier for faster filtering and searching
CREATE INDEX IF NOT EXISTS idx_products_supplier ON products(supplier);

-- Add comment to document the new field
COMMENT ON COLUMN products.supplier IS 'Main supplier name for this product';

