-- V33: Create pricing_rules table for dynamic pricing
-- Supports segment-based, demand-based, and volume discount pricing

CREATE TABLE IF NOT EXISTS pricing_rules (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID NOT NULL,
    
    -- Rule identification
    rule_name VARCHAR(255) NOT NULL,
    description TEXT,
    
    -- Rule type
    rule_type VARCHAR(50) NOT NULL,
    -- Types: SEGMENT_BASED, DEMAND_BASED, VOLUME_DISCOUNT, TIME_BASED, LOCATION_BASED
    
    -- Conditions (JSONB for flexibility)
    conditions JSONB NOT NULL,
    -- Examples:
    -- {"customer_segment": "VIP", "min_quantity": 10}
    -- {"day_of_week": "FRIDAY", "time_range": "18:00-20:00"}
    -- {"stock_level": {"operator": "<", "value": 10}}
    
    -- Price adjustment (JSONB for flexibility)
    price_adjustment JSONB NOT NULL,
    -- Examples:
    -- {"type": "percentage", "value": -15}  // 15% discount
    -- {"type": "fixed_amount", "value": -10.00}  // $10 off
    -- {"type": "fixed_price", "value": 99.99}  // Set price to $99.99
    
    -- Applicability
    applicable_to VARCHAR(20) NOT NULL DEFAULT 'ALL_PRODUCTS',
    -- Scopes: ALL_PRODUCTS, SPECIFIC_PRODUCTS, CATEGORY
    
    applicable_ids UUID[], -- Product or category IDs
    
    -- Priority and stacking
    priority INTEGER DEFAULT 0, -- Higher number = evaluated first
    is_stackable BOOLEAN DEFAULT TRUE,
    
    -- Status
    is_active BOOLEAN DEFAULT TRUE,
    
    -- Date range (optional - for time-limited rules)
    start_date TIMESTAMP,
    end_date TIMESTAMP,
    
    -- Audit
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by UUID,
    updated_by UUID,
    
    -- Constraints
    CONSTRAINT chk_rule_type CHECK (
        rule_type IN ('SEGMENT_BASED', 'DEMAND_BASED', 'VOLUME_DISCOUNT', 'TIME_BASED', 'LOCATION_BASED')
    ),
    CONSTRAINT chk_applicable_to_rule CHECK (
        applicable_to IN ('ALL_PRODUCTS', 'SPECIFIC_PRODUCTS', 'CATEGORY')
    ),
    CONSTRAINT chk_priority_rule CHECK (priority >= 0),
    
    -- Foreign keys
    CONSTRAINT fk_pricing_rule_business FOREIGN KEY (business_id) 
        REFERENCES businesses(id) ON DELETE CASCADE
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_pricing_rules_business_id 
    ON pricing_rules(business_id);

CREATE INDEX IF NOT EXISTS idx_pricing_rules_active 
    ON pricing_rules(business_id, is_active, priority DESC)
    WHERE is_active = TRUE;

CREATE INDEX IF NOT EXISTS idx_pricing_rules_type 
    ON pricing_rules(rule_type)
    WHERE is_active = TRUE;

-- GIN index on conditions for JSONB queries
CREATE INDEX IF NOT EXISTS idx_pricing_rules_conditions 
    ON pricing_rules USING GIN(conditions);

-- GIN index on price_adjustment for JSONB queries
CREATE INDEX IF NOT EXISTS idx_pricing_rules_adjustment 
    ON pricing_rules USING GIN(price_adjustment);

-- Trigger for updated_at
CREATE TRIGGER update_pricing_rules_updated_at
    BEFORE UPDATE ON pricing_rules
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Comments
COMMENT ON TABLE pricing_rules IS 'Dynamic pricing rules for segment-based, demand-based, and volume pricing';
COMMENT ON COLUMN pricing_rules.rule_type IS 'Type of pricing rule: SEGMENT_BASED, DEMAND_BASED, VOLUME_DISCOUNT, TIME_BASED, LOCATION_BASED';
COMMENT ON COLUMN pricing_rules.conditions IS 'JSONB conditions that must be met for rule to apply';
COMMENT ON COLUMN pricing_rules.price_adjustment IS 'JSONB specification of how to adjust the price';
COMMENT ON COLUMN pricing_rules.priority IS 'Evaluation priority (higher = evaluated first)';
COMMENT ON COLUMN pricing_rules.is_stackable IS 'Whether this rule can be combined with promotions';

