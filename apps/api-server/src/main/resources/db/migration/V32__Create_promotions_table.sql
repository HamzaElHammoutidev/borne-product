-- V32: Create promotions table for catalog module
-- Supports percentage discounts, fixed amounts, promo codes, and complex applicability rules

CREATE TABLE IF NOT EXISTS promotions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID NOT NULL,
    
    -- Promotion details
    name VARCHAR(255) NOT NULL,
    description TEXT,
    code VARCHAR(50), -- Promo code for customer use (e.g., "SUMMER2025")
    
    -- Promotion type and discount
    promotion_type VARCHAR(50) NOT NULL,
    -- Types: PERCENTAGE, FIXED_AMOUNT, BUY_X_GET_Y, FREE_SHIPPING, BUNDLE_DISCOUNT
    
    discount_value DECIMAL(10, 2), -- For FIXED_AMOUNT type
    discount_percentage DECIMAL(5, 2), -- For PERCENTAGE type (0-100)
    
    -- Applicability
    applicable_to VARCHAR(20) NOT NULL DEFAULT 'ALL_PRODUCTS',
    -- Scopes: ALL_PRODUCTS, SPECIFIC_PRODUCTS, CATEGORY, PRODUCT_TYPE
    
    applicable_ids UUID[], -- Array of product or category IDs
    
    -- Date range
    start_date TIMESTAMP NOT NULL,
    end_date TIMESTAMP NOT NULL,
    
    -- Stacking and priority
    is_stackable BOOLEAN DEFAULT FALSE, -- Can be combined with other promotions
    priority INTEGER DEFAULT 0, -- Higher number = applied first
    
    -- Usage limits
    usage_limit INTEGER, -- Max number of times promotion can be used
    current_usage_count INTEGER DEFAULT 0,
    
    -- Status
    is_active BOOLEAN DEFAULT TRUE,
    
    -- Audit
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by UUID,
    updated_by UUID,
    
    -- Constraints
    CONSTRAINT chk_promotion_type CHECK (
        promotion_type IN ('PERCENTAGE', 'FIXED_AMOUNT', 'BUY_X_GET_Y', 'FREE_SHIPPING', 'BUNDLE_DISCOUNT')
    ),
    CONSTRAINT chk_applicable_to CHECK (
        applicable_to IN ('ALL_PRODUCTS', 'SPECIFIC_PRODUCTS', 'CATEGORY', 'PRODUCT_TYPE')
    ),
    CONSTRAINT chk_discount_percentage CHECK (
        discount_percentage IS NULL OR (discount_percentage >= 0 AND discount_percentage <= 100)
    ),
    CONSTRAINT chk_discount_value CHECK (
        discount_value IS NULL OR discount_value >= 0
    ),
    CONSTRAINT chk_date_range CHECK (end_date > start_date),
    CONSTRAINT chk_priority CHECK (priority >= 0),
    CONSTRAINT chk_usage_limit CHECK (usage_limit IS NULL OR usage_limit > 0),
    
    -- Foreign keys
    CONSTRAINT fk_promotion_business FOREIGN KEY (business_id) 
        REFERENCES businesses(id) ON DELETE CASCADE
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_promotions_business_id 
    ON promotions(business_id);

CREATE INDEX IF NOT EXISTS idx_promotions_code 
    ON promotions(code) 
    WHERE code IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_promotions_active 
    ON promotions(business_id, is_active, start_date, end_date)
    WHERE is_active = TRUE;

CREATE INDEX IF NOT EXISTS idx_promotions_date_range 
    ON promotions(start_date, end_date)
    WHERE is_active = TRUE;

CREATE INDEX IF NOT EXISTS idx_promotions_priority 
    ON promotions(business_id, priority DESC)
    WHERE is_active = TRUE;

-- Unique constraint on promo code per business
CREATE UNIQUE INDEX IF NOT EXISTS idx_promotions_code_unique 
    ON promotions(business_id, code)
    WHERE code IS NOT NULL AND is_active = TRUE;

-- Trigger for updated_at
CREATE TRIGGER update_promotions_updated_at
    BEFORE UPDATE ON promotions
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Comments
COMMENT ON TABLE promotions IS 'Promotional pricing rules and discount campaigns';
COMMENT ON COLUMN promotions.code IS 'Promo code for customer redemption (e.g., SUMMER2025)';
COMMENT ON COLUMN promotions.promotion_type IS 'Type of promotion: PERCENTAGE, FIXED_AMOUNT, BUY_X_GET_Y, etc.';
COMMENT ON COLUMN promotions.applicable_to IS 'Scope of applicability: ALL_PRODUCTS, SPECIFIC_PRODUCTS, CATEGORY, PRODUCT_TYPE';
COMMENT ON COLUMN promotions.applicable_ids IS 'Array of UUIDs (product or category IDs) this promotion applies to';
COMMENT ON COLUMN promotions.is_stackable IS 'Whether this promotion can be combined with other promotions';
COMMENT ON COLUMN promotions.priority IS 'Evaluation priority (higher = evaluated first)';
COMMENT ON COLUMN promotions.usage_limit IS 'Maximum number of times this promotion can be used globally';

