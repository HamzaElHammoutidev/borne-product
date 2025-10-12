# BizSecure Portal - Entity Relationship Diagram

## Core System Architecture

```mermaid
erDiagram
    USERS ||--o{ BUSINESSES : owns
    USERS }o--|| BUSINESSES : "belongs to"
    BUSINESSES ||--|| BUSINESS_SETTINGS : has
    
    BUSINESSES ||--o{ CLIENTS : has
    BUSINESSES ||--o{ PRODUCT_CATEGORIES : has
    BUSINESSES ||--o{ PRODUCTS : has
    BUSINESSES ||--o{ QUOTES : has
    BUSINESSES ||--o{ INVOICES : has
    BUSINESSES ||--o{ NUMBERING_SEQUENCES : has
    BUSINESSES ||--o{ STOCK_MOVEMENTS : has
    
    USERS {
        uuid id PK
        varchar email UK
        varchar password
        varchar name
        varchar role
        uuid business_id FK
        timestamp last_login
        boolean is_active
        jsonb preferences
    }
    
    BUSINESSES {
        uuid id PK
        varchar business_name
        text address
        varchar tax_id
        varchar phone
        varchar email
        varchar website
        varchar logo
        varchar ice
        varchar rc
        varchar cnss
        varchar if_field
        varchar patent
        uuid owner_id FK
        boolean is_active
        varchar subscription_status
    }
    
    BUSINESS_SETTINGS {
        uuid id PK
        uuid business_id FK "UK"
        integer default_vat_rate
        varchar default_currency
        integer quote_validity_days
        integer invoice_payment_terms
        text email_signature
        text footer_text
        boolean enable_payment_reminders
        boolean enable_low_stock_alerts
    }
```

## Client & Product Management

```mermaid
erDiagram
    BUSINESSES ||--o{ CLIENTS : has
    BUSINESSES ||--o{ PRODUCT_CATEGORIES : has
    PRODUCT_CATEGORIES ||--o{ PRODUCTS : contains
    PRODUCT_CATEGORIES ||--o{ PRODUCT_CATEGORIES : "parent-child"
    PRODUCTS ||--o{ STOCK_MOVEMENTS : tracks
    
    CLIENTS {
        uuid id PK
        uuid business_id FK
        varchar name
        varchar email
        varchar phone
        text address
        varchar ice
        varchar rc
        varchar contact_person
        varchar client_type
        text[] tags
        boolean is_encrypted
        decimal total_invoiced
        decimal total_paid
        decimal outstanding_balance
    }
    
    PRODUCT_CATEGORIES {
        uuid id PK
        uuid business_id FK
        varchar name
        text description
        uuid parent_category_id FK
        integer sort_order
        boolean is_active
    }
    
    PRODUCTS {
        uuid id PK
        uuid business_id FK
        uuid category_id FK
        varchar name
        varchar code UK
        text description
        varchar type
        decimal unit_price
        decimal cost_price
        integer vat_rate
        varchar unit
        integer stock_quantity
        integer stock_alert_threshold
        varchar sku UK
        varchar barcode
        boolean is_active
        boolean track_inventory
        text[] tags
    }
    
    STOCK_MOVEMENTS {
        uuid id PK
        uuid business_id FK
        uuid product_id FK
        varchar movement_type
        decimal quantity
        decimal unit_cost
        decimal previous_quantity
        decimal new_quantity
        varchar reference
        varchar document_type
        uuid document_id
        timestamp movement_date
        uuid user_id FK
    }
```

## Quote & Invoice Management

