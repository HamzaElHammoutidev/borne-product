-- V24: Seed Enterprise Businesses (Acme SARL & Boune SARL)
-- Idempotent seed script following enterprise playbook guidelines
-- Can be run multiple times safely (find-or-create pattern)

-- ============================================================================
-- IMPORTANT: This is a SEED file, not a migration
-- For production: Move to src/main/resources/db/seeds/ and execute via seeder
-- For development: Can be executed as migration for convenience
-- ============================================================================

-- Helper function for idempotent UUID generation (consistent across runs)
-- Uses MD5 hash of business name to generate deterministic UUID
CREATE OR REPLACE FUNCTION generate_deterministic_uuid(seed_text TEXT) 
RETURNS UUID AS $$
BEGIN
    RETURN md5(seed_text)::UUID;
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
-- 1. BOOTSTRAP OWNER USER (if not exists)
-- ============================================================================

-- Create bootstrap superadmin user if doesn't exist
-- This user will be the owner of seeded businesses
DO $$
DECLARE
    v_bootstrap_user_id UUID;
    v_bootstrap_email TEXT := 'bootstrap@bizsecure.ma';
BEGIN
    -- Check if bootstrap user exists
    SELECT id INTO v_bootstrap_user_id 
    FROM users 
    WHERE email = v_bootstrap_email;
    
    -- Create if doesn't exist
    IF v_bootstrap_user_id IS NULL THEN
        v_bootstrap_user_id := generate_deterministic_uuid('bootstrap-user');
        
        INSERT INTO users (
            id, email, password_hash, first_name, last_name, 
            role, is_active, created_at, updated_at
        ) VALUES (
            v_bootstrap_user_id,
            v_bootstrap_email,
            '$2a$10$dummy.hash.for.bootstrap.user', -- Placeholder, cannot login
            'Bootstrap',
            'Admin',
            'superadmin',
            true,
            CURRENT_TIMESTAMP,
            CURRENT_TIMESTAMP
        ) ON CONFLICT (email) DO NOTHING;
        
        RAISE NOTICE 'Created bootstrap user: %', v_bootstrap_user_id;
    ELSE
        RAISE NOTICE 'Bootstrap user already exists: %', v_bootstrap_user_id;
    END IF;
END $$;

-- ============================================================================
-- 2. ACME SARL (Morocco)
-- ============================================================================

DO $$
DECLARE
    v_business_id UUID;
    v_owner_id UUID;
    v_business_name TEXT := 'Acme SARL';
