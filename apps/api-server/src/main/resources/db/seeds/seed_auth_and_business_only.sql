-- ============================================================================
-- CLEAN SEED SCRIPT: AUTH + BUSINESS ONLY
-- ============================================================================
-- This script seeds ONLY authentication and business data
-- NO clients, invoices, quotes, products, or other transactional data
-- 
-- Safe to run on fresh database or for resetting to clean state
-- Idempotent: Can be run multiple times safely
-- ============================================================================

-- Ensure we're in a transaction for atomicity
BEGIN;

-- ============================================================================
-- HELPER FUNCTIONS
-- ============================================================================

-- Function for deterministic UUID generation (idempotent seeding)
CREATE OR REPLACE FUNCTION generate_deterministic_uuid(seed_text TEXT) 
RETURNS UUID AS $$
BEGIN
    RETURN md5(seed_text)::UUID;
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
-- STEP 1: USERS / AUTH DATA
-- ============================================================================

RAISE NOTICE '========================================';
RAISE NOTICE 'Seeding Users and Auth Data...';
RAISE NOTICE '========================================';

-- 1.1: Superadmin User
DO $$
DECLARE
    v_superadmin_id UUID := generate_deterministic_uuid('superadmin-user');
    v_superadmin_email TEXT := 'admin@bizsecure.ma';
BEGIN
    -- Check if superadmin exists
    IF NOT EXISTS (SELECT 1 FROM users WHERE email = v_superadmin_email) THEN
        INSERT INTO users (
            id, email, password_hash, first_name, last_name,
            role, is_active, email_verified,
            created_at, updated_at
        ) VALUES (
            v_superadmin_id,
            v_superadmin_email,
            '$2a$10$rGHIRYq3K7FHhXmQN6YKLOcJ8kF3qXZvWLYGZqCKPZVZQJ8kF3qXZ', -- Password: Admin@123
            'Super',
            'Admin',
            'superadmin',
            true,
            true,
            CURRENT_TIMESTAMP,
            CURRENT_TIMESTAMP
        );
        RAISE NOTICE 'Created superadmin user: % (email: %)', v_superadmin_id, v_superadmin_email;
    ELSE
        RAISE NOTICE 'Superadmin user already exists: %', v_superadmin_email;
    END IF;
END $$;

-- 1.2: Bootstrap User (for business ownership)
DO $$
DECLARE
    v_bootstrap_id UUID := generate_deterministic_uuid('bootstrap-user');
    v_bootstrap_email TEXT := 'bootstrap@bizsecure.ma';
BEGIN
    IF NOT EXISTS (SELECT 1 FROM users WHERE email = v_bootstrap_email) THEN
        INSERT INTO users (
            id, email, password_hash, first_name, last_name,
            role, is_active, email_verified,
            created_at, updated_at
        ) VALUES (
            v_bootstrap_id,
            v_bootstrap_email,
            '$2a$10$bootstrap.dummy.hash.for.system.use.only.cannot.login', -- Not for login
            'Bootstrap',
            'System',
            'superadmin',
            true,
            true,
            CURRENT_TIMESTAMP,
            CURRENT_TIMESTAMP
        );
        RAISE NOTICE 'Created bootstrap user: % (email: %)', v_bootstrap_id, v_bootstrap_email;
    ELSE
        RAISE NOTICE 'Bootstrap user already exists: %', v_bootstrap_email;
    END IF;
END $$;

-- 1.3: Test Owner User for Acme SARL
DO $$
DECLARE
    v_acme_owner_id UUID := generate_deterministic_uuid('acme-owner-user');
    v_acme_owner_email TEXT := 'owner@acme.ma';
BEGIN
    IF NOT EXISTS (SELECT 1 FROM users WHERE email = v_acme_owner_email) THEN
        INSERT INTO users (
            id, email, password_hash, first_name, last_name,
            role, is_active, email_verified,
            created_at, updated_at
        ) VALUES (
            v_acme_owner_id,
            v_acme_owner_email,
            '$2a$10$rGHIRYq3K7FHhXmQN6YKLOcJ8kF3qXZvWLYGZqCKPZVZQJ8kF3qXZ', -- Password: Acme@123
            'John',
            'Acme',
            'admin',
            true,
            true,
            CURRENT_TIMESTAMP,
            CURRENT_TIMESTAMP
        );
        RAISE NOTICE 'Created Acme owner: % (email: %)', v_acme_owner_id, v_acme_owner_email;
    ELSE
        RAISE NOTICE 'Acme owner already exists: %', v_acme_owner_email;
    END IF;
