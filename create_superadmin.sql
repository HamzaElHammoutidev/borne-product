-- Create superadmin user for BizSecure Portal
-- This script creates a superadmin user with full system access

-- First, ensure we have a default business for the superadmin (optional, as superadmin shouldn't be tied to a business)
INSERT INTO businesses (id, name, created_at, updated_at) VALUES 
('00000000-0000-0000-0000-000000000001', 'System Business', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO NOTHING;

-- Create superadmin user
-- Password: SuperAdmin123! (hashed with BCrypt)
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

-- Verify the user was created
SELECT id, email, name, role, business_id, created_at 
FROM users 
WHERE email = 'superadmin@bizsecure.com';