BEGIN
    -- Get bootstrap user
    SELECT id INTO v_owner_id FROM users WHERE email = 'bootstrap@bizsecure.ma';
    
    -- Check if Acme SARL exists
    SELECT id INTO v_business_id 
    FROM businesses 
    WHERE business_name = v_business_name;
    
    -- Create if doesn't exist
    IF v_business_id IS NULL THEN
        v_business_id := generate_deterministic_uuid('acme-sarl-ma');
        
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
            'Boulevard Mohammed V, Résidence Al Amal',
            'Casablanca',
            '20250',
            'Morocco',
            'TP12345678',
            '+212520123456',
            'contact@acme.ma',
            'https://www.acme.ma',
            '002123456789012', -- 15-digit ICE
            'RC123456',
            'CNSS789012',
            'IF345678',
            'Patent-2024-001',
            v_owner_id,
            'Technology',
            '50-200',
            12, -- December fiscal year end
            'Africa/Casablanca',
            'fr-MA',
            true,
            'ACTIVE',
            'PROFESSIONAL',
            CURRENT_TIMESTAMP + INTERVAL '1 year',
            CURRENT_TIMESTAMP,
            CURRENT_TIMESTAMP
        ) ON CONFLICT (business_name) DO NOTHING;
        
        RAISE NOTICE 'Created business: Acme SARL (%)', v_business_id;
    ELSE
        RAISE NOTICE 'Acme SARL already exists: %', v_business_id;
    END IF;
    
    -- Create/Update Business Settings for Acme
    INSERT INTO business_settings (
        id, business_id,
        default_vat_rate, default_currency, secondary_currency,
        quote_validity_days, invoice_payment_terms,
        email_signature, footer_text,
        reset_numbering_annually, use_fiscal_year,
        enable_multi_currency, enable_partial_payments,
        date_format, time_format, number_format,
        created_at, updated_at
    ) VALUES (
        generate_deterministic_uuid('acme-settings'),
        v_business_id,
        20, -- 20% VAT (Morocco standard)
        'MAD',
        'EUR',
        30, -- 30 days quote validity
        30, -- 30 days payment terms
        'Acme SARL - Your Technology Partner',
        'Acme SARL | ICE: 002123456789012 | RC: RC123456 | CNSS: CNSS789012',
        true, -- Annual reset
        false, -- Calendar year
        true, -- Multi-currency enabled
        true, -- Partial payments enabled
        'dd/MM/yyyy',
        'HH:mm',
        '#,##0.00',
        CURRENT_TIMESTAMP,
        CURRENT_TIMESTAMP
    ) ON CONFLICT (business_id) DO UPDATE SET
        default_vat_rate = EXCLUDED.default_vat_rate,
        updated_at = CURRENT_TIMESTAMP;
    
    -- Initialize Numbering Sequences for Acme (current year)
    INSERT INTO numbering_sequences (
        id, business_id, sequence_type, prefix, current_number,
        seq_length, format_pattern, sequence_year, annual_reset,
        assignment_mode, is_active, created_at, updated_at
    ) VALUES
    -- Invoice sequence
    (
        generate_deterministic_uuid('acme-invoice-seq-' || EXTRACT(YEAR FROM CURRENT_DATE)::TEXT),
        v_business_id,
        'invoice',
        'INV',
        1,
        5,
        '{prefix}-{year}-{number:05d}',
        EXTRACT(YEAR FROM CURRENT_DATE)::INTEGER,
        true,
        'ON_ISSUE',
        true,
        CURRENT_TIMESTAMP,
        CURRENT_TIMESTAMP
    ),
    -- Quote sequence
    (
        generate_deterministic_uuid('acme-quote-seq-' || EXTRACT(YEAR FROM CURRENT_DATE)::TEXT),
        v_business_id,
        'quote',
        'QT',
        1,
        5,
        '{prefix}-{year}-{number:05d}',
        EXTRACT(YEAR FROM CURRENT_DATE)::INTEGER,
        true,
        'ON_ISSUE',
        true,
        CURRENT_TIMESTAMP,
        CURRENT_TIMESTAMP
    ),
    -- Credit Note sequence
    (
        generate_deterministic_uuid('acme-credit_note-seq-' || EXTRACT(YEAR FROM CURRENT_DATE)::TEXT),
        v_business_id,
        'credit_note',
        'CN',
        1,
        5,
        '{prefix}-{year}-{number:05d}',
        EXTRACT(YEAR FROM CURRENT_DATE)::INTEGER,
        true,
        'ON_ISSUE',
        true,
        CURRENT_TIMESTAMP,
        CURRENT_TIMESTAMP
    )
    ON CONFLICT (business_id, sequence_type, sequence_year, prefix) DO NOTHING;
    
    RAISE NOTICE 'Initialized numbering sequences for Acme SARL';
    
END $$;

-- ============================================================================
-- 3. BOUNE SARL (Morocco)
-- ============================================================================

DO $$
DECLARE
    v_business_id UUID;
    v_owner_id UUID;
    v_business_name TEXT := 'Boune SARL';
