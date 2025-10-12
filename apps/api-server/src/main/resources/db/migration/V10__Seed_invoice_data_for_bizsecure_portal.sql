-- Seed invoice data for BizSecurePortal business
-- Migration: V10__Seed_invoice_data_for_bizsecure_portal.sql

-- BizSecurePortal business ID (from SecurityUtils)
-- 123e4567-e89b-12d3-a456-426614174000

-- First, let's ensure we have some clients for BizSecurePortal business
-- (These should already exist from ClientDataSeeder, but let's be safe)

-- Insert sample clients if they don't exist
INSERT INTO clients (id, business_id, name, email, phone, address, ice, rc, created_at, updated_at)
VALUES 
    ('11111111-1111-1111-1111-111111111111', '123e4567-e89b-12d3-a456-426614174000', 'Enterprise Solutions Inc', 'enterprise@example.com', '+1-555-1000', '1234 Corporate Plaza, Business District, BD 10001', 'ICE123456789', 'RC12345', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('11111111-1111-1111-1111-111111111112', '123e4567-e89b-12d3-a456-426614174000', 'Global Tech Partners', 'partners@globaltech.com', '+1-555-1001', '5678 Innovation Drive, Tech City, TC 10002', 'ICE987654321', 'RC54321', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('11111111-1111-1111-1111-111111111113', '123e4567-e89b-12d3-a456-426614174000', 'Digital Marketing Agency', 'hello@digitalmarketing.com', '+1-555-1002', '3456 Marketing Avenue, Digital District, DD 10003', 'ICE444555666', 'RC22222', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('11111111-1111-1111-1111-111111111114', '123e4567-e89b-12d3-a456-426614174000', 'Cloud Infrastructure Corp', 'info@cloudinfra.com', '+1-555-1003', '7890 Cloud Street, Data Center, DC 10004', 'ICE777888999', 'RC33333', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('11111111-1111-1111-1111-111111111115', '123e4567-e89b-12d3-a456-426614174000', 'FinTech Innovations', 'contact@fintech.com', '+1-555-1004', '2468 Finance Boulevard, Banking District, BD 10005', 'ICE111222333', 'RC44444', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO NOTHING;

-- Now let's create comprehensive invoice data for BizSecurePortal business
-- Invoice 1: Draft invoice for Enterprise Solutions Inc
INSERT INTO invoices (
    id, business_id, client_id, invoice_number, issue_date, due_date, status, 
    subtotal, total_vat, total_amount, paid_amount, payment_terms, notes,
    priority, currency, version, terms, created_at, updated_at
) VALUES (
    'inv-0001-0001-0001-0001-000000000001',
    '123e4567-e89b-12d3-a456-426614174000',
    '11111111-1111-1111-1111-111111111111',
    'INV-2024-001',
    '2024-01-15',
    '2024-02-15',
    'draft',
    5000.00,
    1000.00,
    6000.00,
    0.00,
    'Net 30 days',
    'Initial consultation and system analysis',
    'high',
    'EUR',
    1,
    'Payment is due within 30 days of invoice date. Late payments may incur additional charges.',
    '2024-01-15 10:00:00',
    '2024-01-15 10:00:00'
);

-- Invoice 2: Sent invoice for Global Tech Partners
INSERT INTO invoices (
    id, business_id, client_id, invoice_number, issue_date, due_date, status, 
    subtotal, total_vat, total_amount, paid_amount, payment_terms, notes,
    priority, currency, version, terms, created_at, updated_at
) VALUES (
    'inv-0001-0001-0001-0001-000000000002',
    '123e4567-e89b-12d3-a456-426614174000',
    '11111111-1111-1111-1111-111111111112',
    'INV-2024-002',
    '2024-01-20',
    '2024-02-20',
    'sent',
    7500.00,
    1500.00,
    9000.00,
    0.00,
    'Net 30 days',
    'Software development and implementation',
    'medium',
    'EUR',
    1,
    'Payment is due within 30 days of invoice date. Late payments may incur additional charges.',
    '2024-01-20 14:30:00',
    '2024-01-20 14:30:00'
);

-- Invoice 3: Paid invoice for Digital Marketing Agency
INSERT INTO invoices (
    id, business_id, client_id, invoice_number, issue_date, due_date, status, 
    subtotal, total_vat, total_amount, paid_amount, payment_terms, notes,
    priority, currency, last_payment_date, version, terms, created_at, updated_at
) VALUES (
    'inv-0001-0001-0001-0001-000000000003',
    '123e4567-e89b-12d3-a456-426614174000',
    '11111111-1111-1111-1111-111111111113',
    'INV-2024-003',
    '2024-01-10',
    '2024-02-10',
    'paid',
    3000.00,
    600.00,
    3600.00,
    3600.00,
    'Net 30 days',
    'Marketing campaign development and execution',
    'low',
    'EUR',
    '2024-02-05',
    1,
    'Payment is due within 30 days of invoice date. Late payments may incur additional charges.',
    '2024-01-10 09:15:00',
    '2024-02-05 16:45:00'
);

-- Invoice 4: Overdue invoice for Cloud Infrastructure Corp
INSERT INTO invoices (
    id, business_id, client_id, invoice_number, issue_date, due_date, status, 
    subtotal, total_vat, total_amount, paid_amount, payment_terms, notes,
    priority, currency, version, terms, created_at, updated_at
) VALUES (
    'inv-0001-0001-0001-0001-000000000004',
    '123e4567-e89b-12d3-a456-426614174000',
    '11111111-1111-1111-1111-111111111114',
    'INV-2024-004',
    '2024-01-05',
    '2024-02-05',
    'overdue',
    12000.00,
    2400.00,
    14400.00,
    0.00,
    'Net 30 days',
    'Cloud infrastructure setup and migration',
    'high',
    'EUR',
    1,
    'Payment is due within 30 days of invoice date. Late payments may incur additional charges.',
    '2024-01-05 11:20:00',
    '2024-01-05 11:20:00'
);

-- Invoice 5: Partially paid invoice for FinTech Innovations
INSERT INTO invoices (
    id, business_id, client_id, invoice_number, issue_date, due_date, status, 
    subtotal, total_vat, total_amount, paid_amount, payment_terms, notes,
    priority, currency, last_payment_date, version, terms, created_at, updated_at
) VALUES (
    'inv-0001-0001-0001-0001-000000000005',
    '123e4567-e89b-12d3-a456-426614174000',
    '11111111-1111-1111-1111-111111111115',
    'INV-2024-005',
    '2024-01-25',
    '2024-02-25',
    'sent',
    8000.00,
    1600.00,
    9600.00,
    4800.00,
    'Net 30 days',
    'Financial software development - Phase 1',
    'medium',
    'EUR',
    '2024-02-10',
    1,
    'Payment is due within 30 days of invoice date. Late payments may incur additional charges.',
    '2024-01-25 13:45:00',
    '2024-02-10 10:30:00'
);

-- Invoice 6: Recent invoice for Enterprise Solutions Inc
INSERT INTO invoices (
    id, business_id, client_id, invoice_number, issue_date, due_date, status, 
    subtotal, total_vat, total_amount, paid_amount, payment_terms, notes,
    priority, currency, version, terms, created_at, updated_at
) VALUES (
    'inv-0001-0001-0001-0001-000000000006',
    '123e4567-e89b-12d3-a456-426614174000',
    '11111111-1111-1111-1111-111111111111',
    'INV-2024-006',
    '2024-02-01',
    '2024-03-01',
    'sent',
    15000.00,
    3000.00,
    18000.00,
    0.00,
    'Net 30 days',
    'Complete system overhaul and modernization',
    'high',
    'EUR',
    1,
    'Payment is due within 30 days of invoice date. Late payments may incur additional charges.',
    '2024-02-01 08:00:00',
    '2024-02-01 08:00:00'
);

-- Invoice 7: Large invoice for Global Tech Partners
INSERT INTO invoices (
    id, business_id, client_id, invoice_number, issue_date, due_date, status, 
    subtotal, total_vat, total_amount, paid_amount, payment_terms, notes,
    priority, currency, version, terms, created_at, updated_at
) VALUES (
    'inv-0001-0001-0001-0001-000000000007',
    '123e4567-e89b-12d3-a456-426614174000',
    '11111111-1111-1111-1111-111111111112',
    'INV-2024-007',
    '2024-02-05',
    '2024-03-05',
    'draft',
    25000.00,
    5000.00,
    30000.00,
    0.00,
    'Net 30 days',
    'Enterprise software suite development',
    'high',
    'EUR',
    1,
    'Payment is due within 30 days of invoice date. Late payments may incur additional charges.',
    '2024-02-05 16:20:00',
    '2024-02-05 16:20:00'
);

-- Invoice 8: Small invoice for Digital Marketing Agency
INSERT INTO invoices (
    id, business_id, client_id, invoice_number, issue_date, due_date, status, 
    subtotal, total_vat, total_amount, paid_amount, payment_terms, notes,
    priority, currency, version, terms, created_at, updated_at
) VALUES (
    'inv-0001-0001-0001-0001-000000000008',
    '123e4567-e89b-12d3-a456-426614174000',
    '11111111-1111-1111-1111-111111111113',
    'INV-2024-008',
    '2024-02-10',
    '2024-03-10',
    'sent',
    1200.00,
    240.00,
    1440.00,
    0.00,
    'Net 30 days',
    'Social media campaign setup',
    'low',
    'EUR',
    1,
    'Payment is due within 30 days of invoice date. Late payments may incur additional charges.',
    '2024-02-10 12:15:00',
    '2024-02-10 12:15:00'
);

-- Now let's add invoice items for each invoice
-- Invoice 1 items
INSERT INTO invoice_items (id, invoice_id, description, quantity, unit_price, vat_rate, line_total, sort_order, created_at)
VALUES 
    ('item-0001-0001-0001-0001-000000000001', 'inv-0001-0001-0001-0001-000000000001', 'Initial consultation and requirements analysis', 1, 2000.00, 20, 2400.00, 1, '2024-01-15 10:00:00'),
    ('item-0001-0001-0001-0001-000000000002', 'inv-0001-0001-0001-0001-000000000001', 'System architecture design', 1, 1500.00, 20, 1800.00, 2, '2024-01-15 10:00:00'),
    ('item-0001-0001-0001-0001-000000000003', 'inv-0001-0001-0001-0001-000000000001', 'Technical documentation', 1, 1000.00, 20, 1200.00, 3, '2024-01-15 10:00:00'),
    ('item-0001-0001-0001-0001-000000000004', 'inv-0001-0001-0001-0001-000000000001', 'Project management and coordination', 1, 500.00, 20, 600.00, 4, '2024-01-15 10:00:00');

-- Invoice 2 items
INSERT INTO invoice_items (id, invoice_id, description, quantity, unit_price, vat_rate, line_total, sort_order, created_at)
VALUES 
    ('item-0001-0001-0001-0001-000000000005', 'inv-0001-0001-0001-0001-000000000002', 'Frontend development (React/TypeScript)', 40, 150.00, 20, 7200.00, 1, '2024-01-20 14:30:00'),
    ('item-0001-0001-0001-0001-000000000006', 'inv-0001-0001-0001-0001-000000000002', 'Backend API development (Java/Spring)', 20, 150.00, 20, 3600.00, 2, '2024-01-20 14:30:00'),
    ('item-0001-0001-0001-0001-000000000007', 'inv-0001-0001-0001-0001-000000000002', 'Database design and implementation', 1, 1000.00, 20, 1200.00, 3, '2024-01-20 14:30:00'),
    ('item-0001-0001-0001-0001-000000000008', 'inv-0001-0001-0001-0001-000000000002', 'Testing and quality assurance', 10, 100.00, 20, 1200.00, 4, '2024-01-20 14:30:00');

-- Invoice 3 items
INSERT INTO invoice_items (id, invoice_id, description, quantity, unit_price, vat_rate, line_total, sort_order, created_at)
VALUES 
    ('item-0001-0001-0001-0001-000000000009', 'inv-0001-0001-0001-0001-000000000003', 'Social media strategy development', 1, 1000.00, 20, 1200.00, 1, '2024-01-10 09:15:00'),
    ('item-0001-0001-0001-0001-000000000010', 'inv-0001-0001-0001-0001-000000000003', 'Content creation and copywriting', 1, 800.00, 20, 960.00, 2, '2024-01-10 09:15:00'),
    ('item-0001-0001-0001-0001-000000000011', 'inv-0001-0001-0001-0001-000000000003', 'Campaign setup and management', 1, 600.00, 20, 720.00, 3, '2024-01-10 09:15:00'),
    ('item-0001-0001-0001-0001-000000000012', 'inv-0001-0001-0001-0001-000000000003', 'Analytics and reporting', 1, 600.00, 20, 720.00, 4, '2024-01-10 09:15:00');

-- Invoice 4 items
INSERT INTO invoice_items (id, invoice_id, description, quantity, unit_price, vat_rate, line_total, sort_order, created_at)
VALUES 
    ('item-0001-0001-0001-0001-000000000013', 'inv-0001-0001-0001-0001-000000000004', 'Cloud infrastructure assessment', 1, 2000.00, 20, 2400.00, 1, '2024-01-05 11:20:00'),
    ('item-0001-0001-0001-0001-000000000014', 'inv-0001-0001-0001-0001-000000000004', 'AWS/Azure setup and configuration', 1, 5000.00, 20, 6000.00, 2, '2024-01-05 11:20:00'),
    ('item-0001-0001-0001-0001-000000000015', 'inv-0001-0001-0001-0001-000000000004', 'Data migration services', 1, 3000.00, 20, 3600.00, 3, '2024-01-05 11:20:00'),
    ('item-0001-0001-0001-0001-000000000016', 'inv-0001-0001-0001-0001-000000000004', 'Security implementation and monitoring', 1, 2000.00, 20, 2400.00, 4, '2024-01-05 11:20:00');

-- Invoice 5 items
INSERT INTO invoice_items (id, invoice_id, description, quantity, unit_price, vat_rate, line_total, sort_order, created_at)
VALUES 
    ('item-0001-0001-0001-0001-000000000017', 'inv-0001-0001-0001-0001-000000000005', 'Financial software architecture', 1, 2000.00, 20, 2400.00, 1, '2024-01-25 13:45:00'),
    ('item-0001-0001-0001-0001-000000000018', 'inv-0001-0001-0001-0001-000000000005', 'Payment processing module', 1, 3000.00, 20, 3600.00, 2, '2024-01-25 13:45:00'),
    ('item-0001-0001-0001-0001-000000000019', 'inv-0001-0001-0001-0001-000000000005', 'User interface development', 1, 2000.00, 20, 2400.00, 3, '2024-01-25 13:45:00'),
    ('item-0001-0001-0001-0001-000000000020', 'inv-0001-0001-0001-0001-000000000005', 'Integration and testing', 1, 1000.00, 20, 1200.00, 4, '2024-01-25 13:45:00');

-- Invoice 6 items
INSERT INTO invoice_items (id, invoice_id, description, quantity, unit_price, vat_rate, line_total, sort_order, created_at)
VALUES 
    ('item-0001-0001-0001-0001-000000000021', 'inv-0001-0001-0001-0001-000000000006', 'Legacy system analysis and documentation', 1, 3000.00, 20, 3600.00, 1, '2024-02-01 08:00:00'),
    ('item-0001-0001-0001-0001-000000000022', 'inv-0001-0001-0001-0001-000000000006', 'Modern architecture design', 1, 4000.00, 20, 4800.00, 2, '2024-02-01 08:00:00'),
    ('item-0001-0001-0001-0001-000000000023', 'inv-0001-0001-0001-0001-000000000006', 'System migration and deployment', 1, 5000.00, 20, 6000.00, 3, '2024-02-01 08:00:00'),
    ('item-0001-0001-0001-0001-000000000024', 'inv-0001-0001-0001-0001-000000000006', 'Training and knowledge transfer', 1, 2000.00, 20, 2400.00, 4, '2024-02-01 08:00:00'),
    ('item-0001-0001-0001-0001-000000000025', 'inv-0001-0001-0001-0001-000000000006', 'Post-migration support and maintenance', 1, 1000.00, 20, 1200.00, 5, '2024-02-01 08:00:00');

-- Invoice 7 items
INSERT INTO invoice_items (id, invoice_id, description, quantity, unit_price, vat_rate, line_total, sort_order, created_at)
VALUES 
    ('item-0001-0001-0001-0001-000000000026', 'inv-0001-0001-0001-0001-000000000007', 'Enterprise software suite design', 1, 5000.00, 20, 6000.00, 1, '2024-02-05 16:20:00'),
    ('item-0001-0001-0001-0001-000000000027', 'inv-0001-0001-0001-0001-000000000007', 'Core application development', 100, 150.00, 20, 18000.00, 2, '2024-02-05 16:20:00'),
    ('item-0001-0001-0001-0001-000000000028', 'inv-0001-0001-0001-0001-000000000007', 'Integration modules', 20, 200.00, 20, 4800.00, 3, '2024-02-05 16:20:00'),
    ('item-0001-0001-0001-0001-000000000029', 'inv-0001-0001-0001-0001-000000000007', 'Security and compliance features', 1, 1000.00, 20, 1200.00, 4, '2024-02-05 16:20:00');

-- Invoice 8 items
INSERT INTO invoice_items (id, invoice_id, description, quantity, unit_price, vat_rate, line_total, sort_order, created_at)
VALUES 
    ('item-0001-0001-0001-0001-000000000030', 'inv-0001-0001-0001-0001-000000000008', 'Social media account setup', 1, 300.00, 20, 360.00, 1, '2024-02-10 12:15:00'),
    ('item-0001-0001-0001-0001-000000000031', 'inv-0001-0001-0001-0001-000000000008', 'Content calendar creation', 1, 400.00, 20, 480.00, 2, '2024-02-10 12:15:00'),
    ('item-0001-0001-0001-0001-000000000032', 'inv-0001-0001-0001-0001-000000000008', 'Campaign configuration', 1, 300.00, 20, 360.00, 3, '2024-02-10 12:15:00'),
    ('item-0001-0001-0001-0001-000000000033', 'inv-0001-0001-0001-0001-000000000008', 'Initial content creation', 1, 200.00, 20, 240.00, 4, '2024-02-10 12:15:00');

-- Now let's add some payments for the paid and partially paid invoices
-- Payment for Invoice 3 (fully paid)
INSERT INTO payments (id, invoice_id, amount, payment_date, payment_method, reference, notes, created_at)
VALUES 
    ('pay-0001-0001-0001-0001-000000000001', 'inv-0001-0001-0001-0001-000000000003', 3600.00, '2024-02-05', 'bank_transfer', 'TXN-2024-001', 'Full payment received', '2024-02-05 16:45:00');

-- Payment for Invoice 5 (partially paid)
INSERT INTO payments (id, invoice_id, amount, payment_date, payment_method, reference, notes, created_at)
VALUES 
    ('pay-0001-0001-0001-0001-000000000002', 'inv-0001-0001-0001-0001-000000000005', 4800.00, '2024-02-10', 'bank_transfer', 'TXN-2024-002', 'Partial payment - 50%', '2024-02-10 10:30:00');

-- Add some tags to invoices for better categorization
INSERT INTO invoice_tags (invoice_id, tag)
VALUES 
    ('inv-0001-0001-0001-0001-000000000001', 'consultation'),
    ('inv-0001-0001-0001-0001-000000000001', 'high-priority'),
    ('inv-0001-0001-0001-0001-000000000002', 'development'),
    ('inv-0001-0001-0001-0001-000000000002', 'software'),
    ('inv-0001-0001-0001-0001-000000000003', 'marketing'),
    ('inv-0001-0001-0001-0001-000000000003', 'paid'),
    ('inv-0001-0001-0001-0001-000000000004', 'infrastructure'),
    ('inv-0001-0001-0001-0001-000000000004', 'overdue'),
    ('inv-0001-0001-0001-0001-000000000004', 'urgent'),
    ('inv-0001-0001-0001-0001-000000000005', 'fintech'),
    ('inv-0001-0001-0001-0001-000000000005', 'partial-payment'),
    ('inv-0001-0001-0001-0001-000000000006', 'modernization'),
    ('inv-0001-0001-0001-0001-000000000006', 'enterprise'),
    ('inv-0001-0001-0001-0001-000000000007', 'enterprise'),
    ('inv-0001-0001-0001-0001-000000000007', 'large-project'),
    ('inv-0001-0001-0001-0001-000000000008', 'social-media'),
    ('inv-0001-0001-0001-0001-000000000008', 'small-project');

-- Update invoice totals to match the sum of items (in case of any discrepancies)
UPDATE invoices SET 
    subtotal = (
        SELECT COALESCE(SUM(line_total / (1 + vat_rate/100.0)), 0)
        FROM invoice_items 
        WHERE invoice_id = invoices.id
    ),
    total_vat = (
        SELECT COALESCE(SUM(line_total - (line_total / (1 + vat_rate/100.0))), 0)
        FROM invoice_items 
        WHERE invoice_id = invoices.id
    ),
    total_amount = (
        SELECT COALESCE(SUM(line_total), 0)
        FROM invoice_items 
        WHERE invoice_id = invoices.id
    )
WHERE business_id = '123e4567-e89b-12d3-a456-426614174000';

-- Update paid amounts to match actual payments
UPDATE invoices SET 
    paid_amount = (
        SELECT COALESCE(SUM(amount), 0)
        FROM payments 
        WHERE invoice_id = invoices.id
    )
WHERE business_id = '123e4567-e89b-12d3-a456-426614174000';

-- Add some additional recent invoices for better testing
INSERT INTO invoices (
    id, business_id, client_id, invoice_number, issue_date, due_date, status, 
    subtotal, total_vat, total_amount, paid_amount, payment_terms, notes,
    priority, currency, version, terms, created_at, updated_at
) VALUES 
    ('inv-0001-0001-0001-0001-000000000009', '123e4567-e89b-12d3-a456-426614174000', '11111111-1111-1111-1111-111111111114', 'INV-2024-009', '2024-02-15', '2024-03-15', 'draft', 4500.00, 900.00, 5400.00, 0.00, 'Net 30 days', 'Cloud monitoring and optimization', 'medium', 'EUR', 1, 'Payment is due within 30 days of invoice date. Late payments may incur additional charges.', '2024-02-15 09:30:00', '2024-02-15 09:30:00'),
    ('inv-0001-0001-0001-0001-000000000010', '123e4567-e89b-12d3-a456-426614174000', '11111111-1111-1111-1111-111111111115', 'INV-2024-010', '2024-02-20', '2024-03-20', 'sent', 6000.00, 1200.00, 7200.00, 0.00, 'Net 30 days', 'Financial compliance audit', 'high', 'EUR', 1, 'Payment is due within 30 days of invoice date. Late payments may incur additional charges.', '2024-02-20 11:45:00', '2024-02-20 11:45:00');

-- Add items for the additional invoices
INSERT INTO invoice_items (id, invoice_id, description, quantity, unit_price, vat_rate, line_total, sort_order, created_at)
VALUES 
    ('item-0001-0001-0001-0001-000000000034', 'inv-0001-0001-0001-0001-000000000009', 'Cloud monitoring setup', 1, 2000.00, 20, 2400.00, 1, '2024-02-15 09:30:00'),
    ('item-0001-0001-0001-0001-000000000035', 'inv-0001-0001-0001-0001-000000000009', 'Performance optimization', 1, 1500.00, 20, 1800.00, 2, '2024-02-15 09:30:00'),
    ('item-0001-0001-0001-0001-000000000036', 'inv-0001-0001-0001-0001-000000000009', 'Security hardening', 1, 1000.00, 20, 1200.00, 3, '2024-02-15 09:30:00'),
    ('item-0001-0001-0001-0001-000000000037', 'inv-0001-0001-0001-0001-000000000010', 'Compliance assessment', 1, 3000.00, 20, 3600.00, 1, '2024-02-20 11:45:00'),
    ('item-0001-0001-0001-0001-000000000038', 'inv-0001-0001-0001-0001-000000000010', 'Risk analysis and reporting', 1, 2000.00, 20, 2400.00, 2, '2024-02-20 11:45:00'),
    ('item-0001-0001-0001-0001-000000000039', 'inv-0001-0001-0001-0001-000000000010', 'Remediation recommendations', 1, 1000.00, 20, 1200.00, 3, '2024-02-20 11:45:00');

-- Add tags for the additional invoices
INSERT INTO invoice_tags (invoice_id, tag)
VALUES 
    ('inv-0001-0001-0001-0001-000000000009', 'cloud'),
    ('inv-0001-0001-0001-0001-000000000009', 'optimization'),
    ('inv-0001-0001-0001-0001-000000000010', 'compliance'),
    ('inv-0001-0001-0001-0001-000000000010', 'audit'),
    ('inv-0001-0001-0001-0001-000000000010', 'fintech');

-- Create a summary comment
COMMENT ON TABLE invoices IS 'Invoice data seeded for BizSecurePortal business (ID: 123e4567-e89b-12d3-a456-426614174000) with comprehensive test data including various statuses, priorities, and payment scenarios';