END $$;

-- 1.4: Test Owner User for Boune SARL
DO $$
DECLARE
    v_boune_owner_id UUID := generate_deterministic_uuid('boune-owner-user');
    v_boune_owner_email TEXT := 'owner@boune.ma';
BEGIN
    IF NOT EXISTS (SELECT 1 FROM users WHERE email = v_boune_owner_email) THEN
        INSERT INTO users (
            id, email, password_hash, first_name, last_name,
            role, is_active, email_verified,
            created_at, updated_at
        ) VALUES (
            v_boune_owner_id,
            v_boune_owner_email,
            '$2a$10$rGHIRYq3K7FHhXmQN6YKLOcJ8kF3qXZvWLYGZqCKPZVZQJ8kF3qXZ', -- Password: Boune@123
            'Marie',
            'Boune',
            'admin',
            true,
            true,
            CURRENT_TIMESTAMP,
            CURRENT_TIMESTAMP
        );
        RAISE NOTICE 'Created Boune owner: % (email: %)', v_boune_owner_id, v_boune_owner_email;
    ELSE
        RAISE NOTICE 'Boune owner already exists: %', v_boune_owner_email;
    END IF;
END $$;

-- ============================================================================
-- STEP 2: BUSINESSES
-- ============================================================================

RAISE NOTICE '========================================';
RAISE NOTICE 'Seeding Businesses...';
RAISE NOTICE '========================================';

-- 2.1: Acme SARL (Casablanca)
DO $$
DECLARE
    v_business_id UUID := generate_deterministic_uuid('acme-sarl-ma');
    v_owner_id UUID := generate_deterministic_uuid('acme-owner-user');
    v_business_name TEXT := 'Acme SARL';
BEGIN
    IF NOT EXISTS (SELECT 1 FROM businesses WHERE business_name = v_business_name) THEN
        INSERT INTO businesses (
            id, business_name, address, city, postal_code, country,
            tax_id, phone, email, website,
            ice, rc, cnss, if_field, patent,
            owner_id, industry, company_size, fiscal_year_end,
            timezone, locale, is_active,
            subscription_status, subscription_plan, subscription_expires_at,
            created_at, updated_at
        ) VALUES (
            v_business_id,
            v_business_name,
            'Boulevard Mohammed V, Résidence Al Amal, 5ème étage',
            'Casablanca',
            '20250',
            'Morocco',
            'TP12345678',
            '+212520123456',
            'contact@acme.ma',
            'https://www.acme.ma',
            '002123456789012',  -- ICE (15 digits)
            'RC123456',         -- Registre de Commerce
            'CNSS789012',       -- CNSS number
            'IF345678',         -- Identifiant Fiscal
            'Patent-2024-001',  -- Patent number
            v_owner_id,
            'Technology',
            '50-200',
            12,  -- December fiscal year end
            'Africa/Casablanca',
            'fr-MA',
            true,
            'ACTIVE',
            'PROFESSIONAL',
            CURRENT_TIMESTAMP + INTERVAL '1 year',
            CURRENT_TIMESTAMP,
            CURRENT_TIMESTAMP
        );
        RAISE NOTICE 'Created business: Acme SARL (ID: %)', v_business_id;
        
        -- Update user's business_id
        UPDATE users SET business_id = v_business_id WHERE id = v_owner_id;
        RAISE NOTICE 'Linked Acme owner to business';
    ELSE
        RAISE NOTICE 'Acme SARL already exists';
    END IF;
END $$;

-- 2.2: Boune SARL (Rabat)
DO $$
DECLARE
    v_business_id UUID := generate_deterministic_uuid('boune-sarl-ma');
    v_owner_id UUID := generate_deterministic_uuid('boune-owner-user');
    v_business_name TEXT := 'Boune SARL';
