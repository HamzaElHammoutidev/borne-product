-- ============================================================================
-- Product Seed Data for BizSecure Portal (H2 Compatible with proper UUIDs)
-- ============================================================================

-- First, create a superadmin user without business_id (will be updated later)
-- Password: Password123
MERGE INTO users (id, email, password, name, role, business_id, created_at, updated_at) 
KEY(id) VALUES ('00000001-0000-0000-0000-000000000001', 'superadmin@bizsecure.com', '$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN96UUeP8kJ0RwjXjKvJm', 'Super Admin', 'SUPERADMIN', NULL, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);

-- Create the business
MERGE INTO businesses (id, business_name, address, tax_id, phone, email, owner_id, created_at, updated_at) 
KEY(id) VALUES ('123e4567-e89b-12d3-a456-426614174000', 'BizSecure Portal', '123 Main St', 'TAX123456', '+1-555-0000', 'admin@bizsecure.com', '00000001-0000-0000-0000-000000000001', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);

-- Update superadmin with business_id
UPDATE users SET business_id = '123e4567-e89b-12d3-a456-426614174000' WHERE id = '00000001-0000-0000-0000-000000000001';

-- Create product categories with enhanced fields
MERGE INTO product_categories (id, business_id, name, description, code, parent_id, sort_order, is_active, icon, color, product_count, service_count, created_at, updated_at) 
KEY(id) VALUES ('10000000-0000-0000-0000-000000000001', '123e4567-e89b-12d3-a456-426614174000', 'Electronics', 'Electronic devices and accessories', 'ELEC', NULL, 1, true, 'laptop', '#3B82F6', 4, 0, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);

MERGE INTO product_categories (id, business_id, name, description, code, parent_id, sort_order, is_active, icon, color, product_count, service_count, created_at, updated_at) 
KEY(id) VALUES ('10000000-0000-0000-0000-000000000002', '123e4567-e89b-12d3-a456-426614174000', 'Computers & Laptops', 'Desktop computers and laptops', 'COMP', '10000000-0000-0000-0000-000000000001', 1, true, 'monitor', '#8B5CF6', 3, 0, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);

MERGE INTO product_categories (id, business_id, name, description, code, parent_id, sort_order, is_active, icon, color, product_count, service_count, created_at, updated_at) 
KEY(id) VALUES ('10000000-0000-0000-0000-000000000003', '123e4567-e89b-12d3-a456-426614174000', 'Office Supplies', 'Office essentials and supplies', 'OFFSUP', NULL, 2, true, 'package', '#10B981', 2, 0, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);

MERGE INTO product_categories (id, business_id, name, description, code, parent_id, sort_order, is_active, icon, color, product_count, service_count, created_at, updated_at) 
KEY(id) VALUES ('10000000-0000-0000-0000-000000000004', '123e4567-e89b-12d3-a456-426614174000', 'Office Furniture', 'Office furniture and ergonomic solutions', 'FURN', NULL, 3, true, 'armchair', '#F59E0B', 2, 0, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);

MERGE INTO product_categories (id, business_id, name, description, code, parent_id, sort_order, is_active, icon, color, product_count, service_count, created_at, updated_at) 
KEY(id) VALUES ('10000000-0000-0000-0000-000000000005', '123e4567-e89b-12d3-a456-426614174000', 'Software', 'Software licenses and subscriptions', 'SOFT', NULL, 4, true, 'code', '#EC4899', 1, 0, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);

MERGE INTO product_categories (id, business_id, name, description, code, parent_id, sort_order, is_active, icon, color, product_count, service_count, created_at, updated_at) 
KEY(id) VALUES ('10000000-0000-0000-0000-000000000006', '123e4567-e89b-12d3-a456-426614174000', 'Services', 'Professional services and consulting', 'SVC', NULL, 5, true, 'briefcase', '#6366F1', 0, 2, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);

-- Create products (Laptops)
MERGE INTO products (id, business_id, category_id, name, code, description, type, unit_price, vat_rate, cost_price, unit, stock_quantity, stock_alert_threshold, is_active, created_at, updated_at) 
KEY(id) VALUES ('20000000-0000-0000-0000-000000000001', '123e4567-e89b-12d3-a456-426614174000', '10000000-0000-0000-0000-000000000002', 'Dell Latitude 5420', 'DELL-LAT-5420', 'Business laptop', 'PRODUCT', 1299.99, 20, 1050.00, 'piece', 15, 5, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);

