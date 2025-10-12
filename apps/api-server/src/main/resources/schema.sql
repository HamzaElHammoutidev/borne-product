-- ============================================================================
-- BizSecure Portal - Comprehensive Database Schema
-- ============================================================================
-- Production-Ready Enterprise Invoice Management System
-- Database: PostgreSQL (compatible with H2 for development)
-- Version: 1.0
-- Generated: Based on Frontend & Backend Implementation Analysis
-- ============================================================================

-- ============================================================================
-- CORE TABLES
-- ============================================================================

-- Users Table
-- Stores all system users with role-based access control
CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    name VARCHAR(255) NOT NULL,
    role VARCHAR(50) NOT NULL DEFAULT 'USER',
    business_id UUID,
    last_login TIMESTAMP,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    email_verified BOOLEAN NOT NULL DEFAULT FALSE,
    phone VARCHAR(20),
    profile_picture VARCHAR(500),
    preferences JSONB,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    
    CONSTRAINT chk_user_role CHECK (role IN ('SUPERADMIN', 'ADMIN', 'USER', 'MANAGER', 'ACCOUNTANT', 'STOCK_MANAGER', 'VIEWER')),
    CONSTRAINT chk_email_format CHECK (email ~* '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}$')
);

CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_business_id ON users(business_id);
CREATE INDEX idx_users_role ON users(role);
CREATE INDEX idx_users_active ON users(is_active) WHERE is_active = TRUE;

COMMENT ON TABLE users IS 'System users with role-based access control';
COMMENT ON COLUMN users.role IS 'User role: SUPERADMIN, ADMIN, USER, MANAGER, ACCOUNTANT, STOCK_MANAGER, VIEWER';
COMMENT ON COLUMN users.preferences IS 'JSON object storing user preferences (theme, language, notifications, etc.)';

-- Password Reset Tokens
CREATE TABLE IF NOT EXISTS password_reset_tokens (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL,
    token VARCHAR(255) NOT NULL UNIQUE,
    expires_at TIMESTAMP NOT NULL,
    used_at TIMESTAMP,
    ip_address VARCHAR(45),
    user_agent TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    
    CONSTRAINT chk_token_not_expired CHECK (expires_at > created_at)
);

CREATE INDEX idx_password_reset_tokens_token ON password_reset_tokens(token);
CREATE INDEX idx_password_reset_tokens_user_id ON password_reset_tokens(user_id);
CREATE INDEX idx_password_reset_tokens_expires_at ON password_reset_tokens(expires_at);

COMMENT ON TABLE password_reset_tokens IS 'Tokens for password reset functionality';

-- ============================================================================
-- BUSINESS & ORGANIZATION TABLES
-- ============================================================================

-- Businesses Table
-- Stores business/company information
CREATE TABLE IF NOT EXISTS businesses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_name VARCHAR(255) NOT NULL,
    address TEXT,
    city VARCHAR(100),
    postal_code VARCHAR(20),
    country VARCHAR(100) DEFAULT 'Morocco',
    tax_id VARCHAR(50),
    phone VARCHAR(20),
    email VARCHAR(255),
    website VARCHAR(255),
    logo VARCHAR(500),
    
    -- Moroccan business identifiers
    ice VARCHAR(50),
    rc VARCHAR(50),
    cnss VARCHAR(50),
    if_field VARCHAR(50),
    patent VARCHAR(50),
    
    -- Business metadata
    owner_id UUID NOT NULL,
    industry VARCHAR(100),
    company_size VARCHAR(50),
    fiscal_year_end INTEGER,
    timezone VARCHAR(50) DEFAULT 'Africa/Casablanca',
    locale VARCHAR(10) DEFAULT 'fr_MA',
    
    -- Status and tracking
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    subscription_status VARCHAR(50) DEFAULT 'ACTIVE',
    subscription_plan VARCHAR(50) DEFAULT 'BASIC',
    subscription_expires_at TIMESTAMP,
    
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    
    CONSTRAINT chk_email_format CHECK (email IS NULL OR email ~* '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}$'),
    CONSTRAINT chk_website_format CHECK (website IS NULL OR website ~* '^https?://'),
    CONSTRAINT chk_subscription_status CHECK (subscription_status IN ('ACTIVE', 'TRIAL', 'SUSPENDED', 'CANCELLED', 'EXPIRED')),
    CONSTRAINT chk_subscription_plan CHECK (subscription_plan IN ('BASIC', 'PROFESSIONAL', 'ENTERPRISE', 'CUSTOM'))
);

CREATE INDEX idx_businesses_owner_id ON businesses(owner_id);
CREATE INDEX idx_businesses_ice ON businesses(ice);
CREATE INDEX idx_businesses_active ON businesses(is_active) WHERE is_active = TRUE;
CREATE INDEX idx_businesses_subscription_status ON businesses(subscription_status);

COMMENT ON TABLE businesses IS 'Business/company information with Moroccan compliance fields';
COMMENT ON COLUMN businesses.ice IS 'Identifiant Commun de l''Entreprise (Moroccan Tax ID)';
COMMENT ON COLUMN businesses.rc IS 'Registre de Commerce (Commercial Register)';
COMMENT ON COLUMN businesses.cnss IS 'Caisse Nationale de Sécurité Sociale (Social Security)';
COMMENT ON COLUMN businesses.if_field IS 'Identifiant Fiscal (Tax Identifier)';
COMMENT ON COLUMN businesses.patent IS 'Patent/License number';

-- Business Settings Table
-- Stores configurable business settings
CREATE TABLE IF NOT EXISTS business_settings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID NOT NULL UNIQUE,
    
    -- Tax and currency settings
    default_vat_rate INTEGER NOT NULL DEFAULT 20,
    default_currency VARCHAR(10) NOT NULL DEFAULT 'MAD',
    secondary_currency VARCHAR(10),
    
    -- Document settings
    quote_validity_days INTEGER NOT NULL DEFAULT 30,
    invoice_payment_terms INTEGER NOT NULL DEFAULT 30,
    invoice_due_days INTEGER,
    
    -- Email and communication
    email_signature TEXT,
    footer_text TEXT,
    email_from_name VARCHAR(255),
    email_from_address VARCHAR(255),
    
    -- Invoice customization
    invoice_logo_position VARCHAR(20) DEFAULT 'top-left',
    invoice_template VARCHAR(50) DEFAULT 'standard',
    show_tax_breakdown BOOLEAN DEFAULT TRUE,
    show_payment_instructions BOOLEAN DEFAULT TRUE,
    payment_instructions TEXT,
    
    -- Notification settings
    enable_payment_reminders BOOLEAN DEFAULT TRUE,
    reminder_days_before_due INTEGER DEFAULT 3,
    reminder_days_after_due INTEGER[] DEFAULT ARRAY[1, 7, 15, 30],
    enable_overdue_notifications BOOLEAN DEFAULT TRUE,
    enable_low_stock_alerts BOOLEAN DEFAULT TRUE,
    stock_alert_threshold INTEGER DEFAULT 10,
    
    -- Numbering preferences
    reset_numbering_annually BOOLEAN DEFAULT TRUE,
    use_fiscal_year BOOLEAN DEFAULT FALSE,
    
    -- Feature flags
    enable_multi_currency BOOLEAN DEFAULT FALSE,
    enable_partial_payments BOOLEAN DEFAULT TRUE,
    enable_recurring_invoices BOOLEAN DEFAULT FALSE,
    enable_expense_tracking BOOLEAN DEFAULT FALSE,
    enable_time_tracking BOOLEAN DEFAULT FALSE,
    
    -- Locale and format
    date_format VARCHAR(20) DEFAULT 'dd/MM/yyyy',
    time_format VARCHAR(20) DEFAULT 'HH:mm',
    number_format VARCHAR(20) DEFAULT '#,##0.00',
    
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    
    CONSTRAINT chk_vat_rate CHECK (default_vat_rate >= 0 AND default_vat_rate <= 100),
    CONSTRAINT chk_quote_validity CHECK (quote_validity_days >= 1),
    CONSTRAINT chk_payment_terms CHECK (invoice_payment_terms >= 1),
    CONSTRAINT chk_invoice_logo_position CHECK (invoice_logo_position IN ('top-left', 'top-center', 'top-right')),
    CONSTRAINT chk_invoice_template CHECK (invoice_template IN ('standard', 'modern', 'classic', 'minimal'))
);