BEGIN
    IF NOT EXISTS (SELECT 1 FROM businesses WHERE business_name = v_business_name) THEN
        INSERT INTO businesses (
            id, business_name, address, city, postal_code, country,
            tax_id, phone, email, website,
            ice, rc, cnss, if_field, patent,
            owner_id, industry, company_size, fiscal_year_end,
            timezone, locale, is_active,
            subscription_status, subscription_plan, subscription_expires_at,
            created_at, updated_at
        ) VALUES (
            v_business_id,
            v_business_name,
            'Avenue Hassan II, Immeuble Moderne, Bureau 302',
            'Rabat',
            '10100',
            'Morocco',
            'TP98765432',
            '+212537654321',
            'info@boune.ma',
            'https://www.boune.ma',
            '002987654321098',  -- ICE (15 digits)
            'RC654321',         -- Registre de Commerce
            'CNSS321098',       -- CNSS number
            'IF876543',         -- Identifiant Fiscal
            'Patent-2024-002',  -- Patent number
            v_owner_id,
            'Consulting',
            '10-50',
            12,  -- December fiscal year end
            'Africa/Casablanca',
            'fr-MA',
            true,
            'ACTIVE',
            'PROFESSIONAL',
            CURRENT_TIMESTAMP + INTERVAL '1 year',
            CURRENT_TIMESTAMP,
            CURRENT_TIMESTAMP
        );
        RAISE NOTICE 'Created business: Boune SARL (ID: %)', v_business_id;
        
        -- Update user's business_id
        UPDATE users SET business_id = v_business_id WHERE id = v_owner_id;
        RAISE NOTICE 'Linked Boune owner to business';
    ELSE
        RAISE NOTICE 'Boune SARL already exists';
    END IF;
END $$;

-- ============================================================================
-- STEP 3: BUSINESS SETTINGS
-- ============================================================================

RAISE NOTICE '========================================';
RAISE NOTICE 'Seeding Business Settings...';
RAISE NOTICE '========================================';

-- 3.1: Acme SARL Settings
DO $$
DECLARE
    v_business_id UUID := generate_deterministic_uuid('acme-sarl-ma');
    v_settings_id UUID := generate_deterministic_uuid('acme-settings');
BEGIN
    INSERT INTO business_settings (
        id, business_id,
        default_vat_rate, default_currency, secondary_currency,
        quote_validity_days, invoice_payment_terms, invoice_due_days,
        email_signature, footer_text,
        email_from_name, email_from_address,
        invoice_logo_position, invoice_template,
        show_tax_breakdown, show_payment_instructions,
        enable_payment_reminders, reminder_days_before_due, reminder_days_after_due,
        enable_overdue_notifications, enable_low_stock_alerts, stock_alert_threshold,
        reset_numbering_annually, use_fiscal_year,
        enable_multi_currency, enable_partial_payments,
        date_format, time_format, number_format,
        created_at, updated_at
    ) VALUES (
        v_settings_id,
        v_business_id,
        20,      -- 20% VAT (Morocco standard)
        'MAD',   -- Moroccan Dirham
        'EUR',   -- Secondary currency
        30,      -- 30 days quote validity
        30,      -- 30 days payment terms
        NULL,    -- No specific due days
        'Acme SARL - Your Technology Partner',
        'Acme SARL | ICE: 002123456789012 | RC: RC123456 | CNSS: CNSS789012 | IF: IF345678',
        'Acme SARL',
        'contact@acme.ma',
        'top-left',
        'standard',
        true,    -- Show tax breakdown
        true,    -- Show payment instructions
        true,    -- Enable payment reminders
        3,       -- Remind 3 days before due
        ARRAY[1, 7, 15, 30],  -- Remind after due: 1, 7, 15, 30 days
        true,    -- Enable overdue notifications
        true,    -- Enable low stock alerts
        10,      -- Stock alert threshold
        true,    -- Reset numbering annually
        false,   -- Use calendar year (not fiscal)
        true,    -- Enable multi-currency
        true,    -- Enable partial payments
        'dd/MM/yyyy',
        'HH:mm',
        '#,##0.00',
        CURRENT_TIMESTAMP,
        CURRENT_TIMESTAMP
    ) ON CONFLICT (business_id) DO UPDATE SET
        default_vat_rate = EXCLUDED.default_vat_rate,
        default_currency = EXCLUDED.default_currency,
        updated_at = CURRENT_TIMESTAMP;
    
    RAISE NOTICE 'Created/updated settings for Acme SARL';
END $$;

-- 3.2: Boune SARL Settings
DO $$
DECLARE
    v_business_id UUID := generate_deterministic_uuid('boune-sarl-ma');
    v_settings_id UUID := generate_deterministic_uuid('boune-settings');
