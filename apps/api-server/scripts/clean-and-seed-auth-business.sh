#!/bin/bash

# ============================================================================
# Clean and Seed Database - Auth + Business Only
# ============================================================================
# This script:
# 1. Cleans all transactional data (clients, invoices, quotes, products, etc.)
# 2. Keeps auth and business tables
# 3. Re-seeds auth users and businesses
# 4. Safe for development/staging environments
# 
# WARNING: This will DELETE all clients, invoices, quotes, products, etc.
# ============================================================================

set -e  # Exit on error

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Database configuration (override with environment variables)
DB_HOST=${DB_HOST:-localhost}
DB_PORT=${DB_PORT:-5432}
DB_NAME=${DB_NAME:-bizsecure}
DB_USER=${DB_USER:-postgres}

echo -e "${BLUE}========================================${NC}"
echo -e "${BLUE}Clean and Seed - Auth + Business Only${NC}"
echo -e "${BLUE}========================================${NC}"
echo ""

# Confirm before proceeding
echo -e "${YELLOW}WARNING: This will delete ALL transactional data:${NC}"
echo "  - Clients"
echo "  - Invoices"
echo "  - Quotes"
echo "  - Products"
echo "  - Stock movements"
echo "  - Payments"
echo "  - Credit notes"
echo "  - etc."
echo ""
echo -e "${GREEN}It will preserve and re-seed:${NC}"
echo "  - Users (auth)"
echo "  - Businesses"
echo "  - Business settings"
echo "  - Numbering sequences"
echo ""
read -p "Are you sure you want to continue? (yes/no): " -r
echo ""

if [[ ! $REPLY =~ ^yes$ ]]; then
    echo -e "${RED}Aborted.${NC}"
    exit 1
fi

echo -e "${BLUE}Step 1: Cleaning transactional data...${NC}"
psql -h $DB_HOST -p $DB_PORT -U $DB_USER -d $DB_NAME <<EOF
BEGIN;

-- Clean transactional data (in dependency order)
DELETE FROM invoice_payments;
DELETE FROM invoice_items;
DELETE FROM invoices;
DELETE FROM quote_items;
DELETE FROM quotes;
DELETE FROM credit_note_items;
DELETE FROM credit_notes;
DELETE FROM stock_movements;
DELETE FROM products;
DELETE FROM product_categories;
DELETE FROM clients;

-- Clean document numbers (will be regenerated)
DELETE FROM document_numbers;

-- Clean numbering audit
DELETE FROM numbering_audit WHERE 1=1;

-- Clean idempotency keys
DELETE FROM idempotency_keys;

COMMIT;
EOF

if [ $? -eq 0 ]; then
    echo -e "${GREEN}✓ Transactional data cleaned${NC}"
else
    echo -e "${RED}✗ Error cleaning data${NC}"
    exit 1
fi

echo ""
echo -e "${BLUE}Step 2: Cleaning auth and business data for fresh seed...${NC}"
psql -h $DB_HOST -p $DB_PORT -U $DB_USER -d $DB_NAME <<EOF
BEGIN;

-- Clean numbering sequences
DELETE FROM numbering_sequences;

-- Clean business settings
DELETE FROM business_settings;

-- Clean businesses (cascade will handle relationships)
DELETE FROM businesses;

-- Clean users (keep system users if any constraints exist)
DELETE FROM users WHERE role != 'system';

-- Clean password reset tokens
DELETE FROM password_reset_tokens;

COMMIT;
EOF

if [ $? -eq 0 ]; then
    echo -e "${GREEN}✓ Auth and business data cleaned${NC}"
else
    echo -e "${RED}✗ Error cleaning auth/business data${NC}"
    exit 1
fi

echo ""
echo -e "${BLUE}Step 3: Running seed script (Auth + Business)...${NC}"
psql -h $DB_HOST -p $DB_PORT -U $DB_USER -d $DB_NAME -f src/main/resources/db/seeds/seed_auth_and_business_only.sql

if [ $? -eq 0 ]; then
    echo ""
    echo -e "${GREEN}========================================${NC}"
    echo -e "${GREEN}✅ DATABASE RESET COMPLETE${NC}"
    echo -e "${GREEN}========================================${NC}"
    echo ""
    echo -e "${GREEN}Seeded Data:${NC}"
    echo "  ✓ 4 Users (superadmin, bootstrap, 2 business owners)"
    echo "  ✓ 2 Businesses (Acme SARL, Boune SARL)"
    echo "  ✓ 2 Business Settings (configured for Morocco)"
    echo "  ✓ 6 Numbering Sequences (3 per business)"
    echo ""
    echo -e "${BLUE}Login Credentials:${NC}"
    echo "  • Superadmin: admin@bizsecure.ma / Admin@123"
    echo "  • Acme Owner: owner@acme.ma / Acme@123"
    echo "  • Boune Owner: owner@boune.ma / Boune@123"
    echo ""
    echo -e "${YELLOW}Next Steps:${NC}"
    echo "  1. Start the backend: ./mvnw spring-boot:run"
    echo "  2. Start the frontend: cd ../web-client && npm run dev"
    echo "  3. Login with one of the credentials above"
    echo "  4. Test the Business Settings API"
    echo ""
else
    echo -e "${RED}✗ Error running seed script${NC}"
    exit 1
fi

# Display verification queries
echo -e "${BLUE}Verification Queries:${NC}"
echo ""
psql -h $DB_HOST -p $DB_PORT -U $DB_USER -d $DB_NAME <<EOF
SELECT 
    '👤 Users:' as category,
    COUNT(*)::text as count,
    STRING_AGG(DISTINCT role, ', ') as details
FROM users
UNION ALL
SELECT 
    '🏢 Businesses:' as category,
    COUNT(*)::text as count,
    STRING_AGG(business_name, ', ') as details
FROM businesses
UNION ALL
SELECT 
    '⚙️  Settings:' as category,
    COUNT(*)::text as count,
    STRING_AGG(default_currency, ', ') as details
FROM business_settings
UNION ALL
SELECT 
    '🔢 Sequences:' as category,
    COUNT(*)::text as count,
    STRING_AGG(DISTINCT sequence_type::text, ', ') as details
FROM numbering_sequences;
EOF

echo ""
echo -e "${GREEN}Ready for testing! 🚀${NC}"

