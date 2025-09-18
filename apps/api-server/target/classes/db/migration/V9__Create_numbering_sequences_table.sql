-- Create numbering_sequences table for auto-generation of quote and invoice numbers
CREATE TABLE IF NOT EXISTS numbering_sequences (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID NOT NULL,
    sequence_type VARCHAR(20) NOT NULL CHECK (sequence_type IN ('quote', 'invoice')),
    prefix VARCHAR(10) DEFAULT '',
    current_number INTEGER NOT NULL DEFAULT 1,
    suffix VARCHAR(10) DEFAULT '',
    format_pattern VARCHAR(50) DEFAULT '{prefix}{number:05d}{suffix}',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for faster lookups
CREATE INDEX IF NOT EXISTS idx_numbering_sequences_business_id ON numbering_sequences(business_id);
CREATE INDEX IF NOT EXISTS idx_numbering_sequences_type ON numbering_sequences(sequence_type);

-- Create trigger to update updated_at timestamp
CREATE TRIGGER update_numbering_sequences_updated_at 
    BEFORE UPDATE ON numbering_sequences 
    FOR EACH ROW 
    EXECUTE FUNCTION update_updated_at_column();

-- Add foreign key constraint
ALTER TABLE numbering_sequences 
    ADD CONSTRAINT fk_numbering_sequences_business_id 
    FOREIGN KEY (business_id) REFERENCES businesses(id) ON DELETE CASCADE;

-- Add unique constraint to ensure one sequence per type per business
ALTER TABLE numbering_sequences 
    ADD CONSTRAINT uk_numbering_sequences_business_type 
    UNIQUE (business_id, sequence_type);