```mermaid
erDiagram
    CLIENTS ||--o{ QUOTES : receives
    CLIENTS ||--o{ INVOICES : receives
    QUOTES ||--o{ QUOTE_ITEMS : contains
    QUOTES ||--o| INVOICES : "converts to"
    INVOICES ||--o{ INVOICE_ITEMS : contains
    INVOICES ||--o{ PAYMENTS : receives
    INVOICE_ITEMS }o--|| STOCK_MOVEMENTS : creates
    PRODUCTS ||--o{ QUOTE_ITEMS : references
    PRODUCTS ||--o{ INVOICE_ITEMS : references
    
    QUOTES {
        uuid id PK
        uuid business_id FK
        uuid client_id FK
        varchar quote_number UK
        varchar title
        date issue_date
        date valid_until
        varchar status
        decimal subtotal
        decimal total_vat
        decimal discount_amount
        decimal total_amount
        varchar currency
        text payment_terms
        text notes
        boolean converted_to_invoice
        uuid invoice_id FK
        integer version
    }
    
    QUOTE_ITEMS {
        uuid id PK
        uuid quote_id FK
        uuid product_id FK
        varchar description
        decimal quantity
        decimal unit_price
        varchar unit
        integer vat_rate
        decimal vat_amount
        decimal line_total
        decimal discount_amount
        integer sort_order
        boolean is_optional
    }
    
    INVOICES {
        uuid id PK
        uuid business_id FK
        uuid client_id FK
        uuid quote_id FK
        varchar invoice_number UK
        varchar title
        date issue_date
        date due_date
        varchar status
        varchar payment_status
        varchar priority
        decimal subtotal
        decimal total_vat
        decimal discount_amount
        decimal total_amount
        decimal paid_amount
        decimal remaining_amount
        varchar currency
        text payment_terms
        text notes
        boolean is_recurring
        varchar recurring_frequency
        integer version
    }
    
    INVOICE_ITEMS {
        uuid id PK
        uuid invoice_id FK
        uuid product_id FK
        varchar description
        decimal quantity
        decimal unit_price
        varchar unit
        integer vat_rate
        decimal vat_amount
        decimal line_total
        decimal discount_amount
        integer sort_order
        boolean stock_updated
        uuid stock_movement_id FK
    }
    
    PAYMENTS {
        uuid id PK
        uuid invoice_id FK
        uuid business_id FK
        decimal amount
        date payment_date
        varchar payment_method
        varchar reference
        varchar transaction_id
        varchar status
        boolean cleared
        text notes
        uuid recorded_by FK
    }
```

## Document Numbering System

```mermaid
erDiagram
    BUSINESSES ||--o{ NUMBERING_SEQUENCES : configures
    NUMBERING_SEQUENCES ||--o{ DOCUMENT_NUMBERS : generates
    USERS ||--o{ DOCUMENT_NUMBERS : issues
    
    NUMBERING_SEQUENCES {
        uuid id PK
        uuid business_id FK
        varchar sequence_type
        varchar prefix
        varchar suffix
        integer current_number
        integer seq_length
        varchar format_pattern
        integer sequence_year
        boolean annual_reset
        varchar assignment_mode
        boolean is_active
    }
    
    DOCUMENT_NUMBERS {
        uuid id PK
        uuid business_id FK
        uuid sequence_id FK
        varchar doc_type
        integer doc_year
        varchar prefix
        integer seq
        varchar number UK
        uuid document_id
        varchar document_table
        varchar status
        timestamp issued_at
        uuid issued_by FK
        timestamp confirmed_at
        uuid confirmed_by FK
        timestamp cancelled_at
        uuid cancelled_by FK
        text cancellation_reason
    }
```

## Audit & Logging System

```mermaid
erDiagram
    BUSINESSES ||--o{ NUMBERING_AUDIT : tracks
    BUSINESSES ||--o{ ACTIVITY_LOGS : tracks
    USERS ||--o{ NUMBERING_AUDIT : performs
    USERS ||--o{ ACTIVITY_LOGS : performs
    
    NUMBERING_AUDIT {
        uuid id PK
        uuid business_id FK
        varchar doc_type
        varchar action
        uuid sequence_id FK
        uuid document_number_id FK
        jsonb payload_before
        jsonb payload_after
        uuid actor_id FK
        varchar actor_role
        varchar ip_address
        text user_agent
    }
    
    ACTIVITY_LOGS {
        uuid id PK
        uuid business_id FK
        uuid user_id FK
        varchar action
        varchar entity_type
        uuid entity_id
        text description
        jsonb changes
        jsonb old_values
        jsonb new_values
        varchar ip_address
        text user_agent
        varchar status
    }
```

## Notification & Communication System

```mermaid
erDiagram
    BUSINESSES ||--o{ NOTIFICATIONS : sends
    BUSINESSES ||--o{ EMAIL_QUEUE : sends
    USERS ||--o{ NOTIFICATIONS : receives
    
    NOTIFICATIONS {
        uuid id PK
        uuid business_id FK
        uuid user_id FK
        varchar type
        varchar title
        text message
        varchar entity_type
        uuid entity_id
        varchar action_url
        varchar action_text
        boolean is_read
        timestamp read_at
        varchar priority
        jsonb metadata
    }
    
    EMAIL_QUEUE {
        uuid id PK
        uuid business_id FK
        varchar to_email
        varchar cc_email
        varchar from_email
        varchar subject
        text body_html
        text body_text
        varchar template_name
        jsonb template_data
        jsonb attachments
        varchar entity_type
        uuid entity_id
        varchar status
        integer priority
        integer attempts
        timestamp scheduled_at
        timestamp sent_at
        text last_error
    }
```