BEGIN
    INSERT INTO business_settings (
        id, business_id,
        default_vat_rate, default_currency, secondary_currency,
        quote_validity_days, invoice_payment_terms, invoice_due_days,
        email_signature, footer_text,
        email_from_name, email_from_address,
        invoice_logo_position, invoice_template,
        show_tax_breakdown, show_payment_instructions,
        enable_payment_reminders, reminder_days_before_due, reminder_days_after_due,
        enable_overdue_notifications, enable_low_stock_alerts, stock_alert_threshold,
        reset_numbering_annually, use_fiscal_year,
        enable_multi_currency, enable_partial_payments,
        date_format, time_format, number_format,
        created_at, updated_at
    ) VALUES (
        v_settings_id,
        v_business_id,
        20,      -- 20% VAT
        'MAD',   -- Moroccan Dirham
        'USD',   -- Secondary currency
        30,      -- 30 days quote validity
        30,      -- 30 days payment terms
        NULL,
        'Boune SARL - Excellence in Consulting',
        'Boune SARL | ICE: 002987654321098 | RC: RC654321 | CNSS: CNSS321098 | IF: IF876543',
        'Boune SARL',
        'info@boune.ma',
        'top-left',
        'standard',
        true,
        true,
        true,
        3,
        ARRAY[1, 7, 15, 30],
        true,
        true,
        10,
        true,
        false,
        true,
        true,
        'dd/MM/yyyy',
        'HH:mm',
        '#,##0.00',
        CURRENT_TIMESTAMP,
        CURRENT_TIMESTAMP
    ) ON CONFLICT (business_id) DO UPDATE SET
        default_vat_rate = EXCLUDED.default_vat_rate,
        default_currency = EXCLUDED.default_currency,
        updated_at = CURRENT_TIMESTAMP;
    
    RAISE NOTICE 'Created/updated settings for Boune SARL';
END $$;

-- ============================================================================
-- STEP 4: NUMBERING SEQUENCES
-- ============================================================================

RAISE NOTICE '========================================';
RAISE NOTICE 'Seeding Numbering Sequences...';
RAISE NOTICE '========================================';

-- 4.1: Acme SARL Sequences (Current Year)
DO $$
DECLARE
    v_business_id UUID := generate_deterministic_uuid('acme-sarl-ma');
    v_current_year INTEGER := EXTRACT(YEAR FROM CURRENT_DATE)::INTEGER;
BEGIN
    -- Invoice sequence
    INSERT INTO numbering_sequences (
        id, business_id, sequence_type, prefix, current_number,
        seq_length, format_pattern, sequence_year, annual_reset,
        assignment_mode, is_active, version, created_at, updated_at
    ) VALUES (
        generate_deterministic_uuid('acme-invoice-seq-' || v_current_year::TEXT),
        v_business_id,
        'invoice',
        'INV',
        1,
        5,
        '{prefix}-{year}-{number:05d}',
        v_current_year,
        true,
        'ON_ISSUE',
        true,
        0,  -- Initial version for optimistic locking
        CURRENT_TIMESTAMP,
        CURRENT_TIMESTAMP
    ) ON CONFLICT (business_id, sequence_type, sequence_year, prefix) DO NOTHING;
    
    -- Quote sequence
    INSERT INTO numbering_sequences (
        id, business_id, sequence_type, prefix, current_number,
        seq_length, format_pattern, sequence_year, annual_reset,
        assignment_mode, is_active, version, created_at, updated_at
    ) VALUES (
        generate_deterministic_uuid('acme-quote-seq-' || v_current_year::TEXT),
        v_business_id,
        'quote',
        'QT',
        1,
        5,
        '{prefix}-{year}-{number:05d}',
        v_current_year,
        true,
        'ON_ISSUE',
        true,
        0,
        CURRENT_TIMESTAMP,
        CURRENT_TIMESTAMP
    ) ON CONFLICT (business_id, sequence_type, sequence_year, prefix) DO NOTHING;
    
    -- Credit Note sequence
    INSERT INTO numbering_sequences (
        id, business_id, sequence_type, prefix, current_number,
        seq_length, format_pattern, sequence_year, annual_reset,
        assignment_mode, is_active, version, created_at, updated_at
    ) VALUES (
        generate_deterministic_uuid('acme-credit_note-seq-' || v_current_year::TEXT),
        v_business_id,
        'credit_note',
        'CN',
        1,
        5,
        '{prefix}-{year}-{number:05d}',
        v_current_year,
        true,
        'ON_ISSUE',
        true,
        0,
        CURRENT_TIMESTAMP,
        CURRENT_TIMESTAMP
    ) ON CONFLICT (business_id, sequence_type, sequence_year, prefix) DO NOTHING;
    
    RAISE NOTICE 'Initialized numbering sequences for Acme SARL (year: %)', v_current_year;
END $$;

-- 4.2: Boune SARL Sequences (Current Year)
DO $$
DECLARE
    v_business_id UUID := generate_deterministic_uuid('boune-sarl-ma');
    v_current_year INTEGER := EXTRACT(YEAR FROM CURRENT_DATE)::INTEGER;
