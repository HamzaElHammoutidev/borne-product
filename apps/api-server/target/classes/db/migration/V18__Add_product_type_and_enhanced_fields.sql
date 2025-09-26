-- Add new fields to products table for enhanced product management
-- This migration adds the missing fields required by the product specification

-- Add product type field (PRODUCT or SERVICE)
ALTER TABLE products ADD COLUMN IF NOT EXISTS type VARCHAR(20) DEFAULT 'PRODUCT' NOT NULL;

-- Add VAT rate field
ALTER TABLE products ADD COLUMN IF NOT EXISTS vat_rate INTEGER DEFAULT 20 NOT NULL;

-- Add cost price field (optional)
ALTER TABLE products ADD COLUMN IF NOT EXISTS cost_price DECIMAL(10,2) DEFAULT 0.00;

-- Add stock alert threshold field
ALTER TABLE products ADD COLUMN IF NOT EXISTS stock_alert_threshold INTEGER DEFAULT 10;

-- Add constraints for new fields
ALTER TABLE products ADD CONSTRAINT IF NOT EXISTS check_vat_rate 
    CHECK (vat_rate >= 0 AND vat_rate <= 100);

ALTER TABLE products ADD CONSTRAINT IF NOT EXISTS check_cost_price 
    CHECK (cost_price >= 0.00);

ALTER TABLE products ADD CONSTRAINT IF NOT EXISTS check_stock_alert_threshold 
    CHECK (stock_alert_threshold >= 0);

ALTER TABLE products ADD CONSTRAINT IF NOT EXISTS check_product_type 
    CHECK (type IN ('PRODUCT', 'SERVICE'));

-- Create index for product type for faster filtering
CREATE INDEX IF NOT EXISTS idx_products_type ON products(type);

-- Create index for VAT rate for faster filtering
CREATE INDEX IF NOT EXISTS idx_products_vat_rate ON products(vat_rate);

-- Update existing products to have proper type (all existing are products)
UPDATE products SET type = 'PRODUCT' WHERE type IS NULL OR type = '';

-- Add comment to document the new fields
COMMENT ON COLUMN products.type IS 'Product type: PRODUCT (physical/digital with stock) or SERVICE (intangible without stock)';
COMMENT ON COLUMN products.vat_rate IS 'VAT rate percentage (0-100)';
COMMENT ON COLUMN products.cost_price IS 'Purchase/cost price for profit margin calculation';
COMMENT ON COLUMN products.stock_alert_threshold IS 'Minimum stock level before alert is triggered';
