-- Add superadmin role support to the system
-- This migration adds support for the superadmin role in the backend

-- Update existing admin users to have proper role format
UPDATE users SET role = 'admin' WHERE role = 'ADMIN';
UPDATE users SET role = 'user' WHERE role = 'USER';

-- Create superadmin user if it doesn't exist
INSERT INTO users (id, email, password, name, role, business_id, created_at, updated_at, last_login) 
VALUES (
    '00000000-0000-0000-0000-000000000001',
    'superadmin@bizsecure.com',
    '$2a$10$N.zmdr9k7uOCQb376NoUnuTJ8iAt6Z5EHsM8lE9lBOsl7iKTVEFDi', -- SuperAdmin123!
    'Super Administrator',
    'superadmin',
    NULL, -- Superadmin is not tied to any specific business
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
)
ON CONFLICT (email) DO UPDATE SET
    role = 'superadmin',
    business_id = NULL,
    updated_at = CURRENT_TIMESTAMP;

-- Add comment to document the role hierarchy
COMMENT ON COLUMN users.role IS 'User role: superadmin (system-wide access), admin (enterprise admin), user (regular user)';
