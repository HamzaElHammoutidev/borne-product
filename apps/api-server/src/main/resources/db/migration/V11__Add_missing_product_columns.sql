-- Add missing columns to products table to match entity expectations
ALTER TABLE products 
ADD COLUMN IF NOT EXISTS code VARCHAR(100),
ADD COLUMN IF NOT EXISTS stock_quantity INTEGER DEFAULT 0;

-- Create index for the new code column
CREATE INDEX IF NOT EXISTS idx_products_code ON products(code);

-- Remove the old sku column if it exists and update to use code instead
-- This is safe because we don't have any real data yet
DO $$ 
BEGIN
    IF EXISTS(SELECT 1 FROM information_schema.columns 
              WHERE table_name='products' AND column_name='sku') THEN
        -- Copy any existing sku values to code column
        UPDATE products SET code = sku WHERE sku IS NOT NULL AND code IS NULL;
        -- Drop the sku column
        ALTER TABLE products DROP COLUMN sku;
    END IF;
END $$;

-- Also remove the vat_rate column if it exists since it's not in the entity
DO $$ 
BEGIN
    IF EXISTS(SELECT 1 FROM information_schema.columns 
              WHERE table_name='products' AND column_name='vat_rate') THEN
        ALTER TABLE products DROP COLUMN vat_rate;
    END IF;
END $$;