CREATE INDEX idx_business_settings_business_id ON business_settings(business_id);

COMMENT ON TABLE business_settings IS 'Configurable settings per business';
COMMENT ON COLUMN business_settings.reminder_days_after_due IS 'Array of days after due date to send reminders (e.g., [1,7,15,30])';

-- ============================================================================
-- CLIENT MANAGEMENT TABLES
-- ============================================================================

-- Clients Table
-- Stores customer/client information with encryption support
CREATE TABLE IF NOT EXISTS clients (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID NOT NULL,
    
    -- Basic information (encrypted fields)
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255),
    phone VARCHAR(20),
    address TEXT,
    city VARCHAR(100),
    postal_code VARCHAR(20),
    country VARCHAR(100),
    
    -- Moroccan business identifiers (encrypted)
    ice VARCHAR(50),
    rc VARCHAR(50),
    
    -- Additional fields
    contact_person VARCHAR(255),
    website VARCHAR(255),
    tax_exempt BOOLEAN DEFAULT FALSE,
    payment_terms INTEGER,
    credit_limit DECIMAL(15, 2),
    
    -- Client categorization
    client_type VARCHAR(50) DEFAULT 'INDIVIDUAL',
    industry VARCHAR(100),
    tags TEXT[],
    notes TEXT,
    
    -- Encryption metadata
    is_encrypted BOOLEAN DEFAULT FALSE,
    encryption_version VARCHAR(20),
    
    -- Status and tracking
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    last_invoice_date DATE,
    total_invoiced DECIMAL(15, 2) DEFAULT 0,
    total_paid DECIMAL(15, 2) DEFAULT 0,
    outstanding_balance DECIMAL(15, 2) DEFAULT 0,
    
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by UUID,
    updated_by UUID,
    
    CONSTRAINT chk_client_type CHECK (client_type IN ('INDIVIDUAL', 'COMPANY', 'GOVERNMENT', 'NGO', 'OTHER')),
    CONSTRAINT chk_email_format CHECK (email IS NULL OR email ~* '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}$')
);

CREATE INDEX idx_clients_business_id ON clients(business_id);
CREATE INDEX idx_clients_email ON clients(email);
CREATE INDEX idx_clients_ice ON clients(ice);
CREATE INDEX idx_clients_active ON clients(is_active) WHERE is_active = TRUE;
CREATE INDEX idx_clients_name_trgm ON clients USING gin(name gin_trgm_ops);
CREATE INDEX idx_clients_tags ON clients USING gin(tags);

COMMENT ON TABLE clients IS 'Customer/client information with encryption support for sensitive data';
COMMENT ON COLUMN clients.is_encrypted IS 'Indicates if sensitive fields are encrypted';
COMMENT ON COLUMN clients.encryption_version IS 'Version of encryption algorithm used';

-- ============================================================================
-- PRODUCT & INVENTORY TABLES
-- ============================================================================

-- Product Categories Table
CREATE TABLE IF NOT EXISTS product_categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID NOT NULL,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    parent_category_id UUID,
    sort_order INTEGER DEFAULT 0,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    icon VARCHAR(100),
    color VARCHAR(20),
    
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    
    CONSTRAINT uq_category_name_per_business UNIQUE(business_id, name)
);

CREATE INDEX idx_product_categories_business_id ON product_categories(business_id);
CREATE INDEX idx_product_categories_parent ON product_categories(parent_category_id);
CREATE INDEX idx_product_categories_active ON product_categories(is_active) WHERE is_active = TRUE;

COMMENT ON TABLE product_categories IS 'Product categorization with hierarchical support';

-- Products Table
-- Stores products and services
CREATE TABLE IF NOT EXISTS products (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID NOT NULL,
    category_id UUID,
    
    -- Basic product information
    name VARCHAR(255) NOT NULL,
    code VARCHAR(100),
    description TEXT,
    type VARCHAR(20) NOT NULL DEFAULT 'PRODUCT',
    
    -- Pricing
    unit_price DECIMAL(10, 2) NOT NULL,
    cost_price DECIMAL(10, 2),
    currency VARCHAR(10) DEFAULT 'MAD',
    vat_rate INTEGER NOT NULL DEFAULT 20,
    
    -- Unit of measurement
    unit VARCHAR(50) DEFAULT 'piece',
    
    -- Inventory management (for products only)
    track_inventory BOOLEAN DEFAULT TRUE,
    stock_quantity INTEGER DEFAULT 0,
    stock_alert_threshold INTEGER,
    minimum_stock_level INTEGER DEFAULT 0,
    maximum_stock_level INTEGER,
    reorder_point INTEGER,
    reorder_quantity INTEGER,
    
    -- Product attributes
    sku VARCHAR(100),
    barcode VARCHAR(100),
    brand VARCHAR(100),
    model VARCHAR(100),
    weight DECIMAL(10, 3),
    weight_unit VARCHAR(20),
    dimensions VARCHAR(100),
    
    -- Additional fields
    supplier_id UUID,
    supplier_ref VARCHAR(100),
    lead_time_days INTEGER,
    warranty_period INTEGER,
    warranty_unit VARCHAR(20),
    
    -- Product status
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    is_featured BOOLEAN DEFAULT FALSE,
    is_taxable BOOLEAN DEFAULT TRUE,
    allow_backorder BOOLEAN DEFAULT FALSE,
    allow_negative_stock BOOLEAN DEFAULT FALSE,
    
    -- SEO and media
    image_url VARCHAR(500),
    images TEXT[],
    tags TEXT[],
    
    -- Metadata
    last_purchased_date DATE,
    last_sold_date DATE,
    total_sold_quantity INTEGER DEFAULT 0,
    total_purchased_quantity INTEGER DEFAULT 0,
    
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by UUID,
    updated_by UUID,
    
    CONSTRAINT chk_product_type CHECK (type IN ('PRODUCT', 'SERVICE', 'BUNDLE', 'DIGITAL')),
    CONSTRAINT chk_unit_price CHECK (unit_price >= 0),
    CONSTRAINT chk_cost_price CHECK (cost_price IS NULL OR cost_price >= 0),
    CONSTRAINT chk_vat_rate CHECK (vat_rate >= 0 AND vat_rate <= 100),
    CONSTRAINT chk_stock_quantity CHECK (stock_quantity >= -999999),
    CONSTRAINT uq_product_code_per_business UNIQUE(business_id, code),
    CONSTRAINT uq_product_sku_per_business UNIQUE(business_id, sku)
);

CREATE INDEX idx_products_business_id ON products(business_id);
CREATE INDEX idx_products_category_id ON products(category_id);
CREATE INDEX idx_products_code ON products(code);
CREATE INDEX idx_products_sku ON products(sku);
CREATE INDEX idx_products_barcode ON products(barcode);
CREATE INDEX idx_products_type ON products(type);
CREATE INDEX idx_products_active ON products(is_active) WHERE is_active = TRUE;
CREATE INDEX idx_products_name_trgm ON products USING gin(name gin_trgm_ops);
CREATE INDEX idx_products_tags ON products USING gin(tags);
CREATE INDEX idx_products_low_stock ON products(stock_quantity) WHERE track_inventory = TRUE AND stock_quantity < stock_alert_threshold;

COMMENT ON TABLE products IS 'Products and services catalog with comprehensive inventory management';
COMMENT ON COLUMN products.type IS 'PRODUCT: physical item, SERVICE: service, BUNDLE: product bundle, DIGITAL: digital product';
COMMENT ON COLUMN products.allow_negative_stock IS 'Allow selling when stock is negative (backorders)';

