-- Create product categories table for organizing products and services
CREATE TABLE IF NOT EXISTS product_categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID NOT NULL,
    name VARCHAR(100) NOT NULL,
    description TEXT,
    code VARCHAR(20),
    parent_id UUID,
    sort_order INTEGER DEFAULT 0,
    is_active BOOLEAN NOT NULL DEFAULT true,
    product_count INTEGER DEFAULT 0,
    service_count INTEGER DEFAULT 0,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_product_category_business FOREIGN KEY (business_id) REFERENCES businesses(id),
    CONSTRAINT fk_product_category_parent FOREIGN KEY (parent_id) REFERENCES product_categories(id)
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_product_categories_business_id ON product_categories(business_id);
CREATE INDEX IF NOT EXISTS idx_product_categories_parent_id ON product_categories(parent_id);
CREATE INDEX IF NOT EXISTS idx_product_categories_name ON product_categories(name);
CREATE INDEX IF NOT EXISTS idx_product_categories_code ON product_categories(code);
CREATE INDEX IF NOT EXISTS idx_product_categories_is_active ON product_categories(is_active);
CREATE INDEX IF NOT EXISTS idx_product_categories_sort_order ON product_categories(sort_order);

-- Create unique constraints
CREATE UNIQUE INDEX IF NOT EXISTS idx_product_categories_business_name_unique 
    ON product_categories(business_id, name) WHERE is_active = true;

CREATE UNIQUE INDEX IF NOT EXISTS idx_product_categories_business_code_unique 
    ON product_categories(business_id, code) WHERE code IS NOT NULL AND is_active = true;

-- Create trigger for updated_at
CREATE TRIGGER update_product_categories_updated_at
    BEFORE UPDATE ON product_categories
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Add comments
COMMENT ON TABLE product_categories IS 'Product categories for organizing products and services';
COMMENT ON COLUMN product_categories.business_id IS 'Business that owns this category';
COMMENT ON COLUMN product_categories.name IS 'Category name (unique per business)';
COMMENT ON COLUMN product_categories.description IS 'Category description';
COMMENT ON COLUMN product_categories.code IS 'Category code (unique per business)';
COMMENT ON COLUMN product_categories.parent_id IS 'Parent category for hierarchical structure';
COMMENT ON COLUMN product_categories.sort_order IS 'Sort order for display';
COMMENT ON COLUMN product_categories.is_active IS 'Whether the category is active';
COMMENT ON COLUMN product_categories.product_count IS 'Number of products in this category';
COMMENT ON COLUMN product_categories.service_count IS 'Number of services in this category';
