-- Add archived columns to quotes table
-- This enables soft-delete functionality for quotes

ALTER TABLE quotes 
ADD COLUMN is_archived BOOLEAN NOT NULL DEFAULT FALSE,
ADD COLUMN archived_at TIMESTAMP,
ADD COLUMN archived_by UUID;

-- Add index for archived status to improve query performance
CREATE INDEX idx_quotes_archived ON quotes(is_archived);

-- Add combined index for business and archived status
CREATE INDEX idx_quotes_business_archived ON quotes(business_id, is_archived);

-- Add comment to columns
COMMENT ON COLUMN quotes.is_archived IS 'Indicates if the quote is archived (soft-deleted)';
COMMENT ON COLUMN quotes.archived_at IS 'Timestamp when the quote was archived';
COMMENT ON COLUMN quotes.archived_by IS 'User ID who archived the quote';