-- Stock Movements Table
-- Tracks all inventory movements
CREATE TABLE IF NOT EXISTS stock_movements (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID NOT NULL,
    item_id UUID NOT NULL,  -- Changed from product_id to item_id to reference inventory_items
    
    -- Movement details
    movement_type VARCHAR(50) NOT NULL,
    quantity DECIMAL(10, 3) NOT NULL,
    unit_cost DECIMAL(10, 2),
    
    -- Stock levels
    previous_quantity DECIMAL(10, 3),
    new_quantity DECIMAL(10, 3),
    
    -- Reference information
    reference VARCHAR(255),
    document_type VARCHAR(50),
    document_id UUID,
    notes TEXT,
    
    -- Location tracking (optional)
    from_location VARCHAR(100),
    to_location VARCHAR(100),
    warehouse_id UUID,
    
    -- Audit trail
    movement_date TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    user_id UUID NOT NULL,
    
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    
    CONSTRAINT chk_movement_type CHECK (movement_type IN (
        'PURCHASE', 'SALE', 'RETURN_CUSTOMER', 'RETURN_SUPPLIER', 
        'ADJUSTMENT', 'TRANSFER', 'PRODUCTION', 'CONSUMPTION', 
        'DAMAGE', 'LOSS', 'FOUND', 'INITIAL_STOCK'
    )),
    CONSTRAINT chk_quantity CHECK (quantity != 0),
    CONSTRAINT chk_document_type CHECK (document_type IS NULL OR document_type IN (
        'INVOICE', 'QUOTE', 'PURCHASE_ORDER', 'DELIVERY_NOTE', 'RETURN_NOTE', 'ADJUSTMENT'
    ))
);

CREATE INDEX idx_stock_movements_business_id ON stock_movements(business_id);
CREATE INDEX idx_stock_movements_item_id ON stock_movements(item_id);  -- Updated from product_id to item_id
CREATE INDEX idx_stock_movements_type ON stock_movements(movement_type);
CREATE INDEX idx_stock_movements_date ON stock_movements(movement_date DESC);
CREATE INDEX idx_stock_movements_document ON stock_movements(document_type, document_id);
CREATE INDEX idx_stock_movements_user_id ON stock_movements(user_id);

COMMENT ON TABLE stock_movements IS 'Complete audit trail of all inventory movements';
COMMENT ON COLUMN stock_movements.movement_type IS 'Type of stock movement: PURCHASE, SALE, RETURN_CUSTOMER, RETURN_SUPPLIER, ADJUSTMENT, etc.';

-- ============================================================================
-- QUOTE MANAGEMENT TABLES
-- ============================================================================

-- Quotes Table
CREATE TABLE IF NOT EXISTS quotes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID NOT NULL,
    client_id UUID NOT NULL,
    
    -- Quote identification
    quote_number VARCHAR(50) NOT NULL,
    title VARCHAR(255),
    
    -- Dates
    issue_date DATE NOT NULL,
    valid_until DATE,
    expires_at DATE,
    accepted_at TIMESTAMP,
    rejected_at TIMESTAMP,
    
    -- Status tracking
    status VARCHAR(20) NOT NULL DEFAULT 'DRAFT',
    previous_status VARCHAR(20),
    status_changed_at TIMESTAMP,
    status_changed_by UUID,
    
    -- Financial details
    subtotal DECIMAL(15, 2) NOT NULL DEFAULT 0,
    total_vat DECIMAL(15, 2) NOT NULL DEFAULT 0,
    discount_amount DECIMAL(15, 2) DEFAULT 0,
    discount_percentage DECIMAL(5, 2) DEFAULT 0,
    total_amount DECIMAL(15, 2) NOT NULL DEFAULT 0,
    currency VARCHAR(10) DEFAULT 'MAD',
    
    -- Terms and conditions
    payment_terms TEXT,
    delivery_terms TEXT,
    notes TEXT,
    terms_and_conditions TEXT,
    internal_notes TEXT,
    
    -- Reference and tracking
    customer_reference VARCHAR(100),
    project_name VARCHAR(255),
    tags TEXT[],
    
    -- Conversion tracking
    converted_to_invoice BOOLEAN DEFAULT FALSE,
    invoice_id UUID,
    converted_at TIMESTAMP,
    
    -- Metadata
    version INTEGER DEFAULT 1,
    is_template BOOLEAN DEFAULT FALSE,
    template_name VARCHAR(255),
    
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by UUID,
    updated_by UUID,
    
    CONSTRAINT chk_quote_status CHECK (status IN ('DRAFT', 'SENT', 'ACCEPTED', 'REJECTED', 'EXPIRED', 'CANCELLED', 'ARCHIVED')),
    CONSTRAINT uq_quote_number_per_business UNIQUE(business_id, quote_number),
    CONSTRAINT chk_discount_percentage CHECK (discount_percentage >= 0 AND discount_percentage <= 100)
);

CREATE INDEX idx_quotes_business_id ON quotes(business_id);
CREATE INDEX idx_quotes_client_id ON quotes(client_id);
CREATE INDEX idx_quotes_quote_number ON quotes(quote_number);
CREATE INDEX idx_quotes_status ON quotes(status);
CREATE INDEX idx_quotes_issue_date ON quotes(issue_date DESC);
CREATE INDEX idx_quotes_valid_until ON quotes(valid_until);
CREATE INDEX idx_quotes_invoice_id ON quotes(invoice_id);
CREATE INDEX idx_quotes_tags ON quotes USING gin(tags);
CREATE INDEX idx_quotes_created_by ON quotes(created_by);

COMMENT ON TABLE quotes IS 'Customer quotes/proposals with comprehensive tracking';
COMMENT ON COLUMN quotes.status IS 'DRAFT, SENT, ACCEPTED, REJECTED, EXPIRED, CANCELLED, ARCHIVED';

-- Quote Items Table
CREATE TABLE IF NOT EXISTS quote_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    quote_id UUID NOT NULL,
    product_id UUID,
    
    -- Item details
    description VARCHAR(500) NOT NULL,
    quantity DECIMAL(10, 3) NOT NULL DEFAULT 1,
    unit_price DECIMAL(10, 2) NOT NULL DEFAULT 0,
    unit VARCHAR(50) DEFAULT 'piece',
    
    -- Tax calculation
    vat_rate INTEGER NOT NULL DEFAULT 20,
    vat_amount DECIMAL(10, 2) NOT NULL DEFAULT 0,
    
    -- Totals
    line_total DECIMAL(15, 2) NOT NULL DEFAULT 0,
    line_total_with_vat DECIMAL(15, 2) NOT NULL DEFAULT 0,
    
    -- Discounts
    discount_amount DECIMAL(10, 2) DEFAULT 0,
    discount_percentage DECIMAL(5, 2) DEFAULT 0,
    
    -- Display
    sort_order INTEGER NOT NULL DEFAULT 0,
    is_optional BOOLEAN DEFAULT FALSE,
    
    -- Additional information
    sku VARCHAR(100),
    notes TEXT,
    
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    
    CONSTRAINT chk_quantity CHECK (quantity > 0),
    CONSTRAINT chk_unit_price CHECK (unit_price >= 0),
    CONSTRAINT chk_vat_rate CHECK (vat_rate >= 0 AND vat_rate <= 100),
    CONSTRAINT chk_discount_percentage CHECK (discount_percentage >= 0 AND discount_percentage <= 100)
);

CREATE INDEX idx_quote_items_quote_id ON quote_items(quote_id);
CREATE INDEX idx_quote_items_product_id ON quote_items(product_id);
CREATE INDEX idx_quote_items_sort_order ON quote_items(sort_order);

COMMENT ON TABLE quote_items IS 'Line items for quotes';

-- ============================================================================
-- INVOICE MANAGEMENT TABLES
-- ============================================================================