BEGIN
    -- Get bootstrap user
    SELECT id INTO v_owner_id FROM users WHERE email = 'bootstrap@bizsecure.ma';
    
    -- Check if Boune SARL exists
    SELECT id INTO v_business_id 
    FROM businesses 
    WHERE business_name = v_business_name;
    
    -- Create if doesn't exist
    IF v_business_id IS NULL THEN
        v_business_id := generate_deterministic_uuid('boune-sarl-ma');
        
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
            'Avenue Hassan II, Immeuble Moderne',
            'Rabat',
            '10100',
            'Morocco',
            'TP98765432',
            '+212537654321',
            'info@boune.ma',
            'https://www.boune.ma',
            '002987654321098', -- 15-digit ICE
            'RC654321',
            'CNSS321098',
            'IF876543',
            'Patent-2024-002',
            v_owner_id,
            'Consulting',
            '10-50',
            12, -- December fiscal year end
            'Africa/Casablanca',
            'fr-MA',
            true,
            'ACTIVE',
            'PROFESSIONAL',
            CURRENT_TIMESTAMP + INTERVAL '1 year',
            CURRENT_TIMESTAMP,
            CURRENT_TIMESTAMP
        ) ON CONFLICT (business_name) DO NOTHING;
        
        RAISE NOTICE 'Created business: Boune SARL (%)', v_business_id;
    ELSE
        RAISE NOTICE 'Boune SARL already exists: %', v_business_id;
    END IF;
    
    -- Create/Update Business Settings for Boune
    INSERT INTO business_settings (
        id, business_id,
        default_vat_rate, default_currency, secondary_currency,
        quote_validity_days, invoice_payment_terms,
        email_signature, footer_text,
        reset_numbering_annually, use_fiscal_year,
        enable_multi_currency, enable_partial_payments,
        date_format, time_format, number_format,
        created_at, updated_at
    ) VALUES (
        generate_deterministic_uuid('boune-settings'),
        v_business_id,
        20, -- 20% VAT (Morocco standard)
        'MAD',
        'USD',
        30, -- 30 days quote validity
        30, -- 30 days payment terms
        'Boune SARL - Excellence in Consulting',
        'Boune SARL | ICE: 002987654321098 | RC: RC654321 | CNSS: CNSS321098',
        true, -- Annual reset
        false, -- Calendar year
        true, -- Multi-currency enabled
        true, -- Partial payments enabled
        'dd/MM/yyyy',
        'HH:mm',
        '#,##0.00',
        CURRENT_TIMESTAMP,
        CURRENT_TIMESTAMP
    ) ON CONFLICT (business_id) DO UPDATE SET
        default_vat_rate = EXCLUDED.default_vat_rate,
        updated_at = CURRENT_TIMESTAMP;
    
    -- Initialize Numbering Sequences for Boune (current year)
    INSERT INTO numbering_sequences (
        id, business_id, sequence_type, prefix, current_number,
        seq_length, format_pattern, sequence_year, annual_reset,
        assignment_mode, is_active, created_at, updated_at
    ) VALUES
    -- Invoice sequence
    (
        generate_deterministic_uuid('boune-invoice-seq-' || EXTRACT(YEAR FROM CURRENT_DATE)::TEXT),
        v_business_id,
        'invoice',
        'INV',
        1,
        5,
        '{prefix}-{year}-{number:05d}',
        EXTRACT(YEAR FROM CURRENT_DATE)::INTEGER,
        true,
        'ON_ISSUE',
        true,
        CURRENT_TIMESTAMP,
        CURRENT_TIMESTAMP
    ),
    -- Quote sequence
    (
        generate_deterministic_uuid('boune-quote-seq-' || EXTRACT(YEAR FROM CURRENT_DATE)::TEXT),
        v_business_id,
        'quote',
        'QT',
        1,
        5,
        '{prefix}-{year}-{number:05d}',
        EXTRACT(YEAR FROM CURRENT_DATE)::INTEGER,
        true,
        'ON_ISSUE',
        true,
        CURRENT_TIMESTAMP,
        CURRENT_TIMESTAMP
    ),
    -- Credit Note sequence
    (
        generate_deterministic_uuid('boune-credit_note-seq-' || EXTRACT(YEAR FROM CURRENT_DATE)::TEXT),
        v_business_id,
        'credit_note',
        'CN',
        1,
        5,
        '{prefix}-{year}-{number:05d}',
        EXTRACT(YEAR FROM CURRENT_DATE)::INTEGER,
        true,
        'ON_ISSUE',
        true,
        CURRENT_TIMESTAMP,
        CURRENT_TIMESTAMP
    )
    ON CONFLICT (business_id, sequence_type, sequence_year, prefix) DO NOTHING;
    
    RAISE NOTICE 'Initialized numbering sequences for Boune SARL';
    
END $$;

-- ============================================================================
-- VERIFICATION QUERIES (for manual inspection)
-- ============================================================================

-- Uncomment to verify seed results:
-- SELECT id, business_name, ice, city, subscription_status FROM businesses WHERE business_name IN ('Acme SARL', 'Boune SARL');
-- SELECT bs.business_id, b.business_name, bs.default_currency, bs.default_vat_rate FROM business_settings bs JOIN businesses b ON bs.business_id = b.id WHERE b.business_name IN ('Acme SARL', 'Boune SARL');
-- SELECT ns.business_id, b.business_name, ns.sequence_type, ns.prefix, ns.sequence_year FROM numbering_sequences ns JOIN businesses b ON ns.business_id = b.id WHERE b.business_name IN ('Acme SARL', 'Boune SARL');

RAISE NOTICE '========================================';
RAISE NOTICE 'Seed script completed successfully!';
RAISE NOTICE 'Businesses: Acme SARL, Boune SARL';
RAISE NOTICE '========================================';