MERGE INTO products (id, business_id, category_id, name, code, description, type, unit_price, vat_rate, cost_price, unit, stock_quantity, stock_alert_threshold, is_active, created_at, updated_at) 
KEY(id) VALUES ('20000000-0000-0000-0000-000000000002', '123e4567-e89b-12d3-a456-426614174000', '10000000-0000-0000-0000-000000000002', 'HP EliteBook 840', 'HP-ELITE-840', 'Business laptop', 'PRODUCT', 999.99, 20, 820.00, 'piece', 12, 5, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);

MERGE INTO products (id, business_id, category_id, name, code, description, type, unit_price, vat_rate, cost_price, unit, stock_quantity, stock_alert_threshold, is_active, created_at, updated_at) 
KEY(id) VALUES ('20000000-0000-0000-0000-000000000003', '123e4567-e89b-12d3-a456-426614174000', '10000000-0000-0000-0000-000000000002', 'MacBook Pro 14', 'APPLE-MBP-14', 'Apple MacBook Pro', 'PRODUCT', 2499.99, 20, 2100.00, 'piece', 8, 3, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);

-- Office Supplies
MERGE INTO products (id, business_id, category_id, name, code, description, type, unit_price, vat_rate, cost_price, unit, stock_quantity, stock_alert_threshold, is_active, created_at, updated_at) 
KEY(id) VALUES ('20000000-0000-0000-0000-000000000010', '123e4567-e89b-12d3-a456-426614174000', '10000000-0000-0000-0000-000000000003', 'HP Printer', 'HP-PRINTER', 'LaserJet Printer', 'PRODUCT', 449.99, 20, 360.00, 'piece', 8, 3, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);

MERGE INTO products (id, business_id, category_id, name, code, description, type, unit_price, vat_rate, cost_price, unit, stock_quantity, stock_alert_threshold, is_active, created_at, updated_at) 
KEY(id) VALUES ('20000000-0000-0000-0000-000000000011', '123e4567-e89b-12d3-a456-426614174000', '10000000-0000-0000-0000-000000000003', 'A4 Paper Box', 'PAPER-A4', 'Premium copy paper', 'PRODUCT', 29.99, 20, 22.00, 'box', 50, 10, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);

-- Office Furniture  
MERGE INTO products (id, business_id, category_id, name, code, description, type, unit_price, vat_rate, cost_price, unit, stock_quantity, stock_alert_threshold, is_active, created_at, updated_at) 
KEY(id) VALUES ('20000000-0000-0000-0000-000000000013', '123e4567-e89b-12d3-a456-426614174000', '10000000-0000-0000-0000-000000000004', 'Ergonomic Chair', 'CHAIR-001', 'Office chair', 'PRODUCT', 299.99, 20, 220.00, 'piece', 12, 5, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);

MERGE INTO products (id, business_id, category_id, name, code, description, type, unit_price, vat_rate, cost_price, unit, stock_quantity, stock_alert_threshold, is_active, created_at, updated_at) 
KEY(id) VALUES ('20000000-0000-0000-0000-000000000014', '123e4567-e89b-12d3-a456-426614174000', '10000000-0000-0000-0000-000000000004', 'Standing Desk', 'DESK-001', 'Electric standing desk', 'PRODUCT', 599.99, 20, 450.00, 'piece', 8, 3, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);

-- Software
MERGE INTO products (id, business_id, category_id, name, code, description, type, unit_price, vat_rate, cost_price, unit, stock_quantity, stock_alert_threshold, is_active, created_at, updated_at) 
KEY(id) VALUES ('20000000-0000-0000-0000-000000000016', '123e4567-e89b-12d3-a456-426614174000', '10000000-0000-0000-0000-000000000005', 'Microsoft 365', 'MS365', 'Annual subscription', 'PRODUCT', 149.99, 20, 120.00, 'license', 100, 20, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);

-- Services
MERGE INTO products (id, business_id, category_id, name, code, description, type, unit_price, vat_rate, cost_price, unit, stock_quantity, stock_alert_threshold, is_active, created_at, updated_at) 
KEY(id) VALUES ('20000000-0000-0000-0000-000000000019', '123e4567-e89b-12d3-a456-426614174000', '10000000-0000-0000-0000-000000000006', 'IT Consultation', 'SVC-IT', 'IT consulting service', 'SERVICE', 150.00, 20, 0.00, 'hour', 0, 0, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);