-- Invoices Table
CREATE TABLE IF NOT EXISTS invoices (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID NOT NULL,
    client_id UUID NOT NULL,
    quote_id UUID,
    
    -- Invoice identification
    invoice_number VARCHAR(50) NOT NULL,
    title VARCHAR(255),
    
    -- Dates
    issue_date DATE NOT NULL,
    due_date DATE,
    payment_date DATE,
    last_payment_date DATE,
    
    -- Status tracking
    status VARCHAR(20) NOT NULL DEFAULT 'DRAFT',
    previous_status VARCHAR(20),
    status_changed_at TIMESTAMP,
    status_changed_by UUID,
    priority VARCHAR(20) DEFAULT 'MEDIUM',
    
    -- Financial details
    subtotal DECIMAL(15, 2) NOT NULL DEFAULT 0,
    total_vat DECIMAL(15, 2) NOT NULL DEFAULT 0,
    discount_amount DECIMAL(15, 2) DEFAULT 0,
    discount_percentage DECIMAL(5, 2) DEFAULT 0,
    adjustment_amount DECIMAL(15, 2) DEFAULT 0,
    shipping_amount DECIMAL(15, 2) DEFAULT 0,
    total_amount DECIMAL(15, 2) NOT NULL DEFAULT 0,
    currency VARCHAR(10) DEFAULT 'MAD',
    
    -- Payment tracking
    paid_amount DECIMAL(15, 2) NOT NULL DEFAULT 0,
    remaining_amount DECIMAL(15, 2) NOT NULL DEFAULT 0,
    payment_status VARCHAR(20) DEFAULT 'UNPAID',
    
    -- Terms and conditions
    payment_terms TEXT,
    notes TEXT,
    terms_and_conditions TEXT,
    internal_notes TEXT,
    
    -- Reference and tracking
    customer_reference VARCHAR(100),
    purchase_order_number VARCHAR(100),
    project_name VARCHAR(255),
    tags TEXT[],
    
    -- Recurring invoice support
    is_recurring BOOLEAN DEFAULT FALSE,
    recurring_frequency VARCHAR(20),
    recurring_next_date DATE,
    recurring_end_date DATE,
    parent_invoice_id UUID,
    
    -- Metadata
    version INTEGER DEFAULT 1,
    sent_at TIMESTAMP,
    viewed_at TIMESTAMP,
    downloaded_at TIMESTAMP,
    
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by UUID,
    updated_by UUID,
    
    CONSTRAINT chk_invoice_status CHECK (status IN ('DRAFT', 'SENT', 'VIEWED', 'PAID', 'PARTIALLY_PAID', 'OVERDUE', 'CANCELLED', 'ARCHIVED', 'REFUNDED')),
    CONSTRAINT chk_priority CHECK (priority IN ('LOW', 'MEDIUM', 'HIGH', 'URGENT')),
    CONSTRAINT chk_payment_status CHECK (payment_status IN ('UNPAID', 'PARTIALLY_PAID', 'PAID', 'OVERDUE', 'REFUNDED')),
    CONSTRAINT uq_invoice_number_per_business UNIQUE(business_id, invoice_number),
    CONSTRAINT chk_discount_percentage CHECK (discount_percentage >= 0 AND discount_percentage <= 100),
    CONSTRAINT chk_recurring_frequency CHECK (recurring_frequency IS NULL OR recurring_frequency IN ('DAILY', 'WEEKLY', 'MONTHLY', 'QUARTERLY', 'YEARLY'))
);

CREATE INDEX idx_invoices_business_id ON invoices(business_id);
CREATE INDEX idx_invoices_client_id ON invoices(client_id);
CREATE INDEX idx_invoices_quote_id ON invoices(quote_id);
CREATE INDEX idx_invoices_invoice_number ON invoices(invoice_number);
CREATE INDEX idx_invoices_status ON invoices(status);
CREATE INDEX idx_invoices_payment_status ON invoices(payment_status);
CREATE INDEX idx_invoices_issue_date ON invoices(issue_date DESC);
CREATE INDEX idx_invoices_due_date ON invoices(due_date);
CREATE INDEX idx_invoices_priority ON invoices(priority);
CREATE INDEX idx_invoices_tags ON invoices USING gin(tags);
CREATE INDEX idx_invoices_created_by ON invoices(created_by);
CREATE INDEX idx_invoices_recurring ON invoices(is_recurring) WHERE is_recurring = TRUE;
CREATE INDEX idx_invoices_overdue ON invoices(due_date, status) WHERE status NOT IN ('PAID', 'CANCELLED', 'ARCHIVED') AND due_date < CURRENT_DATE;

COMMENT ON TABLE invoices IS 'Customer invoices with comprehensive payment tracking';
COMMENT ON COLUMN invoices.status IS 'DRAFT, SENT, VIEWED, PAID, PARTIALLY_PAID, OVERDUE, CANCELLED, ARCHIVED, REFUNDED';
COMMENT ON COLUMN invoices.payment_status IS 'Current payment status independent of main status';
COMMENT ON COLUMN invoices.priority IS 'Invoice priority level for internal tracking';

-- Invoice Items Table
CREATE TABLE IF NOT EXISTS invoice_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    invoice_id UUID NOT NULL,
    product_id UUID,
    
    -- Item details
    description VARCHAR(500) NOT NULL,
    quantity DECIMAL(10, 3) NOT NULL DEFAULT 1,
    unit_price DECIMAL(10, 2) NOT NULL DEFAULT 0,
    unit VARCHAR(50) DEFAULT 'piece',
    
    -- Tax calculation
    vat_rate INTEGER NOT NULL DEFAULT 20,
    vat_amount DECIMAL(10, 2) NOT NULL DEFAULT 0,
    
    -- Totals
    line_total DECIMAL(15, 2) NOT NULL DEFAULT 0,
    line_total_with_vat DECIMAL(15, 2) NOT NULL DEFAULT 0,
    
    -- Discounts
    discount_amount DECIMAL(10, 2) DEFAULT 0,
    discount_percentage DECIMAL(5, 2) DEFAULT 0,
    
    -- Display
    sort_order INTEGER NOT NULL DEFAULT 0,
    
    -- Additional information
    sku VARCHAR(100),
    notes TEXT,
    
    -- Stock impact tracking
    stock_updated BOOLEAN DEFAULT FALSE,
    stock_movement_id UUID,
    
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    
    CONSTRAINT chk_quantity CHECK (quantity > 0),
    CONSTRAINT chk_unit_price CHECK (unit_price >= 0),
    CONSTRAINT chk_vat_rate CHECK (vat_rate >= 0 AND vat_rate <= 100),
    CONSTRAINT chk_discount_percentage CHECK (discount_percentage >= 0 AND discount_percentage <= 100)
);

CREATE INDEX idx_invoice_items_invoice_id ON invoice_items(invoice_id);
CREATE INDEX idx_invoice_items_product_id ON invoice_items(product_id);
CREATE INDEX idx_invoice_items_sort_order ON invoice_items(sort_order);
CREATE INDEX idx_invoice_items_stock_movement ON invoice_items(stock_movement_id);

COMMENT ON TABLE invoice_items IS 'Line items for invoices with stock tracking';

-- Payments Table
-- Tracks all payments received against invoices
CREATE TABLE IF NOT EXISTS payments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    invoice_id UUID NOT NULL,
    business_id UUID NOT NULL,
    
    -- Payment details
    amount DECIMAL(15, 2) NOT NULL,
    payment_date DATE NOT NULL,
    payment_method VARCHAR(50) NOT NULL DEFAULT 'BANK_TRANSFER',
    
    -- Reference information
    reference VARCHAR(255),
    transaction_id VARCHAR(255),
    check_number VARCHAR(100),
    bank_name VARCHAR(255),
    
    -- Status
    status VARCHAR(20) DEFAULT 'COMPLETED',
    cleared BOOLEAN DEFAULT FALSE,
    cleared_date DATE,
    
    -- Additional information
    notes TEXT,
    receipt_url VARCHAR(500),
    
    -- Audit trail
    recorded_by UUID,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    
    CONSTRAINT chk_amount CHECK (amount > 0),
    CONSTRAINT chk_payment_method CHECK (payment_method IN (
        'BANK_TRANSFER', 'CASH', 'CHECK', 'CREDIT_CARD', 'DEBIT_CARD', 
        'PAYPAL', 'STRIPE', 'MOBILE_MONEY', 'CRYPTOCURRENCY', 'OTHER'
    )),
    CONSTRAINT chk_payment_status CHECK (status IN ('PENDING', 'COMPLETED', 'FAILED', 'CANCELLED', 'REFUNDED'))
);

