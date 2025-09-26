-- Add stock_manager role support to the system
-- This migration adds support for the stock_manager role for inventory management

-- Update the role constraint to include stock_manager
ALTER TABLE users DROP CONSTRAINT IF EXISTS check_user_role;
ALTER TABLE users ADD CONSTRAINT check_user_role 
    CHECK (role IN ('superadmin', 'admin', 'stock_manager', 'user'));

-- Create a stock manager user for testing (optional)
-- This creates a stock manager user for the first business if it exists
INSERT INTO users (id, email, password, name, role, business_id, created_at, updated_at, last_login) 
SELECT 
    '00000000-0000-0000-0000-000000000002',
    'stockmanager@bizsecure.com',
    '$2a$10$N.zmdr9k7uOCQb376NoUnuTJ8iAt6Z5EHsM8lE9lBOsl7iKTVEFDi', -- StockManager123!
    'Stock Manager',
    'stock_manager',
    b.id,
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
FROM businesses b 
WHERE b.id = (SELECT id FROM businesses LIMIT 1)
ON CONFLICT (email) DO UPDATE SET
    role = 'stock_manager',
    updated_at = CURRENT_TIMESTAMP;

-- Add comment to document the role hierarchy
COMMENT ON COLUMN users.role IS 'User role: superadmin (system-wide access), admin (enterprise admin), stock_manager (inventory management), user (regular user)';
