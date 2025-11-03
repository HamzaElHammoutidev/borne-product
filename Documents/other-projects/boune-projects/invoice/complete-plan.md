# Complete End-to-End Demo Data Seeding Implementation

## Overview

Create a comprehensive seeding system that generates realistic, interconnected demo data across all modules following actual business workflows. The seeder will create 2-3 businesses with complete data chains from clients through credit notes.

## Architecture Approach

### New Comprehensive Seeder

- Create `CompleteDemoDataSeeder.java` that orchestrates all module seeders
- Replace/enhance existing `BizSecurePortalInvoiceSeeder` approach
- Ensure proper dependency order and referential integrity
- Use realistic Moroccan business scenarios with proper dates and amounts

## Data Flow & Relationships

```
Users (already seeded)
  ↓
Businesses (already seeded - use 3 of the 15)
  ↓
Clients (5 per business = 15 total)
  ↓
Products (already seeded via CatalogDataSeeder)
  ↓
Quotes (2-3 per business = 6-9 total)
  ↓
Invoices (2-3 per business, some from quotes = 6-9 total)
  ↓
Payments (1-2 per invoice = 10-15 total)
  ↓
Credit Notes (1 per business = 3 total)
```

## Implementation Tasks

### 1. Create Main Comprehensive Seeder

**File**: `bizsecure-portal/apps/api-server/src/main/java/com/bizsecure/portal/infrastructure/seed/CompleteDemoDataSeeder.java`

- Create orchestrator seeder that coordinates all modules
- Check if demo data already exists (avoid duplicates)
- Seed in proper order with proper UUID references
- Use realistic Moroccan business data with proper dates
- Create realistic scenarios:
  - Paid invoices (PAID status)
  - Partially paid invoices (PARTIALLY_PAID status)
  - Overdue invoices (past due date)
  - Draft quotes
  - Accepted quotes converted to invoices
  - Credit notes for returned products

### 2. Enhance Client Seeder

**File**: `bizsecure-portal/apps/api-server/src/main/java/com/bizsecure/portal/module/client/infrastructure/persistence/seed/ClientDataSeeder.java`

- Add method `seedDemoClients(UUID businessId, int count)` 
- Create clients with Moroccan companies and individuals
- Include proper: ICE, RC, payment terms, credit limits
- Set realistic client types: COMPANY (60%), INDIVIDUAL (40%)
- Add client contacts for each

### 3. Create Quote Seeder

**File**: `bizsecure-portal/apps/api-server/src/main/java/com/bizsecure/portal/module/quote/infrastructure/persistence/seed/QuoteDataSeeder.java`

- Create new seeder for quotes
- Generate 2-3 quotes per business
- Link to real clients and products
- Include quote items (2-4 products per quote)
- Realistic statuses: DRAFT (33%), SENT (33%), ACCEPTED (34%)
- Use proper numbering sequence for quote numbers
- Set issue dates 30-60 days ago, valid_until dates appropriately

### 4. Create Invoice Seeder  

**File**: `bizsecure-portal/apps/api-server/src/main/java/com/bizsecure/portal/module/invoice/infrastructure/persistence/seed/InvoiceDataSeeder.java`

- Create new seeder for invoices (replace `BizSecurePortalInvoiceSeeder`)
- Generate 2-3 invoices per business
- 50% from quotes (converted), 50% standalone
- Link to real clients and products
- Include invoice items (2-4 products per invoice)
- Realistic statuses: PAID (40%), PARTIALLY_PAID (20%), SENT (20%), OVERDUE (20%)
- Use proper numbering sequence for invoice numbers
- Set issue dates 15-45 days ago, due dates based on payment terms
- Calculate proper totals with VAT (20% Morocco rate)

### 5. Create Payment Seeder

**File**: `bizsecure-portal/apps/api-server/src/main/java/com/bizsecure/portal/module/invoice/infrastructure/persistence/seed/PaymentDataSeeder.java`

- Create new seeder for payments
- Add 1-2 payments per invoice based on status
- Link to invoices properly
- Realistic payment methods: BANK_TRANSFER (60%), CASH (20%), CHECK (20%)
- Set payment dates between issue and current date
- Update invoice paid_amount and status accordingly
- Include payment references and notes

### 6. Create Credit Note Seeder

**File**: `bizsecure-portal/apps/api-server/src/main/java/com/bizsecure/portal/module/invoice/infrastructure/persistence/seed/CreditNoteDataSeeder.java`

- Create new seeder for credit notes
- Generate 1 credit note per business (3 total)
- Link to real invoices that are PAID or PARTIALLY_PAID
- Include credit note lines matching some invoice items
- Use proper numbering sequence for credit note numbers
- Realistic credit types: PRODUCT_RETURN (67%), FINANCIAL_CREDIT (33%)
- Set status to VALIDATED (can view in UI immediately)
- Set issue date 5-15 days after invoice payment

### 7. Update DataSeederConfig

**File**: `bizsecure-portal/apps/api-server/src/main/java/com/bizsecure/portal/config/DataSeederConfig.java`

- Add `CompleteDemoDataSeeder` autowiring
- Replace current transactional seeding logic
- Run comprehensive seeder when `seedTransactional=true`
- Add logging for complete demo data seeding
- Ensure proper error handling and rollback