CREATE INDEX idx_payments_invoice_id ON payments(invoice_id);
CREATE INDEX idx_payments_business_id ON payments(business_id);
CREATE INDEX idx_payments_payment_date ON payments(payment_date DESC);
CREATE INDEX idx_payments_payment_method ON payments(payment_method);
CREATE INDEX idx_payments_status ON payments(status);
CREATE INDEX idx_payments_recorded_by ON payments(recorded_by);

COMMENT ON TABLE payments IS 'Payment records for invoices';
COMMENT ON COLUMN payments.cleared IS 'Indicates if payment has cleared the bank';

-- ============================================================================
-- DOCUMENT NUMBERING SYSTEM
-- ============================================================================

-- Numbering Sequences Table
-- Manages automatic document numbering with enterprise-level features
CREATE TABLE IF NOT EXISTS numbering_sequences (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID NOT NULL,
    
    -- Sequence configuration
    sequence_type VARCHAR(50) NOT NULL,
    prefix VARCHAR(10) DEFAULT '',
    suffix VARCHAR(10) DEFAULT '',
    current_number INTEGER NOT NULL DEFAULT 1,
    seq_length INTEGER NOT NULL DEFAULT 5,
    format_pattern VARCHAR(50) DEFAULT '{prefix}{number:05d}{suffix}',
    
    -- Year-based sequencing
    sequence_year INTEGER NOT NULL,
    annual_reset BOOLEAN NOT NULL DEFAULT TRUE,
    
    -- Assignment mode
    assignment_mode VARCHAR(20) NOT NULL DEFAULT 'ON_ISSUE',
    
    -- Status
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    
    -- Audit
    updated_by UUID,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    
    CONSTRAINT chk_sequence_type CHECK (sequence_type IN ('INVOICE', 'QUOTE', 'CREDIT_NOTE', 'PURCHASE_ORDER', 'DELIVERY_NOTE', 'RECEIPT')),
    CONSTRAINT chk_assignment_mode CHECK (assignment_mode IN ('ON_CREATE', 'ON_ISSUE', 'ON_VALIDATE')),
    CONSTRAINT chk_current_number CHECK (current_number >= 1),
    CONSTRAINT chk_seq_length CHECK (seq_length >= 1 AND seq_length <= 10),
    CONSTRAINT uq_numbering_sequence UNIQUE(business_id, sequence_type, sequence_year, prefix)
);

CREATE INDEX idx_numbering_sequences_business_id ON numbering_sequences(business_id);
CREATE INDEX idx_numbering_sequences_type ON numbering_sequences(sequence_type);
CREATE INDEX idx_numbering_sequences_year ON numbering_sequences(sequence_year);
CREATE INDEX idx_numbering_sequences_active ON numbering_sequences(is_active) WHERE is_active = TRUE;

COMMENT ON TABLE numbering_sequences IS 'Automatic document numbering with year-based reset capability';
COMMENT ON COLUMN numbering_sequences.format_pattern IS 'Pattern for number generation, e.g., {year}-{prefix}-{number:05d}';
COMMENT ON COLUMN numbering_sequences.assignment_mode IS 'When to assign number: ON_CREATE, ON_ISSUE, or ON_VALIDATE';

-- Document Numbers Table
-- Tracks all generated document numbers for audit and gap detection
CREATE TABLE IF NOT EXISTS document_numbers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID NOT NULL,
    sequence_id UUID,
    
    -- Document information
    doc_type VARCHAR(50) NOT NULL,
    doc_year INTEGER NOT NULL,
    prefix VARCHAR(10) NOT NULL,
    seq INTEGER NOT NULL,
    number VARCHAR(50) NOT NULL,
    
    -- Document reference
    document_id UUID,
    document_table VARCHAR(50),
    
    -- Status tracking
    status VARCHAR(20) NOT NULL DEFAULT 'ISSUED',
    issued_at TIMESTAMP NOT NULL,
    issued_by UUID,
    confirmed_at TIMESTAMP,
    confirmed_by UUID,
    cancelled_at TIMESTAMP,
    cancelled_by UUID,
    cancellation_reason TEXT,
    
    -- Metadata
    assignment_mode VARCHAR(20),
    meta JSONB,
    
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    
    CONSTRAINT chk_doc_type CHECK (doc_type IN ('INVOICE', 'QUOTE', 'CREDIT_NOTE', 'PURCHASE_ORDER', 'DELIVERY_NOTE', 'RECEIPT')),
    CONSTRAINT chk_doc_number_status CHECK (status IN ('RESERVED', 'ISSUED', 'CONFIRMED', 'CANCELLED', 'VOIDED')),
    CONSTRAINT uq_document_number UNIQUE(business_id, doc_type, doc_year, prefix, seq)
);

CREATE INDEX idx_document_numbers_business_id ON document_numbers(business_id);
CREATE INDEX idx_document_numbers_sequence_id ON document_numbers(sequence_id);
CREATE INDEX idx_document_numbers_number ON document_numbers(number);
CREATE INDEX idx_document_numbers_document ON document_numbers(document_table, document_id);
CREATE INDEX idx_document_numbers_status ON document_numbers(status);
CREATE INDEX idx_document_numbers_issued_at ON document_numbers(issued_at DESC);

COMMENT ON TABLE document_numbers IS 'Complete audit trail of all generated document numbers';
COMMENT ON COLUMN document_numbers.status IS 'RESERVED: number reserved but not used, ISSUED: number assigned to document, CONFIRMED: document finalized, CANCELLED: number cancelled, VOIDED: document voided';

-- ============================================================================
-- AUDIT & LOGGING TABLES
-- ============================================================================

-- Numbering Audit Table
-- Comprehensive audit trail for numbering operations
CREATE TABLE IF NOT EXISTS numbering_audit (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID NOT NULL,
    
    -- Operation details
    doc_type VARCHAR(50) NOT NULL,
    action VARCHAR(50) NOT NULL,
    sequence_id UUID,
    document_number_id UUID,
    
    -- Change tracking
    payload_before JSONB,
    payload_after JSONB,
    
    -- Actor information
    actor_id UUID NOT NULL,
    actor_role VARCHAR(20),
    ip_address VARCHAR(45),
    user_agent TEXT,
    
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    
    CONSTRAINT chk_doc_type CHECK (doc_type IN ('INVOICE', 'QUOTE', 'CREDIT_NOTE', 'PURCHASE_ORDER', 'DELIVERY_NOTE', 'RECEIPT')),
    CONSTRAINT chk_audit_action CHECK (action IN (
        'SEQUENCE_CREATED', 'SEQUENCE_UPDATED', 'SEQUENCE_RESET', 'SEQUENCE_DEACTIVATED',
        'NUMBER_GENERATED', 'NUMBER_RESERVED', 'NUMBER_CONFIRMED', 'NUMBER_CANCELLED',
        'NUMBER_VOIDED', 'GAP_DETECTED', 'DUPLICATE_DETECTED'
    )),
    CONSTRAINT chk_actor_role CHECK (actor_role IS NULL OR actor_role IN ('SUPERADMIN', 'ADMIN', 'USER', 'SYSTEM'))
);

CREATE INDEX idx_numbering_audit_business_id ON numbering_audit(business_id);
CREATE INDEX idx_numbering_audit_doc_type ON numbering_audit(doc_type);
CREATE INDEX idx_numbering_audit_action ON numbering_audit(action);
CREATE INDEX idx_numbering_audit_actor_id ON numbering_audit(actor_id);
CREATE INDEX idx_numbering_audit_created_at ON numbering_audit(created_at DESC);

COMMENT ON TABLE numbering_audit IS 'Comprehensive audit trail for all numbering system operations';

