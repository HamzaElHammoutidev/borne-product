-- Add missing columns to businesses table
ALTER TABLE businesses 
ADD COLUMN IF NOT EXISTS ice VARCHAR(50),
ADD COLUMN IF NOT EXISTS rc VARCHAR(50),
ADD COLUMN IF NOT EXISTS cnss VARCHAR(50),
ADD COLUMN IF NOT EXISTS if_field VARCHAR(50),
ADD COLUMN IF NOT EXISTS patent VARCHAR(50);

-- Update address column to be TEXT instead of VARCHAR(500)
ALTER TABLE businesses ALTER COLUMN address TYPE TEXT;

-- Update tax_id column to be VARCHAR(100) instead of VARCHAR(50)
ALTER TABLE businesses ALTER COLUMN tax_id TYPE VARCHAR(100);
