# BizSecure Portal - Database Schema Documentation

## Overview

This document provides comprehensive documentation for the BizSecure Portal database schema. The schema is designed for an enterprise-level invoice management system with support for multi-business operations, inventory management, and comprehensive audit trails.

**Schema Version:** 1.0.0  
**Target Database:** PostgreSQL (H2 compatible for development)  
**Last Updated:** Based on Frontend & Backend Implementation Analysis

---

## Table of Contents

1. [Core Tables](#core-tables)
2. [Business & Organization](#business--organization)
3. [Client Management](#client-management)
4. [Product & Inventory](#product--inventory)
5. [Quote Management](#quote-management)
6. [Invoice Management](#invoice-management)
7. [Document Numbering System](#document-numbering-system)
8. [Audit & Logging](#audit--logging)
9. [Notification & Communication](#notification--communication)
10. [Database Relationships](#database-relationships)
11. [Indexes & Performance](#indexes--performance)
12. [Triggers & Automation](#triggers--automation)
13. [Views & Reporting](#views--reporting)

---

## Core Tables

### users
**Purpose:** Stores all system users with role-based access control

**Key Features:**
- Supports multiple roles: SUPERADMIN, ADMIN, USER, MANAGER, ACCOUNTANT, STOCK_MANAGER, VIEWER
- Email verification support
- User preferences stored as JSONB
- Last login tracking
- Profile picture support

**Important Fields:**
- `role`: User's system role (affects permissions)
- `business_id`: Links user to their business (NULL for superadmins)
- `preferences`: JSON object for user settings (theme, language, notifications)
- `email_verified`: Boolean flag for email verification status

**Indexes:**
- Email (unique)
- Business ID
- Role
- Active users

### password_reset_tokens
**Purpose:** Manages password reset functionality

**Key Features:**
- Time-limited tokens
- One-time use tracking
- IP address and user agent logging
- Automatic expiration

---

## Business & Organization

### businesses
**Purpose:** Stores business/company information

**Key Features:**
- **Moroccan Compliance Fields:**
  - `ice`: Identifiant Commun de l'Entreprise (Tax ID)
  - `rc`: Registre de Commerce (Commercial Register)
  - `cnss`: Caisse Nationale de Sécurité Sociale
  - `if_field`: Identifiant Fiscal
  - `patent`: Patent/License number

- **Subscription Management:**
  - Status tracking (ACTIVE, TRIAL, SUSPENDED, CANCELLED, EXPIRED)
  - Plan levels (BASIC, PROFESSIONAL, ENTERPRISE, CUSTOM)
  - Expiration date tracking

- **Localization:**
  - Timezone support
  - Locale settings
  - Fiscal year configuration

**Indexes:**
- Owner ID
- ICE number
- Active businesses
- Subscription status

### business_settings
**Purpose:** Stores configurable business settings

**Key Features:**
- **Tax & Currency:**
  - Default VAT rate
  - Primary and secondary currency
  
- **Document Settings:**
  - Quote validity period
  - Invoice payment terms
  - Template preferences
  
- **Notifications:**
  - Payment reminders configuration
  - Low stock alerts
  - Overdue notifications
  
- **Feature Flags:**
  - Multi-currency support
  - Partial payments
  - Recurring invoices
  - Expense tracking
  - Time tracking

---

## Client Management

### clients
**Purpose:** Stores customer/client information with encryption support

**Key Features:**
- **Encryption Support:**
  - Sensitive fields can be encrypted
  - Encryption version tracking
  - Fields: name, email, phone, address, ICE, RC

- **Moroccan Business Identifiers:**
  - ICE and RC numbers
  - Tax exempt status

- **Client Categorization:**
  - Type: INDIVIDUAL, COMPANY, GOVERNMENT, NGO, OTHER
  - Industry classification
  - Tags for flexible categorization

- **Financial Tracking:**
  - Total invoiced amount
  - Total paid amount
  - Outstanding balance
  - Last invoice date

**Indexes:**
- Business ID
- Email
- ICE number
- Name (trigram for fuzzy search)
- Tags (GIN index)
- Active clients

---

## Product & Inventory

### product_categories
**Purpose:** Product categorization with hierarchical support

**Key Features:**
- Parent-child relationships
- Sort ordering
- Icon and color customization
- Active/inactive status

### products
**Purpose:** Comprehensive product and service catalog

**Key Features:**
- **Product Types:**
  - PRODUCT: Physical items
  - SERVICE: Services
  - BUNDLE: Product bundles
  - DIGITAL: Digital products

- **Pricing:**
  - Unit price and cost price
  - Currency support
  - VAT rate per product

- **Inventory Management:**
  - Stock quantity tracking
  - Alert thresholds
  - Min/max levels
  - Reorder points
  - Backorder support
  - Negative stock option

- **Product Attributes:**
  - SKU and barcode
  - Brand and model
  - Weight and dimensions
  - Warranty information

- **Sales Tracking:**
  - Total sold quantity
  - Last sold date
  - Last purchased date

**Indexes:**
- Business ID
- Category ID
- Code (unique per business)
- SKU (unique per business)
- Barcode
- Type
- Name (trigram for fuzzy search)
- Tags
- Low stock (filtered index)

### stock_movements
**Purpose:** Complete audit trail of all inventory movements

**Key Features:**
- **Movement Types:**
  - PURCHASE, SALE, RETURN_CUSTOMER, RETURN_SUPPLIER
  - ADJUSTMENT, TRANSFER, PRODUCTION, CONSUMPTION
  - DAMAGE, LOSS, FOUND, INITIAL_STOCK

- **Tracking:**
  - Previous and new quantity
  - Unit cost
  - Reference document
  - Location tracking (optional)

- **Audit Trail:**
  - User who made the movement
  - Movement date
  - Document reference

**Indexes:**
- Business ID
- Product ID
- Movement type
- Date (descending)
- Document reference
- User ID

---

## Quote Management

### quotes
**Purpose:** Customer quotes/proposals with comprehensive tracking

**Key Features:**
- **Status Management:**
  - DRAFT, SENT, ACCEPTED, REJECTED, EXPIRED, CANCELLED, ARCHIVED
  - Status change tracking (who and when)

- **Financial Details:**
  - Subtotal, VAT, discounts
  - Multi-currency support

- **Terms:**
  - Payment terms
  - Delivery terms
  - Terms and conditions
  - Internal notes

- **Conversion Tracking:**
  - Link to converted invoice
  - Conversion date

- **Versioning:**
  - Version number for quote revisions
  - Template support

**Indexes:**
- Business ID
- Client ID
- Quote number (unique per business)
- Status
- Issue date
- Valid until date
- Invoice ID (conversion tracking)
- Tags

### quote_items
**Purpose:** Line items for quotes

**Key Features:**
- Product reference (optional)
- Quantity, unit price, VAT
- Discounts (amount or percentage)
- Optional items flag
- Sort ordering

---

## Invoice Management

### invoices
**Purpose:** Customer invoices with comprehensive payment tracking

**Key Features:**
- **Status Management:**
  - DRAFT, SENT, VIEWED, PAID, PARTIALLY_PAID, OVERDUE, CANCELLED, ARCHIVED, REFUNDED
  - Payment status separate from document status
  - Priority levels: LOW, MEDIUM, HIGH, URGENT

- **Financial Details:**
  - Subtotal, VAT, discounts
  - Shipping and adjustments
  - Multi-currency support

- **Payment Tracking:**
  - Paid amount
  - Remaining amount
  - Payment status
  - Last payment date

- **Recurring Invoices:**
  - Frequency support (DAILY, WEEKLY, MONTHLY, QUARTERLY, YEARLY)
  - Next generation date
  - End date
  - Parent invoice tracking

- **Document Tracking:**
  - Sent, viewed, downloaded timestamps
  - Version number

**Indexes:**
- Business ID
- Client ID
- Quote ID
- Invoice number (unique per business)
- Status
- Payment status
- Issue date
- Due date
- Priority
- Tags
- Recurring flag
- Overdue (filtered index)

### invoice_items
**Purpose:** Line items for invoices with stock tracking

**Key Features:**
- Similar to quote items
- Stock update tracking
- Link to stock movement

### payments
**Purpose:** Payment records for invoices

**Key Features:**
- **Payment Methods:**
  - BANK_TRANSFER, CASH, CHECK, CREDIT_CARD, DEBIT_CARD
  - PAYPAL, STRIPE, MOBILE_MONEY, CRYPTOCURRENCY, OTHER

- **Payment Status:**
  - PENDING, COMPLETED, FAILED, CANCELLED, REFUNDED

- **Tracking:**
  - Payment date
  - Reference number
  - Transaction ID
  - Check number
  - Bank name
  - Cleared status

- **Attachments:**
  - Receipt URL

**Indexes:**
- Invoice ID
- Business ID
- Payment date
- Payment method
- Status
- Recorded by

---

## Document Numbering System

### numbering_sequences
**Purpose:** Manages automatic document numbering

**Key Features:**
- **Sequence Types:**
  - INVOICE, QUOTE, CREDIT_NOTE, PURCHASE_ORDER, DELIVERY_NOTE, RECEIPT

- **Configuration:**
  - Prefix and suffix
  - Current number
  - Sequence length (padding)
  - Format pattern (e.g., {year}-{prefix}-{number:05d})

- **Year-Based Sequencing:**
  - Annual reset option
  - Year tracking

- **Assignment Modes:**
  - ON_CREATE: Assign when document created
  - ON_ISSUE: Assign when document issued
  - ON_VALIDATE: Assign when document validated

**Unique Constraint:** business_id + sequence_type + year + prefix

**Indexes:**
- Business ID
- Sequence type
- Year
- Active sequences

### document_numbers
**Purpose:** Complete audit trail of all generated document numbers

**Key Features:**
- **Number Tracking:**
  - Document type
  - Year, prefix, sequence
  - Full formatted number

- **Status:**
  - RESERVED: Number reserved but not used
  - ISSUED: Number assigned to document
  - CONFIRMED: Document finalized
  - CANCELLED: Number cancelled
  - VOIDED: Document voided

- **Document Reference:**
  - Link to actual document
  - Document table name

- **Audit Trail:**
  - Issued by/at
  - Confirmed by/at
  - Cancelled by/at with reason

**Unique Constraint:** business_id + doc_type + doc_year + prefix + seq

**Indexes:**
- Business ID
- Sequence ID
- Number
- Document reference
- Status
- Issue date

---

## Audit & Logging

### numbering_audit
**Purpose:** Comprehensive audit trail for numbering operations

**Key Features:**
- **Action Types:**
  - SEQUENCE_CREATED, SEQUENCE_UPDATED, SEQUENCE_RESET, SEQUENCE_DEACTIVATED
  - NUMBER_GENERATED, NUMBER_RESERVED, NUMBER_CONFIRMED, NUMBER_CANCELLED
  - NUMBER_VOIDED, GAP_DETECTED, DUPLICATE_DETECTED

- **Change Tracking:**
  - Before and after state (JSONB)

- **Actor Information:**
  - User ID and role
  - IP address
  - User agent

### activity_logs
**Purpose:** General system activity logging

**Key Features:**
- **Entity Types:**
  - USER, BUSINESS, CLIENT, PRODUCT, CATEGORY
  - QUOTE, INVOICE, PAYMENT, STOCK_MOVEMENT, SETTINGS

- **Change Tracking:**
  - Old and new values
  - Changes summary

- **Request Context:**
  - IP address, user agent
  - Request method and path

- **Status:**
  - SUCCESS, FAILED, PENDING

**Indexes:**
- Business ID
- User ID
- Entity reference
- Action type
- Created date

---

## Notification & Communication

### notifications
**Purpose:** User notifications for system events

**Key Features:**
- **Notification Types:**
  - INVOICE_OVERDUE, PAYMENT_RECEIVED
  - QUOTE_ACCEPTED, QUOTE_REJECTED
  - LOW_STOCK, STOCK_OUT
  - USER_MENTION, SYSTEM_UPDATE, REMINDER, OTHER

- **Priority Levels:**
  - LOW, NORMAL, HIGH, URGENT

- **Status Tracking:**
  - Read/unread
  - Expiration date

- **Actions:**
  - Action URL
  - Action text

### email_queue
**Purpose:** Outgoing email queue with retry logic

**Key Features:**
- **Email Details:**
  - To, CC, BCC
  - From name and email
  - Reply-to

- **Content:**
  - HTML and text body
  - Template support
  - Attachments (JSONB)

- **Status:**
  - PENDING, SENDING, SENT, DELIVERED, FAILED, CANCELLED

- **Tracking:**
  - Sent, delivered, opened, clicked timestamps

- **Retry Logic:**
  - Attempt counter
  - Max attempts
  - Error tracking

- **Priority:**
  - 1-10 scale (1 = highest)

---

## Database Relationships

### Relationship Overview

```
businesses (1) ──┬─── (N) users
                 ├─── (1) business_settings
                 ├─── (N) clients
                 ├─── (N) product_categories
                 ├─── (N) products
                 ├─── (N) quotes
                 ├─── (N) invoices
                 ├─── (N) numbering_sequences
                 └─── (N) stock_movements

clients (1) ────┬─── (N) quotes
                └─── (N) invoices

products (1) ───┬─── (N) stock_movements
                ├─── (N) quote_items
                └─── (N) invoice_items

quotes (1) ─────┬─── (N) quote_items
                └─── (1) invoices (conversion)

invoices (1) ───┬─── (N) invoice_items
                ├─── (N) payments
                └─── (N) invoices (recurring parent)

invoice_items (1) ─── (1) stock_movements

numbering_sequences (1) ─── (N) document_numbers
```

### Key Relationships

**ON DELETE Behaviors:**
- **CASCADE:** Child records deleted with parent
  - Business → Clients, Products, Invoices, etc.
  - Invoice → Invoice Items, Payments
  - Quote → Quote Items
  
- **RESTRICT:** Prevents deletion if child records exist
  - Users (owner) ← Business
  - Client ← Invoices, Quotes
  - Product ← Stock Movements
  
- **SET NULL:** Sets FK to NULL on parent deletion
  - Product → Invoice Items, Quote Items
  - Quote → Invoices (conversion tracking)
  - User → Activity Logs

---

## Indexes & Performance

### Index Strategy

**1. Primary Keys:**
- All tables use UUID primary keys
- Generated using `gen_random_uuid()`

**2. Foreign Key Indexes:**
- All foreign keys have corresponding indexes
- Optimizes joins and referential integrity checks

**3. Unique Constraints:**
- Email addresses
- Document numbers (per business)
- Product codes/SKUs (per business)
- Numbering sequences (per business/type/year)

**4. Performance Indexes:**
- Status fields (with filtered indexes for active records)
- Date fields (with DESC for recent-first queries)
- Search fields (with trigram indexes for fuzzy search)
- Tags (with GIN indexes for array search)

**5. Composite Indexes:**
- Overdue invoices: (due_date, status) WHERE status NOT IN (...)
- Low stock: (stock_quantity) WHERE track_inventory AND stock_quantity < alert_threshold

### Full-Text Search

**Trigram Indexes (pg_trgm extension):**
- Client names
- Product names
- Fuzzy search support

**GIN Indexes:**
- Tags arrays
- JSONB fields (preferences, metadata)

---

## Triggers & Automation

### Updated At Triggers

**Function:** `update_updated_at_column()`

**Applied To:**
- users, businesses, business_settings
- clients, product_categories, products
- quotes, quote_items, invoices, invoice_items
- payments, numbering_sequences, document_numbers
- email_queue

**Purpose:** Automatically updates `updated_at` timestamp on row modification

### Business Logic Triggers

**1. Calculate Invoice Remaining Amount**
- **Trigger:** `update_invoice_remaining`
- **Function:** `calculate_invoice_remaining()`
- **Purpose:** 
  - Calculates remaining_amount = total_amount - paid_amount
  - Updates payment_status based on amounts

**2. Update Client Totals**
- **Trigger:** `update_client_totals_on_invoice`
- **Function:** `update_client_totals()`
- **Purpose:**
  - Updates last_invoice_date
  - Calculates total_invoiced
  - Calculates total_paid
  - Calculates outstanding_balance

**3. Update Product Sales Statistics**
- **Trigger:** `update_product_sales_stats_trigger`
- **Function:** `update_product_sales_stats()`
- **Purpose:**
  - Updates total_sold_quantity
  - Updates last_sold_date

---

## Views & Reporting

### v_overdue_invoices
**Purpose:** All overdue invoices with business and client details

**Includes:**
- Invoice details
- Business name
- Client name and email
- Days overdue calculation

**Filter:** Unpaid invoices past due date

### v_low_stock_products
**Purpose:** Products with stock at or below alert threshold

**Includes:**
- Product details
- Business name
- Category name

**Filter:** Active products with inventory tracking enabled

### v_recent_payments
**Purpose:** Payments from the last 30 days

**Includes:**
- Payment details
- Invoice number
- Business and client names
- User who recorded payment

### v_business_stats
**Purpose:** Comprehensive business statistics dashboard

**Metrics:**
- **Invoice Counts:**
  - Total, draft, sent, paid, overdue
  
- **Financial:**
  - Total invoiced
  - Total paid
  - Outstanding amount
  - Overdue amount
  
- **Entities:**
  - Active clients
  - Active products
  - Low stock products

---

## Data Integrity Features

### Check Constraints

**1. Status Values:**
- User roles
- Invoice/quote statuses
- Payment methods
- Movement types

**2. Value Ranges:**
- VAT rates (0-100%)
- Discount percentages (0-100%)
- Priority levels (1-10)
- Amounts (>= 0)

**3. Format Validations:**
- Email format (regex)
- Website format (URL)

### Unique Constraints

**Per Business:**
- Client email (optional)
- Product code
- Product SKU
- Document numbers (quote_number, invoice_number)
- Category names
- Numbering sequences (type + year + prefix)

**Global:**
- User email
- Password reset tokens

---

## Best Practices

### Performance

1. **Use Prepared Statements:** Prevent SQL injection and improve performance
2. **Batch Operations:** Use batch inserts for multiple records
3. **Index Maintenance:** Regular VACUUM ANALYZE on PostgreSQL
4. **Connection Pooling:** Use HikariCP or similar
5. **Query Optimization:** Use EXPLAIN ANALYZE for slow queries

### Security

1. **Encryption:** 
   - Client sensitive data encryption
   - Password hashing (BCrypt)
   - Token generation (secure random)

2. **Access Control:**
   - Row-level security with business_id
   - Role-based permissions
   - Audit logging for sensitive operations

3. **Data Validation:**
   - Check constraints at database level
   - Application-level validation
   - Input sanitization

### Maintenance

1. **Regular Backups:**
   - Daily full backups
   - Transaction log backups
   - Test restore procedures

2. **Monitoring:**
   - Query performance
   - Index usage
   - Table sizes
   - Connection pool metrics

3. **Archiving:**
   - Archive old invoices/quotes
   - Purge old activity logs
   - Clean expired tokens

---

## Migration Strategy

### From Existing System

1. **Data Export:** Extract data from current system
2. **Data Transformation:** Map fields to new schema
3. **Data Validation:** Verify data integrity
4. **Import:** Load data using batch operations
5. **Verification:** Compare counts and totals
6. **Cutover:** Switch to new system

### Schema Updates

**Use Flyway or Liquibase for versioned migrations:**
- V1.0.0: Initial schema
- V1.1.0: Add new fields
- V1.2.0: Add new tables

---

## Appendix

### Moroccan Business Identifiers

- **ICE:** Identifiant Commun de l'Entreprise (15 digits)
- **RC:** Registre de Commerce (unique per region)
- **CNSS:** Caisse Nationale de Sécurité Sociale (social security number)
- **IF:** Identifiant Fiscal (tax identifier)
- **Patent:** Business license/patent number

### Currency Codes (ISO 4217)

- **MAD:** Moroccan Dirham (default)
- **EUR:** Euro
- **USD:** US Dollar
- **GBP:** British Pound
- **CAD:** Canadian Dollar

### Supported Payment Methods

- **BANK_TRANSFER:** Bank wire transfer
- **CASH:** Cash payment
- **CHECK:** Check/cheque payment
- **CREDIT_CARD:** Credit card
- **DEBIT_CARD:** Debit card
- **PAYPAL:** PayPal
- **STRIPE:** Stripe payment gateway
- **MOBILE_MONEY:** Mobile money (M-Pesa, etc.)
- **CRYPTOCURRENCY:** Cryptocurrency
- **OTHER:** Other payment methods

---

## Support & Maintenance

For questions or issues with the database schema:
- Review this documentation
- Check the inline SQL comments
- Consult the application documentation
- Review the entity models in the codebase

---

**Document Version:** 1.0  
**Schema Version:** 1.0.0  
**Last Updated:** Based on codebase analysis