-- Activity Log Table
-- General system activity logging
CREATE TABLE IF NOT EXISTS activity_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID,
    user_id UUID,
    
    -- Activity details
    action VARCHAR(100) NOT NULL,
    entity_type VARCHAR(50),
    entity_id UUID,
    description TEXT,
    
    -- Change tracking
    changes JSONB,
    old_values JSONB,
    new_values JSONB,
    
    -- Request context
    ip_address VARCHAR(45),
    user_agent TEXT,
    request_method VARCHAR(10),
    request_path VARCHAR(500),
    
    -- Status
    status VARCHAR(20) DEFAULT 'SUCCESS',
    error_message TEXT,
    
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    
    CONSTRAINT chk_entity_type CHECK (entity_type IS NULL OR entity_type IN (
        'USER', 'BUSINESS', 'CLIENT', 'PRODUCT', 'CATEGORY', 
        'QUOTE', 'INVOICE', 'PAYMENT', 'STOCK_MOVEMENT', 'SETTINGS'
    )),
    CONSTRAINT chk_activity_status CHECK (status IN ('SUCCESS', 'FAILED', 'PENDING'))
);

CREATE INDEX idx_activity_logs_business_id ON activity_logs(business_id);
CREATE INDEX idx_activity_logs_user_id ON activity_logs(user_id);
CREATE INDEX idx_activity_logs_entity ON activity_logs(entity_type, entity_id);
CREATE INDEX idx_activity_logs_action ON activity_logs(action);
CREATE INDEX idx_activity_logs_created_at ON activity_logs(created_at DESC);

COMMENT ON TABLE activity_logs IS 'System-wide activity and audit logging';

-- ============================================================================
-- NOTIFICATION & COMMUNICATION TABLES
-- ============================================================================

-- Notifications Table
CREATE TABLE IF NOT EXISTS notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID,
    user_id UUID NOT NULL,
    
    -- Notification content
    type VARCHAR(50) NOT NULL,
    title VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    
    -- Reference
    entity_type VARCHAR(50),
    entity_id UUID,
    
    -- Actions
    action_url VARCHAR(500),
    action_text VARCHAR(100),
    
    -- Status
    is_read BOOLEAN DEFAULT FALSE,
    read_at TIMESTAMP,
    priority VARCHAR(20) DEFAULT 'NORMAL',
    
    -- Metadata
    metadata JSONB,
    
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    expires_at TIMESTAMP,
    
    CONSTRAINT chk_notification_type CHECK (type IN (
        'INVOICE_OVERDUE', 'PAYMENT_RECEIVED', 'QUOTE_ACCEPTED', 'QUOTE_REJECTED',
        'LOW_STOCK', 'STOCK_OUT', 'USER_MENTION', 'SYSTEM_UPDATE', 'REMINDER', 'OTHER'
    )),
    CONSTRAINT chk_priority CHECK (priority IN ('LOW', 'NORMAL', 'HIGH', 'URGENT'))
);

CREATE INDEX idx_notifications_user_id ON notifications(user_id);
CREATE INDEX idx_notifications_business_id ON notifications(business_id);
CREATE INDEX idx_notifications_type ON notifications(type);
CREATE INDEX idx_notifications_unread ON notifications(user_id, is_read) WHERE is_read = FALSE;
CREATE INDEX idx_notifications_entity ON notifications(entity_type, entity_id);
CREATE INDEX idx_notifications_created_at ON notifications(created_at DESC);

COMMENT ON TABLE notifications IS 'User notifications for system events';

-- Email Queue Table
CREATE TABLE IF NOT EXISTS email_queue (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID,
    
    -- Email details
    to_email VARCHAR(255) NOT NULL,
    cc_email VARCHAR(255),
    bcc_email VARCHAR(255),
    from_email VARCHAR(255),
    from_name VARCHAR(255),
    reply_to VARCHAR(255),
    
    -- Content
    subject VARCHAR(500) NOT NULL,
    body_html TEXT,
    body_text TEXT,
    
    -- Template
    template_name VARCHAR(100),
    template_data JSONB,
    
    -- Attachments
    attachments JSONB,
    
    -- Reference
    entity_type VARCHAR(50),
    entity_id UUID,
    
    -- Status
    status VARCHAR(20) DEFAULT 'PENDING',
    priority INTEGER DEFAULT 5,
    attempts INTEGER DEFAULT 0,
    max_attempts INTEGER DEFAULT 3,
    
    -- Scheduling
    scheduled_at TIMESTAMP,
    sent_at TIMESTAMP,
    delivered_at TIMESTAMP,
    opened_at TIMESTAMP,
    clicked_at TIMESTAMP,
    
    -- Error tracking
    last_error TEXT,
    error_details JSONB,
    
    -- External service
    external_id VARCHAR(255),
    external_service VARCHAR(50),
    
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    
    CONSTRAINT chk_email_status CHECK (status IN ('PENDING', 'SENDING', 'SENT', 'DELIVERED', 'FAILED', 'CANCELLED')),
    CONSTRAINT chk_priority CHECK (priority >= 1 AND priority <= 10)
);

CREATE INDEX idx_email_queue_status ON email_queue(status);
CREATE INDEX idx_email_queue_scheduled_at ON email_queue(scheduled_at);
CREATE INDEX idx_email_queue_business_id ON email_queue(business_id);
CREATE INDEX idx_email_queue_entity ON email_queue(entity_type, entity_id);
CREATE INDEX idx_email_queue_to_email ON email_queue(to_email);

COMMENT ON TABLE email_queue IS 'Outgoing email queue with retry logic and tracking';

-- ============================================================================
-- FOREIGN KEY CONSTRAINTS
-- ============================================================================

-- Users
ALTER TABLE users ADD CONSTRAINT fk_users_business 
    FOREIGN KEY (business_id) REFERENCES businesses(id) ON DELETE SET NULL;

ALTER TABLE password_reset_tokens ADD CONSTRAINT fk_password_reset_user 
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;

-- Business
ALTER TABLE businesses ADD CONSTRAINT fk_businesses_owner 
    FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE RESTRICT;

ALTER TABLE business_settings ADD CONSTRAINT fk_business_settings_business 
    FOREIGN KEY (business_id) REFERENCES businesses(id) ON DELETE CASCADE;

-- Clients
ALTER TABLE clients ADD CONSTRAINT fk_clients_business 
    FOREIGN KEY (business_id) REFERENCES businesses(id) ON DELETE CASCADE;

ALTER TABLE clients ADD CONSTRAINT fk_clients_created_by 
    FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL;

ALTER TABLE clients ADD CONSTRAINT fk_clients_updated_by 
    FOREIGN KEY (updated_by) REFERENCES users(id) ON DELETE SET NULL;

-- Products
ALTER TABLE product_categories ADD CONSTRAINT fk_product_categories_business 
    FOREIGN KEY (business_id) REFERENCES businesses(id) ON DELETE CASCADE;

ALTER TABLE product_categories ADD CONSTRAINT fk_product_categories_parent 
    FOREIGN KEY (parent_category_id) REFERENCES product_categories(id) ON DELETE SET NULL;

ALTER TABLE products ADD CONSTRAINT fk_products_business 
    FOREIGN KEY (business_id) REFERENCES businesses(id) ON DELETE CASCADE;

ALTER TABLE products ADD CONSTRAINT fk_products_category 
    FOREIGN KEY (category_id) REFERENCES product_categories(id) ON DELETE SET NULL;

ALTER TABLE products ADD CONSTRAINT fk_products_created_by 
    FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL;

ALTER TABLE products ADD CONSTRAINT fk_products_updated_by 
    FOREIGN KEY (updated_by) REFERENCES users(id) ON DELETE SET NULL;

-- Stock Movements
ALTER TABLE stock_movements ADD CONSTRAINT fk_stock_movements_business 
    FOREIGN KEY (business_id) REFERENCES businesses(id) ON DELETE CASCADE;

ALTER TABLE stock_movements ADD CONSTRAINT fk_stock_movements_inventory_item 
    FOREIGN KEY (item_id) REFERENCES inventory_items(id) ON DELETE CASCADE;  -- Updated from product_id to item_id

ALTER TABLE stock_movements ADD CONSTRAINT fk_stock_movements_user 
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE RESTRICT;

-- Quotes
ALTER TABLE quotes ADD CONSTRAINT fk_quotes_business 
    FOREIGN KEY (business_id) REFERENCES businesses(id) ON DELETE CASCADE;

