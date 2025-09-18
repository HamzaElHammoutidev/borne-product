-- Insert test users for authentication testing
-- These users simulate various scenarios for frontend auth actions

-- Insert test businesses first
INSERT INTO businesses (id, name, created_at, updated_at) VALUES 
('550e8400-e29b-41d4-a716-446655440010', 'BizSecure Corp', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('550e8400-e29b-41d4-a716-446655440011', 'User Business', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('550e8400-e29b-41d4-a716-446655440012', 'My Awesome Business LLC', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('550e8400-e29b-41d4-a716-446655440013', 'Special Characters & Co.', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('550e8400-e29b-41d4-a716-446655440014', 'Reset Business', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('550e8400-e29b-41d4-a716-446655440015', 'Verify Business', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('550e8400-e29b-41d4-a716-446655440016', 'Multi Business Corp', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('550e8400-e29b-41d4-a716-446655440017', 'Session Business', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('550e8400-e29b-41d4-a716-446655440018', 'Concurrent Business', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('550e8400-e29b-41d4-a716-446655440019', 'Rate Limit Business', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);

-- Test admin user (for login testing)
INSERT INTO users (id, email, password, name, role, business_id, created_at, updated_at, last_login) 
VALUES (
    '550e8400-e29b-41d4-a716-446655440001',
    'admin@bizsecure.com',
    '$2a$10$N.zmdr9k7uOCQb376NoUnuTJ8iAt6Z5EHsM8lE9lBOsl7iKTVEFDi', -- password
    'Admin User',
    'ADMIN',
    '550e8400-e29b-41d4-a716-446655440010',
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
);

-- Test regular user (for role-based testing)
INSERT INTO users (id, email, password, name, role, business_id, created_at, updated_at, last_login) 
VALUES (
    '550e8400-e29b-41d4-a716-446655440002',
    'user@bizsecure.com',
    '$2a$10$N.zmdr9k7uOCQb376NoUnuTJ8iAt6Z5EHsM8lE9lBOsl7iKTVEFDi', -- password
    'Regular User',
    'USER',
    '550e8400-e29b-41d4-a716-446655440011',
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
);

-- Test business owner (for business registration flow)
INSERT INTO users (id, email, password, name, role, business_id, created_at, updated_at, last_login) 
VALUES (
    '550e8400-e29b-41d4-a716-446655440003',
    'businessowner@bizsecure.com',
    '$2a$10$N.zmdr9k7uOCQb376NoUnuTJ8iAt6Z5EHsM8lE9lBOsl7iKTVEFDi', -- password
    'Business Owner',
    'ADMIN',
    '550e8400-e29b-41d4-a716-446655440012',
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
);

-- Test user with special characters in name (for edge case testing)
INSERT INTO users (id, email, password, name, role, business_id, created_at, updated_at, last_login) 
VALUES (
    '550e8400-e29b-41d4-a716-446655440004',
    'specialchars@bizsecure.com',
    '$2a$10$N.zmdr9k7uOCQb376NoUnuTJ8iAt6Z5EHsM8lE9lBOsl7iKTVEFDi', -- password
    'José María O''Connor-Smith',
    'USER',
    '550e8400-e29b-41d4-a716-446655440013',
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
);

-- Test user for password reset scenarios
INSERT INTO users (id, email, password, name, role, business_id, created_at, updated_at, last_login) 
VALUES (
    '550e8400-e29b-41d4-a716-446655440005',
    'resetuser@bizsecure.com',
    '$2a$10$N.zmdr9k7uOCQb376NoUnuTJ8iAt6Z5EHsM8lE9lBOsl7iKTVEFDi', -- password
    'Password Reset User',
    'USER',
    '550e8400-e29b-41d4-a716-446655440014',
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
);

-- Test user for account verification scenarios
INSERT INTO users (id, email, password, name, role, business_id, created_at, updated_at, last_login) 
VALUES (
    '550e8400-e29b-41d4-a716-446655440006',
    'verifyuser@bizsecure.com',
    '$2a$10$N.zmdr9k7uOCQb376NoUnuTJ8iAt6Z5EHsM8lE9lBOsl7iKTVEFDi', -- password
    'Verification User',
    'USER',
    '550e8400-e29b-41d4-a716-446655440015',
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP,
    null -- Never logged in
);

-- Test user for multi-business scenarios
INSERT INTO users (id, email, password, name, role, business_id, created_at, updated_at, last_login) 
VALUES (
    '550e8400-e29b-41d4-a716-446655440007',
    'multibusiness@bizsecure.com',
    '$2a$10$N.zmdr9k7uOCQb376NoUnuTJ8iAt6Z5EHsM8lE9lBOsl7iKTVEFDi', -- password
    'Multi Business User',
    'ADMIN',
    '550e8400-e29b-41d4-a716-446655440016',
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
);

-- Test user for session management
INSERT INTO users (id, email, password, name, role, business_id, created_at, updated_at, last_login) 
VALUES (
    '550e8400-e29b-41d4-a716-446655440008',
    'sessionuser@bizsecure.com',
    '$2a$10$N.zmdr9k7uOCQb376NoUnuTJ8iAt6Z5EHsM8lE9lBOsl7iKTVEFDi', -- password
    'Session Test User',
    'USER',
    '550e8400-e29b-41d4-a716-446655440017',
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
);

-- Test user for concurrent login scenarios
INSERT INTO users (id, email, password, name, role, business_id, created_at, updated_at, last_login) 
VALUES (
    '550e8400-e29b-41d4-a716-446655440009',
    'concurrentuser@bizsecure.com',
    '$2a$10$N.zmdr9k7uOCQb376NoUnuTJ8iAt6Z5EHsM8lE9lBOsl7iKTVEFDi', -- password
    'Concurrent Login User',
    'USER',
    '550e8400-e29b-41d4-a716-446655440018',
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
);

-- Test user for rate limiting scenarios
INSERT INTO users (id, email, password, name, role, business_id, created_at, updated_at, last_login) 
VALUES (
    '550e8400-e29b-41d4-a716-446655440020',
    'ratelimituser@bizsecure.com',
    '$2a$10$N.zmdr9k7uOCQb376NoUnuTJ8iAt6Z5EHsM8lE9lBOsl7iKTVEFDi', -- password
    'Rate Limit Test User',
    'USER',
    '550e8400-e29b-41d4-a716-446655440019',
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
);
