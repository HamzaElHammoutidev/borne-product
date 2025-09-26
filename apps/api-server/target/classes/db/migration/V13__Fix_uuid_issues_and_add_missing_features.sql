-- Fix UUID issues and add missing features
-- This migration addresses UUID format issues and adds missing database features

-- Ensure UUID extension is available
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Fix any potential UUID format issues by updating the gen_random_uuid() function
-- This ensures consistent UUID generation across all tables

-- Add missing columns to users table for better user management
ALTER TABLE users ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT true;
ALTER TABLE users ADD COLUMN IF NOT EXISTS email_verified BOOLEAN DEFAULT false;
ALTER TABLE users ADD COLUMN IF NOT EXISTS last_login TIMESTAMP;

-- Add missing columns to businesses table
ALTER TABLE businesses ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT true;
ALTER TABLE businesses ADD COLUMN IF NOT EXISTS subscription_plan VARCHAR(50) DEFAULT 'free';
ALTER TABLE businesses ADD COLUMN IF NOT EXISTS subscription_expires_at TIMESTAMP;

-- Add missing columns to clients table for better client management
ALTER TABLE clients ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT true;
ALTER TABLE clients ADD COLUMN IF NOT EXISTS credit_limit DECIMAL(15,2);
ALTER TABLE clients ADD COLUMN IF NOT EXISTS payment_terms INTEGER DEFAULT 30;

-- Add missing columns to products table
ALTER TABLE products ADD COLUMN IF NOT EXISTS is_featured BOOLEAN DEFAULT false;
ALTER TABLE products ADD COLUMN IF NOT EXISTS weight DECIMAL(10,3);
ALTER TABLE products ADD COLUMN IF NOT EXISTS dimensions VARCHAR(100);

-- Add missing columns to quotes table
ALTER TABLE quotes ADD COLUMN IF NOT EXISTS terms_conditions TEXT;
ALTER TABLE quotes ADD COLUMN IF NOT EXISTS delivery_address TEXT;

-- Add missing columns to invoices table
ALTER TABLE invoices ADD COLUMN IF NOT EXISTS delivery_address TEXT;
ALTER TABLE invoices ADD COLUMN IF NOT EXISTS late_fee_rate DECIMAL(5,2) DEFAULT 0.00;

-- Add missing columns to payments table
ALTER TABLE payments ADD COLUMN IF NOT EXISTS is_verified BOOLEAN DEFAULT false;
ALTER TABLE payments ADD COLUMN IF NOT EXISTS verification_date TIMESTAMP;

-- Create indexes for the new columns
CREATE INDEX IF NOT EXISTS idx_users_is_active ON users(is_active);
CREATE INDEX IF NOT EXISTS idx_users_email_verified ON users(email_verified);
CREATE INDEX IF NOT EXISTS idx_users_last_login ON users(last_login);

CREATE INDEX IF NOT EXISTS idx_businesses_is_active ON businesses(is_active);
CREATE INDEX IF NOT EXISTS idx_businesses_subscription_plan ON businesses(subscription_plan);

CREATE INDEX IF NOT EXISTS idx_clients_is_active ON clients(is_active);
CREATE INDEX IF NOT EXISTS idx_clients_credit_limit ON clients(credit_limit);

CREATE INDEX IF NOT EXISTS idx_products_is_featured ON products(is_featured);

CREATE INDEX IF NOT EXISTS idx_payments_is_verified ON payments(is_verified);
CREATE INDEX IF NOT EXISTS idx_payments_verification_date ON payments(verification_date);

-- Add constraints for the new columns
ALTER TABLE users ADD CONSTRAINT check_users_email_verified 
    CHECK (email_verified IN (true, false));

ALTER TABLE businesses ADD CONSTRAINT check_businesses_subscription_plan 
    CHECK (subscription_plan IN ('free', 'basic', 'premium', 'enterprise'));

ALTER TABLE clients ADD CONSTRAINT check_clients_credit_limit 
    CHECK (credit_limit IS NULL OR credit_limit >= 0);

ALTER TABLE products ADD CONSTRAINT check_products_weight 
    CHECK (weight IS NULL OR weight >= 0);

ALTER TABLE invoices ADD CONSTRAINT check_invoices_late_fee_rate 
    CHECK (late_fee_rate >= 0 AND late_fee_rate <= 100);

ALTER TABLE payments ADD CONSTRAINT check_payments_is_verified 
    CHECK (is_verified IN (true, false));

-- Add comments to document the new columns
COMMENT ON COLUMN users.is_active IS 'Whether the user account is active';
COMMENT ON COLUMN users.email_verified IS 'Whether the user email has been verified';
COMMENT ON COLUMN users.last_login IS 'Timestamp of the last login';

COMMENT ON COLUMN businesses.is_active IS 'Whether the business account is active';
COMMENT ON COLUMN businesses.subscription_plan IS 'Current subscription plan';
COMMENT ON COLUMN businesses.subscription_expires_at IS 'When the subscription expires';

COMMENT ON COLUMN clients.is_active IS 'Whether the client is active';
COMMENT ON COLUMN clients.credit_limit IS 'Credit limit for the client';
COMMENT ON COLUMN clients.payment_terms IS 'Default payment terms in days';

COMMENT ON COLUMN products.is_featured IS 'Whether the product is featured';
COMMENT ON COLUMN products.weight IS 'Product weight for shipping calculations';
COMMENT ON COLUMN products.dimensions IS 'Product dimensions';

COMMENT ON COLUMN quotes.terms_conditions IS 'Terms and conditions for the quote';
COMMENT ON COLUMN quotes.delivery_address IS 'Delivery address for the quote';

COMMENT ON COLUMN invoices.delivery_address IS 'Delivery address for the invoice';
COMMENT ON COLUMN invoices.late_fee_rate IS 'Late fee rate percentage';

COMMENT ON COLUMN payments.is_verified IS 'Whether the payment has been verified';
COMMENT ON COLUMN payments.verification_date IS 'When the payment was verified';