ALTER TABLE quotes ADD CONSTRAINT fk_quotes_client 
    FOREIGN KEY (client_id) REFERENCES clients(id) ON DELETE RESTRICT;

ALTER TABLE quotes ADD CONSTRAINT fk_quotes_invoice 
    FOREIGN KEY (invoice_id) REFERENCES invoices(id) ON DELETE SET NULL;

ALTER TABLE quotes ADD CONSTRAINT fk_quotes_created_by 
    FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL;

ALTER TABLE quotes ADD CONSTRAINT fk_quotes_updated_by 
    FOREIGN KEY (updated_by) REFERENCES users(id) ON DELETE SET NULL;

ALTER TABLE quotes ADD CONSTRAINT fk_quotes_status_changed_by 
    FOREIGN KEY (status_changed_by) REFERENCES users(id) ON DELETE SET NULL;

ALTER TABLE quote_items ADD CONSTRAINT fk_quote_items_quote 
    FOREIGN KEY (quote_id) REFERENCES quotes(id) ON DELETE CASCADE;

ALTER TABLE quote_items ADD CONSTRAINT fk_quote_items_product 
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE SET NULL;

-- Invoices
ALTER TABLE invoices ADD CONSTRAINT fk_invoices_business 
    FOREIGN KEY (business_id) REFERENCES businesses(id) ON DELETE CASCADE;

ALTER TABLE invoices ADD CONSTRAINT fk_invoices_client 
    FOREIGN KEY (client_id) REFERENCES clients(id) ON DELETE RESTRICT;

ALTER TABLE invoices ADD CONSTRAINT fk_invoices_quote 
    FOREIGN KEY (quote_id) REFERENCES quotes(id) ON DELETE SET NULL;

ALTER TABLE invoices ADD CONSTRAINT fk_invoices_parent 
    FOREIGN KEY (parent_invoice_id) REFERENCES invoices(id) ON DELETE SET NULL;

ALTER TABLE invoices ADD CONSTRAINT fk_invoices_created_by 
    FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL;

ALTER TABLE invoices ADD CONSTRAINT fk_invoices_updated_by 
    FOREIGN KEY (updated_by) REFERENCES users(id) ON DELETE SET NULL;

ALTER TABLE invoices ADD CONSTRAINT fk_invoices_status_changed_by 
    FOREIGN KEY (status_changed_by) REFERENCES users(id) ON DELETE SET NULL;

ALTER TABLE invoice_items ADD CONSTRAINT fk_invoice_items_invoice 
    FOREIGN KEY (invoice_id) REFERENCES invoices(id) ON DELETE CASCADE;

ALTER TABLE invoice_items ADD CONSTRAINT fk_invoice_items_product 
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE SET NULL;

ALTER TABLE invoice_items ADD CONSTRAINT fk_invoice_items_stock_movement 
    FOREIGN KEY (stock_movement_id) REFERENCES stock_movements(id) ON DELETE SET NULL;

-- Payments
ALTER TABLE payments ADD CONSTRAINT fk_payments_invoice 
    FOREIGN KEY (invoice_id) REFERENCES invoices(id) ON DELETE CASCADE;

ALTER TABLE payments ADD CONSTRAINT fk_payments_business 
    FOREIGN KEY (business_id) REFERENCES businesses(id) ON DELETE CASCADE;

ALTER TABLE payments ADD CONSTRAINT fk_payments_recorded_by 
    FOREIGN KEY (recorded_by) REFERENCES users(id) ON DELETE SET NULL;

-- Numbering System
ALTER TABLE numbering_sequences ADD CONSTRAINT fk_numbering_sequences_business 
    FOREIGN KEY (business_id) REFERENCES businesses(id) ON DELETE CASCADE;

ALTER TABLE numbering_sequences ADD CONSTRAINT fk_numbering_sequences_updated_by 
    FOREIGN KEY (updated_by) REFERENCES users(id) ON DELETE SET NULL;

ALTER TABLE document_numbers ADD CONSTRAINT fk_document_numbers_business 
    FOREIGN KEY (business_id) REFERENCES businesses(id) ON DELETE CASCADE;

ALTER TABLE document_numbers ADD CONSTRAINT fk_document_numbers_sequence 
    FOREIGN KEY (sequence_id) REFERENCES numbering_sequences(id) ON DELETE SET NULL;

ALTER TABLE document_numbers ADD CONSTRAINT fk_document_numbers_issued_by 
    FOREIGN KEY (issued_by) REFERENCES users(id) ON DELETE SET NULL;

ALTER TABLE document_numbers ADD CONSTRAINT fk_document_numbers_confirmed_by 
    FOREIGN KEY (confirmed_by) REFERENCES users(id) ON DELETE SET NULL;

ALTER TABLE document_numbers ADD CONSTRAINT fk_document_numbers_cancelled_by 
    FOREIGN KEY (cancelled_by) REFERENCES users(id) ON DELETE SET NULL;

-- Audit and Logs
ALTER TABLE numbering_audit ADD CONSTRAINT fk_numbering_audit_business 
    FOREIGN KEY (business_id) REFERENCES businesses(id) ON DELETE CASCADE;

ALTER TABLE numbering_audit ADD CONSTRAINT fk_numbering_audit_actor 
    FOREIGN KEY (actor_id) REFERENCES users(id) ON DELETE RESTRICT;

ALTER TABLE activity_logs ADD CONSTRAINT fk_activity_logs_business 
    FOREIGN KEY (business_id) REFERENCES businesses(id) ON DELETE CASCADE;

ALTER TABLE activity_logs ADD CONSTRAINT fk_activity_logs_user 
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL;

-- Notifications
ALTER TABLE notifications ADD CONSTRAINT fk_notifications_business 
    FOREIGN KEY (business_id) REFERENCES businesses(id) ON DELETE CASCADE;

ALTER TABLE notifications ADD CONSTRAINT fk_notifications_user 
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;

ALTER TABLE email_queue ADD CONSTRAINT fk_email_queue_business 
    FOREIGN KEY (business_id) REFERENCES businesses(id) ON DELETE SET NULL;

-- ============================================================================
-- TRIGGERS & FUNCTIONS
-- ============================================================================

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Apply updated_at trigger to all relevant tables
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_businesses_updated_at BEFORE UPDATE ON businesses
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_business_settings_updated_at BEFORE UPDATE ON business_settings
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_clients_updated_at BEFORE UPDATE ON clients
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_product_categories_updated_at BEFORE UPDATE ON product_categories
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_products_updated_at BEFORE UPDATE ON products
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_quotes_updated_at BEFORE UPDATE ON quotes
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_quote_items_updated_at BEFORE UPDATE ON quote_items
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_invoices_updated_at BEFORE UPDATE ON invoices
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_invoice_items_updated_at BEFORE UPDATE ON invoice_items
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_payments_updated_at BEFORE UPDATE ON payments
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_numbering_sequences_updated_at BEFORE UPDATE ON numbering_sequences
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_document_numbers_updated_at BEFORE UPDATE ON document_numbers
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_email_queue_updated_at BEFORE UPDATE ON email_queue
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Function to calculate invoice remaining amount
CREATE OR REPLACE FUNCTION calculate_invoice_remaining()
RETURNS TRIGGER AS $$
BEGIN
    NEW.remaining_amount = NEW.total_amount - NEW.paid_amount;
    
    -- Update payment status based on amounts
    IF NEW.paid_amount = 0 THEN
        NEW.payment_status = 'UNPAID';
    ELSIF NEW.paid_amount >= NEW.total_amount THEN
        NEW.payment_status = 'PAID';
    ELSE
        NEW.payment_status = 'PARTIALLY_PAID';
    END IF;
    
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_invoice_remaining BEFORE INSERT OR UPDATE ON invoices
    FOR EACH ROW EXECUTE FUNCTION calculate_invoice_remaining();

