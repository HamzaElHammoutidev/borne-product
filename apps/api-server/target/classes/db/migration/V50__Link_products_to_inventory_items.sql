-- ============================================================================
-- Migration V50: Link Products to Inventory Items
-- ============================================================================
-- Purpose: Establishes relationship between products (sales catalog) and 
--          inventory_items (warehouse management) for unified stock tracking
-- ============================================================================

-- Step 1: Add product_id column to inventory_items
ALTER TABLE inventory_items 
ADD COLUMN IF NOT EXISTS product_id UUID;

-- Step 2: Create index for performance
CREATE INDEX IF NOT EXISTS idx_inventory_items_product_id 
ON inventory_items(product_id);

-- Step 3: Add foreign key constraint
ALTER TABLE inventory_items 
ADD CONSTRAINT fk_inventory_items_product 
FOREIGN KEY (product_id) REFERENCES products(id) 
ON DELETE SET NULL;

-- Step 4: Add unique constraint (one inventory item per product)
-- This ensures each product can only have one inventory item
CREATE UNIQUE INDEX IF NOT EXISTS idx_inventory_items_product_unique 
ON inventory_items(product_id) 
WHERE product_id IS NOT NULL;

-- Step 5: Add comment for documentation
COMMENT ON COLUMN inventory_items.product_id IS 
'Links inventory item to product catalog. Enables 2-way sync between sales and warehouse systems. NULL for standalone inventory items.';

-- ============================================================================
-- Data Migration: Match existing inventory items to products by SKU
-- ============================================================================

-- Attempt to match existing inventory items to products using SKU
UPDATE inventory_items ii
SET product_id = p.id
FROM products p
WHERE ii.sku IS NOT NULL 
  AND p.sku IS NOT NULL
  AND UPPER(TRIM(ii.sku)) = UPPER(TRIM(p.sku))
  AND ii.business_id = p.business_id
  AND ii.product_id IS NULL;

-- Log results
DO $$
DECLARE
    matched_count INTEGER;
    total_items INTEGER;
BEGIN
    SELECT COUNT(*) INTO total_items FROM inventory_items;
    SELECT COUNT(*) INTO matched_count FROM inventory_items WHERE product_id IS NOT NULL;
    
    RAISE NOTICE '✅ Migration V50 Complete:';
    RAISE NOTICE '   - Total inventory items: %', total_items;
    RAISE NOTICE '   - Auto-matched by SKU: %', matched_count;
    RAISE NOTICE '   - Unmatched items: %', (total_items - matched_count);
END $$;

-- ============================================================================
-- Schema Version Update
-- ============================================================================

INSERT INTO schema_version (version, description, applied_at)
VALUES ('1.1.0', 'Linked products to inventory_items for 2-way stock synchronization', CURRENT_TIMESTAMP)
ON CONFLICT (version) DO NOTHING;

-- ============================================================================
-- END OF MIGRATION V50
-- ============================================================================