MERGE INTO products (id, business_id, category_id, name, code, description, type, unit_price, vat_rate, cost_price, unit, stock_quantity, stock_alert_threshold, is_active, created_at, updated_at) 
KEY(id) VALUES ('20000000-0000-0000-0000-000000000020', '123e4567-e89b-12d3-a456-426614174000', '10000000-0000-0000-0000-000000000006', 'Software Development', 'SVC-DEV', 'Custom development', 'SERVICE', 200.00, 20, 0.00, 'hour', 0, 0, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);

-- Low stock item
MERGE INTO products (id, business_id, category_id, name, code, description, type, unit_price, vat_rate, cost_price, unit, stock_quantity, stock_alert_threshold, is_active, created_at, updated_at) 
KEY(id) VALUES ('20000000-0000-0000-0000-000000000025', '123e4567-e89b-12d3-a456-426614174000', '10000000-0000-0000-0000-000000000001', 'USB-C Dock', 'DOCK-001', 'Docking station', 'PRODUCT', 189.99, 20, 145.00, 'piece', 3, 10, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);

-- Out of stock
MERGE INTO products (id, business_id, category_id, name, code, description, type, unit_price, vat_rate, cost_price, unit, stock_quantity, stock_alert_threshold, is_active, created_at, updated_at) 
KEY(id) VALUES ('20000000-0000-0000-0000-000000000027', '123e4567-e89b-12d3-a456-426614174000', '10000000-0000-0000-0000-000000000001', 'AirPods Pro', 'AIRPODS-PRO', 'Wireless earbuds', 'PRODUCT', 249.99, 20, 205.00, 'piece', 0, 10, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);

-- ============================================================================
-- Stock Movements Seed Data
-- ============================================================================

-- Initial stock purchases for Dell Latitude
MERGE INTO stock_movements (id, business_id, product_id, movement_type, quantity, previous_quantity, new_quantity, unit_cost, reference, notes, movement_date, user_id, created_at, updated_at)
KEY(id) VALUES ('30000000-0000-0000-0000-000000000001', '123e4567-e89b-12d3-a456-426614174000', '20000000-0000-0000-0000-000000000001', 'PURCHASE', 20, 0, 20, 1050.00, 'PO-2024-001', 'Initial purchase', DATEADD('DAY', -30, CURRENT_TIMESTAMP), '00000001-0000-0000-0000-000000000001', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);

-- Sale of Dell Latitude
MERGE INTO stock_movements (id, business_id, product_id, movement_type, quantity, previous_quantity, new_quantity, unit_cost, reference, notes, movement_date, user_id, created_at, updated_at)
KEY(id) VALUES ('30000000-0000-0000-0000-000000000002', '123e4567-e89b-12d3-a456-426614174000', '20000000-0000-0000-0000-000000000001', 'SALE', 5, 20, 15, NULL, 'INV-2024-001', 'Corporate order', DATEADD('DAY', -15, CURRENT_TIMESTAMP), '00000001-0000-0000-0000-000000000001', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);

-- Initial stock for HP EliteBook
MERGE INTO stock_movements (id, business_id, product_id, movement_type, quantity, previous_quantity, new_quantity, unit_cost, reference, notes, movement_date, user_id, created_at, updated_at)
KEY(id) VALUES ('30000000-0000-0000-0000-000000000003', '123e4567-e89b-12d3-a456-426614174000', '20000000-0000-0000-0000-000000000002', 'PURCHASE', 15, 0, 15, 820.00, 'PO-2024-002', 'Initial stock', DATEADD('DAY', -28, CURRENT_TIMESTAMP), '00000001-0000-0000-0000-000000000001', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);

-- Sale of HP EliteBook
MERGE INTO stock_movements (id, business_id, product_id, movement_type, quantity, previous_quantity, new_quantity, unit_cost, reference, notes, movement_date, user_id, created_at, updated_at)
KEY(id) VALUES ('30000000-0000-0000-0000-000000000004', '123e4567-e89b-12d3-a456-426614174000', '20000000-0000-0000-0000-000000000002', 'SALE', 3, 15, 12, NULL, 'INV-2024-002', 'Regular order', DATEADD('DAY', -10, CURRENT_TIMESTAMP), '00000001-0000-0000-0000-000000000001', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);