-- Function to update client totals
CREATE OR REPLACE FUNCTION update_client_totals()
RETURNS TRIGGER AS $$
BEGIN
    UPDATE clients 
    SET 
        last_invoice_date = (
            SELECT MAX(issue_date) 
            FROM invoices 
            WHERE client_id = COALESCE(NEW.client_id, OLD.client_id)
        ),
        total_invoiced = (
            SELECT COALESCE(SUM(total_amount), 0) 
            FROM invoices 
            WHERE client_id = COALESCE(NEW.client_id, OLD.client_id) 
            AND status NOT IN ('CANCELLED', 'ARCHIVED')
        ),
        total_paid = (
            SELECT COALESCE(SUM(paid_amount), 0) 
            FROM invoices 
            WHERE client_id = COALESCE(NEW.client_id, OLD.client_id) 
            AND status NOT IN ('CANCELLED', 'ARCHIVED')
        ),
        outstanding_balance = (
            SELECT COALESCE(SUM(remaining_amount), 0) 
            FROM invoices 
            WHERE client_id = COALESCE(NEW.client_id, OLD.client_id) 
            AND status NOT IN ('PAID', 'CANCELLED', 'ARCHIVED')
        )
    WHERE id = COALESCE(NEW.client_id, OLD.client_id);
    
    RETURN COALESCE(NEW, OLD);
END;
$$ language 'plpgsql';

CREATE TRIGGER update_client_totals_on_invoice AFTER INSERT OR UPDATE OR DELETE ON invoices
    FOR EACH ROW EXECUTE FUNCTION update_client_totals();

-- Function to update product stock sold totals
CREATE OR REPLACE FUNCTION update_product_sales_stats()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        UPDATE products 
        SET 
            total_sold_quantity = COALESCE(total_sold_quantity, 0) + NEW.quantity,
            last_sold_date = CURRENT_DATE
        WHERE id = NEW.product_id;
    ELSIF TG_OP = 'UPDATE' THEN
        UPDATE products 
        SET 
            total_sold_quantity = COALESCE(total_sold_quantity, 0) - OLD.quantity + NEW.quantity,
            last_sold_date = CURRENT_DATE
        WHERE id = NEW.product_id;
    ELSIF TG_OP = 'DELETE' THEN
        UPDATE products 
        SET 
            total_sold_quantity = COALESCE(total_sold_quantity, 0) - OLD.quantity
        WHERE id = OLD.product_id;
    END IF;
    
    RETURN COALESCE(NEW, OLD);
END;
$$ language 'plpgsql';

CREATE TRIGGER update_product_sales_stats_trigger AFTER INSERT OR UPDATE OR DELETE ON invoice_items
    FOR EACH ROW EXECUTE FUNCTION update_product_sales_stats();

-- ============================================================================
-- VIEWS FOR REPORTING
-- ============================================================================

-- View for overdue invoices
CREATE OR REPLACE VIEW v_overdue_invoices AS
SELECT 
    i.*,
    b.business_name,
    c.name as client_name,
    c.email as client_email,
    (CURRENT_DATE - i.due_date) as days_overdue
FROM invoices i
JOIN businesses b ON i.business_id = b.id
JOIN clients c ON i.client_id = c.id
WHERE i.status NOT IN ('PAID', 'CANCELLED', 'ARCHIVED')
    AND i.due_date < CURRENT_DATE
    AND i.remaining_amount > 0;

COMMENT ON VIEW v_overdue_invoices IS 'All overdue invoices with business and client details';

-- View for low stock products
CREATE OR REPLACE VIEW v_low_stock_products AS
SELECT 
    p.*,
    b.business_name,
    pc.name as category_name
FROM products p
JOIN businesses b ON p.business_id = b.id
LEFT JOIN product_categories pc ON p.category_id = pc.id
WHERE p.is_active = TRUE
    AND p.track_inventory = TRUE
    AND p.stock_quantity <= COALESCE(p.stock_alert_threshold, 0);

COMMENT ON VIEW v_low_stock_products IS 'Products with stock at or below alert threshold';

-- View for recent payments
CREATE OR REPLACE VIEW v_recent_payments AS
SELECT 
    p.*,
    i.invoice_number,
    i.business_id,
    b.business_name,
    c.name as client_name,
    u.name as recorded_by_name
FROM payments p
JOIN invoices i ON p.invoice_id = i.id
JOIN businesses b ON i.business_id = b.id
JOIN clients c ON i.client_id = c.id
LEFT JOIN users u ON p.recorded_by = u.id
WHERE p.payment_date >= CURRENT_DATE - INTERVAL '30 days'
ORDER BY p.payment_date DESC;

COMMENT ON VIEW v_recent_payments IS 'Payments from the last 30 days';

-- View for business dashboard statistics
CREATE OR REPLACE VIEW v_business_stats AS
SELECT 
    b.id as business_id,
    b.business_name,
    -- Invoice statistics
    COUNT(DISTINCT i.id) FILTER (WHERE i.status NOT IN ('CANCELLED', 'ARCHIVED')) as total_invoices,
    COUNT(DISTINCT i.id) FILTER (WHERE i.status = 'DRAFT') as draft_invoices,
    COUNT(DISTINCT i.id) FILTER (WHERE i.status = 'SENT') as sent_invoices,
    COUNT(DISTINCT i.id) FILTER (WHERE i.status = 'PAID') as paid_invoices,
    COUNT(DISTINCT i.id) FILTER (WHERE i.status NOT IN ('PAID', 'CANCELLED', 'ARCHIVED') AND i.due_date < CURRENT_DATE) as overdue_invoices,
    -- Financial statistics
    COALESCE(SUM(i.total_amount) FILTER (WHERE i.status NOT IN ('CANCELLED', 'ARCHIVED')), 0) as total_invoiced,
    COALESCE(SUM(i.paid_amount) FILTER (WHERE i.status NOT IN ('CANCELLED', 'ARCHIVED')), 0) as total_paid,
    COALESCE(SUM(i.remaining_amount) FILTER (WHERE i.status NOT IN ('PAID', 'CANCELLED', 'ARCHIVED')), 0) as outstanding_amount,
    COALESCE(SUM(i.remaining_amount) FILTER (WHERE i.status NOT IN ('PAID', 'CANCELLED', 'ARCHIVED') AND i.due_date < CURRENT_DATE), 0) as overdue_amount,
    -- Client and product counts
    COUNT(DISTINCT c.id) FILTER (WHERE c.is_active = TRUE) as active_clients,
    COUNT(DISTINCT p.id) FILTER (WHERE p.is_active = TRUE) as active_products,
    COUNT(DISTINCT p.id) FILTER (WHERE p.is_active = TRUE AND p.track_inventory = TRUE AND p.stock_quantity <= COALESCE(p.stock_alert_threshold, 0)) as low_stock_products
FROM businesses b
LEFT JOIN invoices i ON b.id = i.business_id
LEFT JOIN clients c ON b.id = c.business_id
LEFT JOIN products p ON b.id = p.business_id
GROUP BY b.id, b.business_name;

COMMENT ON VIEW v_business_stats IS 'Comprehensive business statistics dashboard';

-- ============================================================================
-- INITIAL DATA SETUP
-- ============================================================================

-- Insert default VAT rates (can be adjusted per country)
-- This is handled through business_settings per business

-- ============================================================================
-- INDEXES FOR FULL-TEXT SEARCH (if using PostgreSQL extensions)
-- ============================================================================

-- Enable trigram extension for fuzzy text search
-- CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- Already created indexes above using gin_trgm_ops where applicable

-- ============================================================================
-- DATABASE MAINTENANCE
-- ============================================================================

-- Vacuum and analyze recommendations
COMMENT ON DATABASE current IS 'Run VACUUM ANALYZE regularly for optimal performance';

-- ============================================================================
-- SCHEMA VERSION TRACKING
-- ============================================================================

CREATE TABLE IF NOT EXISTS schema_version (
    version VARCHAR(20) PRIMARY KEY,
    description TEXT,
    applied_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO schema_version (version, description) 
VALUES ('1.0.0', 'Initial comprehensive schema based on frontend and backend analysis');

-- ============================================================================
-- END OF SCHEMA
-- ============================================================================

COMMENT ON DATABASE current IS 'BizSecure Portal - Enterprise Invoice Management System';


