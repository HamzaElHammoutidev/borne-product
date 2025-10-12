-- V25: Add version column for optimistic locking to numbering_sequences
-- Enables atomic next-number operations with concurrent safety

ALTER TABLE numbering_sequences 
ADD COLUMN IF NOT EXISTS version BIGINT NOT NULL DEFAULT 0;

-- Add index for performance (version is frequently checked)
CREATE INDEX IF NOT EXISTS idx_numbering_sequences_version 
    ON numbering_sequences(version);

-- Update existing rows to have version = 0
UPDATE numbering_sequences SET version = 0 WHERE version IS NULL;

COMMENT ON COLUMN numbering_sequences.version IS 'Optimistic locking version - prevents concurrent modification conflicts';

-- Log completion
DO $$
BEGIN
    RAISE NOTICE 'Version column added to numbering_sequences for optimistic locking';
END $$;