### 8. Update Application Configuration

**File**: `bizsecure-portal/apps/api-server/src/main/resources/application-dev.yml`

- Keep `seeding.auth-business.enabled: true` (default)
- Set `seeding.transactional.enabled: true` to enable complete demo (default for dev)
- Add comments explaining complete demo data seeding

### 9. Create Seeding Documentation

**File**: `COMPLETE_DEMO_SEEDING.md`

- Document the complete seeding strategy
- Show data volume and relationships
- Provide verification queries
- Include sample data overview
- Add troubleshooting section

## Key Implementation Details

### Business Selection

Use 3 specific businesses from existing 15:

1. **BizSecure Portal** (ID: `123e4567-e89b-12d3-a456-426614174000`) - Technology
2. **TechMaghreb Solutions** (ID: `123e4567-e89b-12d3-a456-426614174001`) - Technology  
3. **Maroc Commerce & Distribution** (ID: `123e4567-e89b-12d3-a456-426614174003`) - Retail

### Realistic Client Names (Moroccan)

- Entreprise Alami SARL
- Société Bennani & Fils
- Cabinet Tazi Consulting
- Boutique El Fassi
- Mohamed Chraibi (Individual)

### Realistic Product Selection

Use products already seeded by `CatalogDataSeeder` for each business

### Date Strategy

- Quotes: Issue dates 30-60 days ago
- Invoices: Issue dates 15-45 days ago
- Payments: Between invoice issue and today
- Credit Notes: 5-15 days after invoice payment
- All use LocalDate/LocalDateTime appropriately

### Amount Strategy

- Quote amounts: 5,000 - 50,000 MAD
- Invoice amounts: Match quotes if converted, or similar range
- VAT: Always 20% (Morocco standard)
- Payments: Full for PAID, partial for PARTIALLY_PAID
- Credit notes: 10-30% of original invoice amount

### Numbering Sequence Usage

- Always use existing sequences for the business
- Call numbering service to get next numbers
- Don't hardcode numbers - use the sequence infrastructure
- Format: `2025-INV-00001`, `2025-QT-00001`, `2025-CN-00001`

## Testing & Verification

### Verification Steps

1. Check all tables have expected counts
2. Verify foreign key relationships are valid
3. Ensure invoice totals match items + VAT
4. Confirm payment amounts update invoice status
5. Validate credit notes reference existing invoices
6. Test UI displays all data correctly

### SQL Verification Queries

```sql
-- Business data summary
SELECT b.business_name, 
       COUNT(DISTINCT c.id) as clients,
       COUNT(DISTINCT q.id) as quotes,
       COUNT(DISTINCT i.id) as invoices,
       COUNT(DISTINCT p.id) as payments,
       COUNT(DISTINCT cn.id) as credit_notes
FROM businesses b
LEFT JOIN clients c ON c.business_id = b.id
LEFT JOIN quotes q ON q.business_id = b.id
LEFT JOIN invoices i ON i.business_id = b.id
LEFT JOIN payments p ON p.business_id = b.id
LEFT JOIN credit_notes cn ON cn.business_id = b.id
WHERE b.id IN (
    '123e4567-e89b-12d3-a456-426614174000',
    '123e4567-e89b-12d3-a456-426614174001', 
    '123e4567-e89b-12d3-a456-426614174003'
)
GROUP BY b.id, b.business_name;
```

## Expected Data Volume

- Businesses: 3 (selected from existing 15)
- Clients: 15 (5 per business)
- Products: Already seeded (~24 products)
- Quotes: 6-9 (2-3 per business)
- Quote Items: 18-36 (3-4 per quote)
- Invoices: 6-9 (2-3 per business)
- Invoice Items: 18-36 (3-4 per invoice)
- Payments: 10-15 (1-2 per invoice)
- Credit Notes: 3 (1 per business)
- Credit Note Lines: 3-9 (1-3 per credit note)

**Total new records: ~80-100 records**

## Success Criteria

- ✅ All seeders execute without errors
- ✅ All foreign key relationships valid
- ✅ Invoice totals correctly calculated
- ✅ Payment amounts correctly update invoices
- ✅ Credit notes properly reference invoices
- ✅ UI displays all data correctly in all modules
- ✅ Realistic business flow is evident
- ✅ Can navigate: Clients → Quotes → Invoices → Payments → Credit Notes
- ✅ No orphaned records or broken relationships
- ✅ Numbering sequences properly incremented

Create CompleteDemoDataSeeder.java orchestrator that coordinates all module seeders
Add seedDemoClients method to ClientDataSeeder for creating realistic Moroccan clients
Create QuoteDataSeeder.java with method to generate realistic quotes linked to clients and products
Create InvoiceDataSeeder.java to generate invoices (some from quotes, some standalone) with proper statuses
Create PaymentDataSeeder.java to add realistic payments that update invoice amounts and statuses
Create CreditNoteDataSeeder.java to generate credit notes linked to paid invoices
Update DataSeederConfig.java to integrate CompleteDemoDataSeeder into startup flow
Update application-dev.yml to enable transactional seeding by default for complete demo