## Relationship Summary

### One-to-Many Relationships (35)

**BUSINESSES has many:**
- users
- clients
- product_categories
- products
- stock_movements
- quotes
- invoices
- numbering_sequences
- document_numbers
- numbering_audit
- activity_logs
- notifications
- email_queue

**CLIENTS has many:**
- quotes
- invoices

**PRODUCT_CATEGORIES has many:**
- products
- product_categories (self-referencing)

**PRODUCTS has many:**
- stock_movements
- quote_items
- invoice_items

**QUOTES has many:**
- quote_items

**INVOICES has many:**
- invoice_items
- payments
- invoices (recurring, self-referencing)

**NUMBERING_SEQUENCES has many:**
- document_numbers

**USERS has many:**
- businesses (as owner)
- stock_movements (as actor)
- document_numbers (as issuer)
- numbering_audit (as actor)
- activity_logs (as actor)
- notifications

### One-to-One Relationships (2)

1. **BUSINESSES ↔ BUSINESS_SETTINGS**
   - Each business has exactly one settings record
   
2. **QUOTES → INVOICES** (conversion tracking)
   - A quote can be converted to one invoice

### Many-to-One Relationships (45)

All reverse relationships of the one-to-many above, plus:

**Foreign Key References:**
- USERS → BUSINESSES (business_id)
- BUSINESSES → USERS (owner_id)
- CLIENTS → BUSINESSES, USERS (created_by, updated_by)
- PRODUCTS → PRODUCT_CATEGORIES, USERS
- QUOTES → CLIENTS, USERS, INVOICES
- INVOICES → CLIENTS, QUOTES, USERS
- PAYMENTS → INVOICES, USERS

## Key Cascade Behaviors

### CASCADE (Delete Children)
- BUSINESSES → all related entities
- INVOICES → invoice_items, payments
- QUOTES → quote_items
- PRODUCT_CATEGORIES → products (SET NULL)

### RESTRICT (Prevent Deletion)
- BUSINESSES ← USERS (owner)
- CLIENTS ← INVOICES, QUOTES
- PRODUCTS ← STOCK_MOVEMENTS
- USERS ← STOCK_MOVEMENTS

### SET NULL (Nullify Reference)
- PRODUCTS → QUOTE_ITEMS, INVOICE_ITEMS
- QUOTES → INVOICES (conversion)
- USERS → ACTIVITY_LOGS, CLIENTS, PRODUCTS

## Indexes Overview

### Primary Indexes (24)
- All tables have UUID primary keys

### Unique Constraints
- User email (global)
- Client email (per business, optional)
- Product code (per business)
- Product SKU (per business)
- Quote number (per business + year)
- Invoice number (per business + year)
- Document number (per business + type + year + seq)

### Foreign Key Indexes (45+)
- All foreign keys are indexed

### Performance Indexes (30+)
- Status fields
- Date fields (with DESC)
- Active filters
- Search fields (trigram)
- Tags (GIN)

### Filtered Indexes (3)
- Active records only
- Overdue invoices
- Low stock products

## Data Flow Examples

### Quote to Invoice Conversion Flow

```
1. QUOTE created → QUOTE_ITEMS added
2. QUOTE status changed to ACCEPTED
3. INVOICE created with quote_id reference
4. INVOICE_ITEMS copied from QUOTE_ITEMS
5. QUOTE.converted_to_invoice = TRUE
6. QUOTE.invoice_id = new invoice ID
7. STOCK_MOVEMENTS created for each INVOICE_ITEM
8. PRODUCTS.stock_quantity updated
```

### Payment Processing Flow

```
1. PAYMENT created with invoice_id
2. INVOICE.paid_amount += PAYMENT.amount
3. Trigger calculates INVOICE.remaining_amount
4. Trigger updates INVOICE.payment_status
5. If fully paid: INVOICE.status = PAID
6. Trigger updates CLIENT totals
7. NOTIFICATION created for user
8. EMAIL_QUEUE entry created for receipt
```

### Product Sale Flow

```
1. INVOICE_ITEM created with product_id
2. STOCK_MOVEMENT created (type: SALE)
3. PRODUCTS.stock_quantity decreased
4. PRODUCTS.total_sold_quantity increased
5. PRODUCTS.last_sold_date updated
6. If stock < threshold: NOTIFICATION created
```

---

**Diagram Version:** 1.0  
**Schema Version:** 1.0.0  
**Format:** Mermaid ERD


