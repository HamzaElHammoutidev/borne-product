-- Migration: Create credit notes and credit note lines tables
-- Version: V10
-- Description: Creates tables for credit notes (avoirs) management with proper relationships

-- Create credit_notes table
CREATE TABLE credit_notes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID NOT NULL,
    original_invoice_id UUID NOT NULL,
    credit_note_number VARCHAR(50) UNIQUE NOT NULL,
    issue_date DATE NOT NULL,
    reason TEXT NOT NULL, -- Motif obligatoire (retour produit, remise commerciale, erreur de facturation)
    credit_type VARCHAR(20) NOT NULL CHECK (credit_type IN ('PRODUCT_RETURN', 'FINANCIAL_CREDIT')),
    status VARCHAR(20) NOT NULL DEFAULT 'DRAFT' CHECK (status IN ('DRAFT', 'VALIDATED', 'CANCELLED')),
    total_amount DECIMAL(15,2) NOT NULL DEFAULT 0.00,
    total_vat DECIMAL(15,2) NOT NULL DEFAULT 0.00,
    subtotal DECIMAL(15,2) NOT NULL DEFAULT 0.00,
    notes TEXT,
    created_by UUID NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    
    -- Foreign key constraints
    CONSTRAINT fk_credit_notes_business FOREIGN KEY (business_id) REFERENCES businesses(id) ON DELETE CASCADE,
    CONSTRAINT fk_credit_notes_original_invoice FOREIGN KEY (original_invoice_id) REFERENCES invoices(id) ON DELETE RESTRICT,
    CONSTRAINT fk_credit_notes_created_by FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE RESTRICT
);

-- Create credit_note_lines table
CREATE TABLE credit_note_lines (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    credit_note_id UUID NOT NULL,
    original_invoice_item_id UUID NOT NULL,
    product_id UUID,
    description VARCHAR(500) NOT NULL,
    quantity DECIMAL(10,3) NOT NULL,
    unit_price DECIMAL(10,2) NOT NULL,
    vat_rate INTEGER NOT NULL DEFAULT 20,
    line_total DECIMAL(15,2) NOT NULL,
    vat_amount DECIMAL(15,2) NOT NULL DEFAULT 0.00,
    total_amount DECIMAL(15,2) NOT NULL,
    sort_order INTEGER NOT NULL DEFAULT 0,
    notes TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    
    -- Foreign key constraints
    CONSTRAINT fk_credit_note_lines_credit_note FOREIGN KEY (credit_note_id) REFERENCES credit_notes(id) ON DELETE CASCADE,
    CONSTRAINT fk_credit_note_lines_original_item FOREIGN KEY (original_invoice_item_id) REFERENCES invoice_items(id) ON DELETE RESTRICT,
    CONSTRAINT fk_credit_note_lines_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE SET NULL
);

-- Create indexes for performance
CREATE INDEX idx_credit_notes_business_id ON credit_notes(business_id);
CREATE INDEX idx_credit_notes_original_invoice_id ON credit_notes(original_invoice_id);
CREATE INDEX idx_credit_notes_credit_note_number ON credit_notes(credit_note_number);
CREATE INDEX idx_credit_notes_status ON credit_notes(status);
CREATE INDEX idx_credit_notes_issue_date ON credit_notes(issue_date);
CREATE INDEX idx_credit_notes_created_at ON credit_notes(created_at);

CREATE INDEX idx_credit_note_lines_credit_note_id ON credit_note_lines(credit_note_id);
CREATE INDEX idx_credit_note_lines_original_item_id ON credit_note_lines(original_invoice_item_id);
CREATE INDEX idx_credit_note_lines_product_id ON credit_note_lines(product_id);

-- Add trigger to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_credit_notes_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_credit_notes_updated_at
    BEFORE UPDATE ON credit_notes
    FOR EACH ROW
    EXECUTE FUNCTION update_credit_notes_updated_at();

CREATE TRIGGER update_credit_note_lines_updated_at
    BEFORE UPDATE ON credit_note_lines
    FOR EACH ROW
    EXECUTE FUNCTION update_credit_notes_updated_at();

-- Add CREDIT_NOTE sequence type to numbering_sequences if not exists
-- This will be handled in the NumberingSequence entity update
