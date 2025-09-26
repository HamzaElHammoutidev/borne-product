-- Add missing indexes and constraints for better performance and data integrity
-- This migration adds indexes that were missing from previous migrations

-- Add missing indexes for users table
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
CREATE INDEX IF NOT EXISTS idx_users_business_id ON users(business_id);

-- Add missing indexes for businesses table
CREATE INDEX IF NOT EXISTS idx_businesses_owner_id ON businesses(owner_id);
CREATE INDEX IF NOT EXISTS idx_businesses_business_name ON businesses(business_name);

-- Add missing indexes for clients table
CREATE INDEX IF NOT EXISTS idx_clients_email ON clients(email);
CREATE INDEX IF NOT EXISTS idx_clients_phone ON clients(phone);
CREATE INDEX IF NOT EXISTS idx_clients_ice ON clients(ice);
CREATE INDEX IF NOT EXISTS idx_clients_rc ON clients(rc);

-- Add missing indexes for product_categories table
CREATE INDEX IF NOT EXISTS idx_product_categories_business_id ON product_categories(business_id);
CREATE INDEX IF NOT EXISTS idx_product_categories_name ON product_categories(name);

-- Add missing indexes for products table
CREATE INDEX IF NOT EXISTS idx_products_business_id ON products(business_id);
CREATE INDEX IF NOT EXISTS idx_products_category_id ON products(category_id);
CREATE INDEX IF NOT EXISTS idx_products_name ON products(name);
CREATE INDEX IF NOT EXISTS idx_products_is_active ON products(is_active);

-- Add missing indexes for quotes table
CREATE INDEX IF NOT EXISTS idx_quotes_business_id ON quotes(business_id);
CREATE INDEX IF NOT EXISTS idx_quotes_client_id ON quotes(client_id);
CREATE INDEX IF NOT EXISTS idx_quotes_quote_number ON quotes(quote_number);
CREATE INDEX IF NOT EXISTS idx_quotes_status ON quotes(status);
CREATE INDEX IF NOT EXISTS idx_quotes_issue_date ON quotes(issue_date);

-- Add missing indexes for quote_items table
CREATE INDEX IF NOT EXISTS idx_quote_items_quote_id ON quote_items(quote_id);
CREATE INDEX IF NOT EXISTS idx_quote_items_product_id ON quote_items(product_id);

-- Add missing indexes for invoices table
CREATE INDEX IF NOT EXISTS idx_invoices_business_id ON invoices(business_id);
CREATE INDEX IF NOT EXISTS idx_invoices_client_id ON invoices(client_id);
CREATE INDEX IF NOT EXISTS idx_invoices_quote_id ON invoices(quote_id);
CREATE INDEX IF NOT EXISTS idx_invoices_invoice_number ON invoices(invoice_number);
CREATE INDEX IF NOT EXISTS idx_invoices_status ON invoices(status);
CREATE INDEX IF NOT EXISTS idx_invoices_issue_date ON invoices(issue_date);
CREATE INDEX IF NOT EXISTS idx_invoices_due_date ON invoices(due_date);

-- Add missing indexes for invoice_items table
CREATE INDEX IF NOT EXISTS idx_invoice_items_invoice_id ON invoice_items(invoice_id);
CREATE INDEX IF NOT EXISTS idx_invoice_items_product_id ON invoice_items(product_id);

-- Add missing indexes for payments table
CREATE INDEX IF NOT EXISTS idx_payments_invoice_id ON payments(invoice_id);
CREATE INDEX IF NOT EXISTS idx_payments_payment_date ON payments(payment_date);

-- Add missing indexes for numbering_sequences table
CREATE INDEX IF NOT EXISTS idx_numbering_sequences_business_id ON numbering_sequences(business_id);
CREATE INDEX IF NOT EXISTS idx_numbering_sequences_sequence_type ON numbering_sequences(sequence_type);

-- Add missing indexes for business_settings table
CREATE INDEX IF NOT EXISTS idx_business_settings_business_id ON business_settings(business_id);

-- Add composite indexes for common queries
CREATE INDEX IF NOT EXISTS idx_quotes_business_status ON quotes(business_id, status);
CREATE INDEX IF NOT EXISTS idx_invoices_business_status ON invoices(business_id, status);
CREATE INDEX IF NOT EXISTS idx_products_business_active ON products(business_id, is_active);
CREATE INDEX IF NOT EXISTS idx_clients_business_name ON clients(business_id, name);

-- Add comments to document the indexes
COMMENT ON INDEX idx_users_email IS 'Index for fast user lookup by email';
COMMENT ON INDEX idx_businesses_owner_id IS 'Index for fast business lookup by owner';
COMMENT ON INDEX idx_products_business_active IS 'Composite index for active products by business';
COMMENT ON INDEX idx_quotes_business_status IS 'Composite index for quotes by business and status';
COMMENT ON INDEX idx_invoices_business_status IS 'Composite index for invoices by business and status';
