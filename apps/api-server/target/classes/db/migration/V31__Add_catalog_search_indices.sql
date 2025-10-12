-- V31: Add search and performance indices for catalog module
-- Provides full-text search, SKU lookups, and advanced filtering
-- Note: Encryption support skipped per business requirements

-- ============================================================================
-- FULL-TEXT SEARCH INDICES
-- ============================================================================

-- Full-text search index on product name (PostgreSQL)
CREATE INDEX IF NOT EXISTS idx_products_name_fts 
    ON products USING GIN(to_tsvector('english', name));

-- Full-text search index on product description
CREATE INDEX IF NOT EXISTS idx_products_description_fts 
    ON products USING GIN(to_tsvector('english', COALESCE(description, '')));

-- Trigram index for fuzzy name matching (requires pg_trgm extension)
CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE INDEX IF NOT EXISTS idx_products_name_trgm 
    ON products USING GIN(name gin_trgm_ops);

-- ============================================================================
-- SKU AND BARCODE INDICES
-- ============================================================================

-- Unique constraint: SKU must be unique per business (when active)
CREATE UNIQUE INDEX IF NOT EXISTS idx_products_sku_unique 
    ON products(business_id, sku) 
    WHERE sku IS NOT NULL AND is_active = TRUE;

-- Barcode index for fast lookups
CREATE INDEX IF NOT EXISTS idx_products_barcode 
    ON products(barcode) 
    WHERE barcode IS NOT NULL;

-- Barcode unique per business (optional - depends on business rules)
-- CREATE UNIQUE INDEX IF NOT EXISTS idx_products_barcode_unique 
--     ON products(business_id, barcode) 
--     WHERE barcode IS NOT NULL AND is_active = TRUE;

-- ============================================================================
-- FILTERING INDICES
-- ============================================================================

-- Price range filtering (composite index)
CREATE INDEX IF NOT EXISTS idx_products_business_price 
    ON products(business_id, unit_price) 
    WHERE is_active = TRUE;

-- Category filtering with price
CREATE INDEX IF NOT EXISTS idx_products_category_price 
    ON products(category_id, unit_price) 
    WHERE is_active = TRUE;

-- Stock level filtering (composite index)
CREATE INDEX IF NOT EXISTS idx_products_business_stock 
    ON products(business_id, stock_quantity) 
    WHERE track_inventory = TRUE AND is_active = TRUE;

-- Low stock products (frequently queried)
CREATE INDEX IF NOT EXISTS idx_products_low_stock 
    ON products(business_id, stock_quantity, stock_alert_threshold) 
    WHERE track_inventory = TRUE AND is_active = TRUE 
    AND stock_quantity <= stock_alert_threshold;

-- Product type filtering
CREATE INDEX IF NOT EXISTS idx_products_business_type 
    ON products(business_id, type) 
    WHERE is_active = TRUE;

-- Brand filtering
CREATE INDEX IF NOT EXISTS idx_products_brand 
    ON products(brand) 
    WHERE brand IS NOT NULL AND is_active = TRUE;

-- ============================================================================
-- CATEGORY HIERARCHY INDICES
-- ============================================================================

-- Category path for hierarchical queries (composite index)
CREATE INDEX IF NOT EXISTS idx_categories_business_parent 
    ON product_categories(business_id, parent_id);

-- Root categories index (frequently queried)
CREATE INDEX IF NOT EXISTS idx_categories_root 
    ON product_categories(business_id, sort_order) 
    WHERE parent_id IS NULL AND is_active = TRUE;

-- Active categories by business
CREATE INDEX IF NOT EXISTS idx_categories_business_active 
    ON product_categories(business_id, is_active, sort_order);

-- ============================================================================
-- PERFORMANCE OPTIMIZATION INDICES
-- ============================================================================

-- Recently updated products (for cache invalidation)
CREATE INDEX IF NOT EXISTS idx_products_updated_at 
    ON products(business_id, updated_at DESC) 
    WHERE is_active = TRUE;

-- Product count by category (for statistics)
CREATE INDEX IF NOT EXISTS idx_products_category_count 
    ON products(category_id) 
    WHERE is_active = TRUE;

-- ============================================================================
-- STATISTICS AND ANALYTICS
-- ============================================================================

-- Covering index for product list with common fields
CREATE INDEX IF NOT EXISTS idx_products_list_covering 
    ON products(business_id, is_active, name, unit_price, stock_quantity, type)
    WHERE is_active = TRUE;

-- Add comments
COMMENT ON INDEX idx_products_name_fts IS 'Full-text search index for product names';
COMMENT ON INDEX idx_products_sku_unique IS 'Ensures SKU uniqueness per business tenant';
COMMENT ON INDEX idx_products_low_stock IS 'Optimized index for low stock alerts';
COMMENT ON INDEX idx_categories_root IS 'Optimized index for root category queries';