-- Initial stock for MacBook Pro
MERGE INTO stock_movements (id, business_id, product_id, movement_type, quantity, previous_quantity, new_quantity, unit_cost, reference, notes, movement_date, user_id, created_at, updated_at)
KEY(id) VALUES ('30000000-0000-0000-0000-000000000005', '123e4567-e89b-12d3-a456-426614174000', '20000000-0000-0000-0000-000000000003', 'PURCHASE', 10, 0, 10, 2100.00, 'PO-2024-003', 'Premium laptops', DATEADD('DAY', -25, CURRENT_TIMESTAMP), '00000001-0000-0000-0000-000000000001', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);

-- Sale of MacBook Pro
MERGE INTO stock_movements (id, business_id, product_id, movement_type, quantity, previous_quantity, new_quantity, unit_cost, reference, notes, movement_date, user_id, created_at, updated_at)
KEY(id) VALUES ('30000000-0000-0000-0000-000000000006', '123e4567-e89b-12d3-a456-426614174000', '20000000-0000-0000-0000-000000000003', 'SALE', 2, 10, 8, NULL, 'INV-2024-003', 'Executive order', DATEADD('DAY', -12, CURRENT_TIMESTAMP), '00000001-0000-0000-0000-000000000001', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);

-- A4 Paper - bulk purchase
MERGE INTO stock_movements (id, business_id, product_id, movement_type, quantity, previous_quantity, new_quantity, unit_cost, reference, notes, movement_date, user_id, created_at, updated_at)
KEY(id) VALUES ('30000000-0000-0000-0000-000000000007', '123e4567-e89b-12d3-a456-426614174000', '20000000-0000-0000-0000-000000000011', 'PURCHASE', 100, 0, 100, 22.00, 'PO-2024-004', 'Bulk office supplies', DATEADD('DAY', -20, CURRENT_TIMESTAMP), '00000001-0000-0000-0000-000000000001', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);

-- A4 Paper - multiple sales
MERGE INTO stock_movements (id, business_id, product_id, movement_type, quantity, previous_quantity, new_quantity, unit_cost, reference, notes, movement_date, user_id, created_at, updated_at)
KEY(id) VALUES ('30000000-0000-0000-0000-000000000008', '123e4567-e89b-12d3-a456-426614174000', '20000000-0000-0000-0000-000000000011', 'SALE', 50, 100, 50, NULL, 'Multiple', 'Various orders', DATEADD('DAY', -5, CURRENT_TIMESTAMP), '00000001-0000-0000-0000-000000000001', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);

-- USB-C Dock - low stock scenario
MERGE INTO stock_movements (id, business_id, product_id, movement_type, quantity, previous_quantity, new_quantity, unit_cost, reference, notes, movement_date, user_id, created_at, updated_at)
KEY(id) VALUES ('30000000-0000-0000-0000-000000000009', '123e4567-e89b-12d3-a456-426614174000', '20000000-0000-0000-0000-000000000025', 'PURCHASE', 10, 0, 10, 145.00, 'PO-2024-005', 'Accessories', DATEADD('DAY', -18, CURRENT_TIMESTAMP), '00000001-0000-0000-0000-000000000001', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);

MERGE INTO stock_movements (id, business_id, product_id, movement_type, quantity, previous_quantity, new_quantity, unit_cost, reference, notes, movement_date, user_id, created_at, updated_at)
KEY(id) VALUES ('30000000-0000-0000-0000-000000000010', '123e4567-e89b-12d3-a456-426614174000', '20000000-0000-0000-0000-000000000025', 'SALE', 7, 10, 3, NULL, 'Various', 'Sold with laptops', DATEADD('DAY', -3, CURRENT_TIMESTAMP), '00000001-0000-0000-0000-000000000001', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);

-- Stock adjustment example
MERGE INTO stock_movements (id, business_id, product_id, movement_type, quantity, previous_quantity, new_quantity, unit_cost, reference, notes, movement_date, user_id, created_at, updated_at)
KEY(id) VALUES ('30000000-0000-0000-0000-000000000011', '123e4567-e89b-12d3-a456-426614174000', '20000000-0000-0000-0000-000000000013', 'ADJUSTMENT', 2, 10, 12, NULL, 'ADJ-001', 'Inventory correction after audit', DATEADD('DAY', -7, CURRENT_TIMESTAMP), '00000001-0000-0000-0000-000000000001', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);
