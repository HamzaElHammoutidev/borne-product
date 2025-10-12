-- Migration: Enhance invoices with Morocco compliance and e-invoicing readiness
-- Author: BizSecure Engineering Team
-- Date: 2025-10-12

-- Add Morocco-specific compliance fields
ALTER TABLE invoices
    ADD COLUMN IF NOT EXISTS ice VARCHAR(15),
    ADD COLUMN IF NOT EXISTS if_number VARCHAR(8),
    ADD COLUMN IF NOT EXISTS rc VARCHAR(50),
    ADD COLUMN IF NOT EXISTS vat_breakdown JSONB;

-- Update default currency from EUR to MAD for Morocco
ALTER TABLE invoices
    ALTER COLUMN currency SET DEFAULT 'MAD';

-- Add e-invoicing readiness fields for future DGI compliance
ALTER TABLE invoices
    ADD COLUMN IF NOT EXISTS digital_signature TEXT,
    ADD COLUMN IF NOT EXISTS hash_chain VARCHAR(256),
    ADD COLUMN IF NOT EXISTS ubl_xml TEXT,
    ADD COLUMN IF NOT EXISTS einvoice_submitted_at TIMESTAMP,
    ADD COLUMN IF NOT EXISTS einvoice_status VARCHAR(20);

-- Add VAT rate to invoice items for breakdown calculation
ALTER TABLE invoice_items
    ADD COLUMN IF NOT EXISTS vat_rate DECIMAL(5,2) DEFAULT 20.00;

-- Create indexes for Morocco compliance fields
CREATE INDEX IF NOT EXISTS idx_invoices_ice ON invoices(ice);
CREATE INDEX IF NOT EXISTS idx_invoices_if_number ON invoices(if_number);
CREATE INDEX IF NOT EXISTS idx_invoices_rc ON invoices(rc);
CREATE INDEX IF NOT EXISTS idx_invoices_einvoice_status ON invoices(einvoice_status);

-- Add check constraint for e-invoice status
ALTER TABLE invoices
    ADD CONSTRAINT chk_einvoice_status 
    CHECK (einvoice_status IS NULL OR einvoice_status IN ('PENDING', 'SUBMITTED', 'VALIDATED', 'REJECTED'));

-- Add check constraint for ICE format (15 digits)
ALTER TABLE invoices
    ADD CONSTRAINT chk_ice_format 
    CHECK (ice IS NULL OR ice ~ '^[0-9]{15}$');

-- Add check constraint for IF format (8 digits)
ALTER TABLE invoices
    ADD CONSTRAINT chk_if_format 
    CHECK (if_number IS NULL OR if_number ~ '^[0-9]{8}$');

-- Add check constraint for VAT rate (Morocco standard rates: 0%, 7%, 10%, 14%, 20%)
ALTER TABLE invoice_items
    ADD CONSTRAINT chk_vat_rate 
    CHECK (vat_rate IN (0, 7, 10, 14, 20));

-- Add comment for documentation
COMMENT ON COLUMN invoices.ice IS 'Identifiant Commun de l''Entreprise (15 digits) - Morocco business identifier';
COMMENT ON COLUMN invoices.if_number IS 'Identifiant Fiscal (8 digits) - Morocco tax identifier';
COMMENT ON COLUMN invoices.rc IS 'Registre de Commerce - Morocco commerce registry number';
COMMENT ON COLUMN invoices.vat_breakdown IS 'VAT breakdown by rate (JSON): {"rate_20": 1000, "rate_7": 50, ...}';
COMMENT ON COLUMN invoices.digital_signature IS 'Digital signature for e-invoicing compliance';
COMMENT ON COLUMN invoices.hash_chain IS 'Hash chain for invoice integrity verification';
COMMENT ON COLUMN invoices.ubl_xml IS 'UBL 2.1 XML format for e-invoicing submission';
COMMENT ON COLUMN invoices.einvoice_status IS 'E-invoicing submission status (PENDING, SUBMITTED, VALIDATED, REJECTED)';
COMMENT ON COLUMN invoice_items.vat_rate IS 'VAT rate percentage (0, 7, 10, 14, or 20) - Morocco standard rates';