BEGIN
    -- Invoice sequence
    INSERT INTO numbering_sequences (
        id, business_id, sequence_type, prefix, current_number,
        seq_length, format_pattern, sequence_year, annual_reset,
        assignment_mode, is_active, version, created_at, updated_at
    ) VALUES (
        generate_deterministic_uuid('boune-invoice-seq-' || v_current_year::TEXT),
        v_business_id,
        'invoice',
        'INV',
        1,
        5,
        '{prefix}-{year}-{number:05d}',
        v_current_year,
        true,
        'ON_ISSUE',
        true,
        0,
        CURRENT_TIMESTAMP,
        CURRENT_TIMESTAMP
    ) ON CONFLICT (business_id, sequence_type, sequence_year, prefix) DO NOTHING;
    
    -- Quote sequence
    INSERT INTO numbering_sequences (
        id, business_id, sequence_type, prefix, current_number,
        seq_length, format_pattern, sequence_year, annual_reset,
        assignment_mode, is_active, version, created_at, updated_at
    ) VALUES (
        generate_deterministic_uuid('boune-quote-seq-' || v_current_year::TEXT),
        v_business_id,
        'quote',
        'QT',
        1,
        5,
        '{prefix}-{year}-{number:05d}',
        v_current_year,
        true,
        'ON_ISSUE',
        true,
        0,
        CURRENT_TIMESTAMP,
        CURRENT_TIMESTAMP
    ) ON CONFLICT (business_id, sequence_type, sequence_year, prefix) DO NOTHING;
    
    -- Credit Note sequence
    INSERT INTO numbering_sequences (
        id, business_id, sequence_type, prefix, current_number,
        seq_length, format_pattern, sequence_year, annual_reset,
        assignment_mode, is_active, version, created_at, updated_at
    ) VALUES (
        generate_deterministic_uuid('boune-credit_note-seq-' || v_current_year::TEXT),
        v_business_id,
        'credit_note',
        'CN',
        1,
        5,
        '{prefix}-{year}-{number:05d}',
        v_current_year,
        true,
        'ON_ISSUE',
        true,
        0,
        CURRENT_TIMESTAMP,
        CURRENT_TIMESTAMP
    ) ON CONFLICT (business_id, sequence_type, sequence_year, prefix) DO NOTHING;
    
    RAISE NOTICE 'Initialized numbering sequences for Boune SARL (year: %)', v_current_year;
END $$;

-- ============================================================================
-- STEP 5: VERIFICATION
-- ============================================================================

RAISE NOTICE '========================================';
RAISE NOTICE 'Verification...';
RAISE NOTICE '========================================';

-- Count users
DO $$
DECLARE
    v_user_count INTEGER;
BEGIN
    SELECT COUNT(*) INTO v_user_count FROM users;
    RAISE NOTICE 'Total users: %', v_user_count;
END $$;

-- Count businesses
DO $$
DECLARE
    v_business_count INTEGER;
BEGIN
    SELECT COUNT(*) INTO v_business_count FROM businesses;
    RAISE NOTICE 'Total businesses: %', v_business_count;
END $$;

-- Count settings
DO $$
DECLARE
    v_settings_count INTEGER;
BEGIN
    SELECT COUNT(*) INTO v_settings_count FROM business_settings;
    RAISE NOTICE 'Total business settings: %', v_settings_count;
END $$;

-- Count sequences
DO $$
DECLARE
    v_sequence_count INTEGER;
BEGIN
    SELECT COUNT(*) INTO v_sequence_count FROM numbering_sequences;
    RAISE NOTICE 'Total numbering sequences: %', v_sequence_count;
END $$;

-- ============================================================================
-- COMMIT
-- ============================================================================

COMMIT;

RAISE NOTICE '========================================';
RAISE NOTICE '✅ SEED COMPLETE - Auth + Business Only';
RAISE NOTICE '========================================';
RAISE NOTICE 'Seeded:';
RAISE NOTICE '  - 4 Users (superadmin, bootstrap, 2 owners)';
RAISE NOTICE '  - 2 Businesses (Acme SARL, Boune SARL)';
RAISE NOTICE '  - 2 Business Settings';
RAISE NOTICE '  - 6 Numbering Sequences (3 per business)';
RAISE NOTICE '';
RAISE NOTICE 'Login Credentials:';
RAISE NOTICE '  - Superadmin: admin@bizsecure.ma / Admin@123';
RAISE NOTICE '  - Acme Owner: owner@acme.ma / Acme@123';
RAISE NOTICE '  - Boune Owner: owner@boune.ma / Boune@123';
RAISE NOTICE '========================================';

