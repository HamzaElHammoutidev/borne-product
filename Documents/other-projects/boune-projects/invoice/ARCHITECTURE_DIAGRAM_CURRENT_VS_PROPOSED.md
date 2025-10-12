# Architecture Diagrams: Current vs Proposed

## Current Architecture (BROKEN)

```
┌─────────────────────────────────────────────────────────────────────────┐
│                          INVOICE MODULE                                  │
│                                                                          │
│  ┌──────────────┐                                                       │
│  │   Invoice    │                                                       │
│  │   Service    │                                                       │
│  └──────┬───────┘                                                       │
│         │                                                                │
│         │ calls                                                          │
│         ▼                                                                │
│  ┌──────────────────┐                                                   │
│  │ InvoiceStockService │ ⚠️ "Stock movement not recorded!"             │
│  └──────┬───────────┘                                                   │
└─────────┼────────────────────────────────────────────────────────────────┘
          │
          │ updates
          ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                        SYSTEM 1: PRODUCTS                                │
│                                                                          │
│  ┌─────────────────────────────────────────────────────────────────┐   │
│  │ products table                                                   │   │
│  │ ─────────────────────────────────────────────────────────────── │   │
│  │ id                    UUID                                       │   │
│  │ name                  VARCHAR                                    │   │
│  │ sku                   VARCHAR  ⚠️ No FK to inventory!          │   │
│  │ stock_quantity        INTEGER  ✅ Updated by invoices           │   │
│  │ reorder_point         INTEGER                                    │   │
│  └─────────────────────────────────────────────────────────────────┘   │
│                                                                          │
│  Used for: Quotes, Invoices, Sales                                      │
│  Stock Tracking: Simple integer field                                   │
└──────────────────────────────────────────────────────────────────────────┘

           ❌ NO CONNECTION ❌

┌─────────────────────────────────────────────────────────────────────────┐
│                     SYSTEM 2: INVENTORY MODULE                           │
│                                                                          │
│  ┌─────────────────────────────────────────────────────────────────┐   │
│  │ inventory_items table                                            │   │
│  │ ─────────────────────────────────────────────────────────────── │   │
│  │ id                    UUID                                       │   │
│  │ name                  VARCHAR                                    │   │
│  │ sku                   VARCHAR  ⚠️ Same as products.sku!        │   │
│  │ ❌ NO product_id FK!                                            │   │
│  └─────────────────────────────────────────────────────────────────┘   │
│                     │                                                    │
│                     │ 1:N                                                │
│                     ▼                                                    │
│  ┌─────────────────────────────────────────────────────────────────┐   │
│  │ stock_levels table                                               │   │
│  │ ─────────────────────────────────────────────────────────────── │   │
│  │ id                      UUID                                     │   │
│  │ inventory_item_id       UUID → inventory_items                   │   │
│  │ warehouse_id            UUID → warehouse_locations               │   │
│  │ quantity_on_hand        DECIMAL ❌ Not synced with products!    │   │
│  │ quantity_reserved       DECIMAL                                  │   │
│  └─────────────────────────────────────────────────────────────────┘   │
│                     │                                                    │
│                     │ audit trail                                        │
│                     ▼                                                    │
│  ┌─────────────────────────────────────────────────────────────────┐   │
│  │ stock_movements table                                            │   │
│  │ ─────────────────────────────────────────────────────────────── │   │
│  │ id                    UUID                                       │   │
│  │ item_id               UUID → inventory_items (NOT products!)    │   │
│  │ warehouse_id          UUID                                       │   │
│  │ movement_type         VARCHAR                                    │   │
│  │ quantity              DECIMAL                                    │   │
│  │ previous_quantity     DECIMAL                                    │   │
│  │ new_quantity          DECIMAL                                    │   │
│  └─────────────────────────────────────────────────────────────────┘   │
│                                                                          │
│  Used for: Warehouse management, Stock transfers                        │
│  Stock Tracking: Multi-warehouse with full audit trail                  │
└──────────────────────────────────────────────────────────────────────────┘
```

## Problem Scenarios

### Scenario 1: Sell Product via Invoice
```
User creates invoice for 10 units of "Laptop X" (SKU: LAP-001)

┌─────────────────┐
│ Invoice Created │
└────────┬────────┘
         │
         ▼
┌──────────────────────────────┐
│ InvoiceStockService          │
│ decrementStockForInvoice()   │
└────────┬─────────────────────┘
         │
         ▼
┌──────────────────────────────┐
│ products.stock_quantity      │
│ 100 → 90  ✅                │
└──────────────────────────────┘

         ❌ BUT...

┌──────────────────────────────┐
│ inventory_items              │
│ No matching record!          │
└──────────────────────────────┘

┌──────────────────────────────┐
│ stock_levels                 │
│ Still shows 100  ❌          │
└──────────────────────────────┘

┌──────────────────────────────┐
│ stock_movements              │
│ No audit record created ❌   │
└──────────────────────────────┘

RESULT: 
  - Sales system: 90 units
  - Warehouse system: 100 units
  - Discrepancy: 10 units
```

### Scenario 2: Warehouse Transfer
```
User transfers 20 units from Warehouse A to Warehouse B

┌─────────────────────────────────┐
│ StockMovementApplicationService │
│ recordMovement()                 │
└────────┬────────────────────────┘
         │
         ▼
┌──────────────────────────────────┐
│ stock_levels (Warehouse A)       │
│ 50 → 30  ✅                     │
└──────────────────────────────────┘
         │
         ▼
┌──────────────────────────────────┐
│ stock_levels (Warehouse B)       │
│ 30 → 50  ✅                     │
└──────────────────────────────────┘
         │
         ▼
┌──────────────────────────────────┐
│ stock_movements                  │
│ TRANSFER_OUT + TRANSFER_IN ✅   │
└──────────────────────────────────┘

         ❌ BUT...

┌──────────────────────────────────┐
│ products.stock_quantity          │
│ Still shows 80  ❌              │
│ (should still be 80, total       │
│  unchanged, but NOT synced!)     │
└──────────────────────────────────┘

RESULT:
  - Warehouse totals correct (30 + 50 = 80)
  - Product table correct by coincidence
  - But NO link exists to verify!
```

---

## Proposed Architecture (FIXED)

```
┌─────────────────────────────────────────────────────────────────────────┐
│                          INVOICE MODULE                                  │
│                                                                          │
│  ┌──────────────┐                                                       │
│  │   Invoice    │                                                       │
│  │   Service    │                                                       │
│  └──────┬───────┘                                                       │
│         │                                                                │
│         │ calls                                                          │
│         ▼                                                                │
│  ┌──────────────────────────┐                                           │
│  │ ProductInventorySyncService │ ✅ NEW! Syncs both systems            │
│  └──────┬───────────────────┘                                           │
└─────────┼────────────┬───────────────────────────────────────────────────┘
          │            │
          │            └─────────────────┐
          │                              │
          ▼                              ▼
┌─────────────────────────────┐  ┌─────────────────────────────────────────┐
│     SYSTEM 1: PRODUCTS      │  │    SYSTEM 2: INVENTORY MODULE           │
│                             │  │                                         │
│ ┌─────────────────────────┐ │  │ ┌─────────────────────────────────────┐│
│ │ products                │ │  │ │ inventory_items                     ││
│ │ ─────────────────────── │ │  │ │ ─────────────────────────────────── ││
│ │ id        UUID          │ │  │ │ id          UUID                    ││
│ │ sku       VARCHAR       │ │  │ │ product_id  UUID → products ✅     ││
│ │ stock_qty INTEGER       │─┼──┼─│ sku         VARCHAR                 ││
│ └─────────────────────────┘ │  │ │ business_id UUID                    ││
│                             │  │ └─────────────────────────────────────┘│
│  ✅ Updated by sync service│  │              │                          │
│                             │  │              │ 1:N                     │
└─────────────────────────────┘  │              ▼                          │
                                 │ ┌─────────────────────────────────────┐│
                                 │ │ stock_levels                        ││
                                 │ │ ─────────────────────────────────── ││
                                 │ │ inventory_item_id UUID              ││
                                 │ │ warehouse_id      UUID              ││
                                 │ │ quantity_on_hand  DECIMAL           ││
                                 │ └─────────────────────────────────────┘│
                                 │              │                          │
                                 │              │ audit trail              │
                                 │              ▼                          │
                                 │ ┌─────────────────────────────────────┐│
                                 │ │ stock_movements                     ││
                                 │ │ ─────────────────────────────────── ││
                                 │ │ item_id       UUID                  ││
                                 │ │ movement_type VARCHAR               ││
                                 │ │ reference     VARCHAR (invoice #)   ││
                                 │ │ document_id   UUID → invoices ✅   ││
                                 │ └─────────────────────────────────────┘│
                                 │                                         │
                                 │  ✅ Records all stock changes          │
                                 └─────────────────────────────────────────┘
```

## Synchronization Flow

### When Invoice is Created:
```
┌──────────────┐
│   Invoice    │
│   Created    │
└──────┬───────┘
       │
       ▼
┌────────────────────────────────┐
│ ProductInventorySyncService    │
│ decrementStockForInvoice()     │
└──────┬─────────────────────────┘
       │
       ├──────────────────┐
       │                  │
       ▼                  ▼
┌──────────────┐    ┌────────────────────┐
│   Update     │    │  Find linked       │
│  products    │    │  inventory_item    │
│  .stock_qty  │    │  via product_id    │
│   100 → 90   │    └─────────┬──────────┘
└──────────────┘              │
                              ▼
                    ┌──────────────────────┐
                    │ Record movement in   │
                    │ StockMovementService │
                    │ type: SALE           │
                    │ ref: INV-001         │
                    └─────────┬────────────┘
                              │
                              ▼
                    ┌──────────────────────┐
                    │ Update stock_levels  │
                    │ in primary warehouse │
                    │   100 → 90           │
                    └──────────────────────┘

✅ RESULT: Both systems synchronized!
   - products.stock_quantity: 90
   - stock_levels.quantity_on_hand: 90
   - stock_movements: Audit record created
   - Document link: stock_movements.document_id → invoice.id
```

### Scheduled Reconciliation:
```
┌──────────────────────────┐
│ Scheduled Job (Hourly)   │
│ syncProductStockFromWarehouses() │
└──────┬───────────────────┘
       │
       ▼
┌────────────────────────────────────┐
│ For each product with inventory:  │
│                                    │
│ 1. Sum all warehouse stock         │
│    W1: 40 + W2: 30 + W3: 20 = 90  │
│                                    │
│ 2. Compare to products.stock_qty   │
│    Product stock: 85 ❌            │
│                                    │
│ 3. Detect discrepancy              │
│    Expected: 90, Actual: 85        │
│    Difference: -5                  │
│                                    │
│ 4. Log warning                     │
│    ⚠️  Stock mismatch detected!   │
│                                    │
│ 5. Sync from warehouses            │
│    Update products: 85 → 90 ✅    │
│                                    │
└────────────────────────────────────┘

✅ RESULT: Automatic drift detection and correction
```

---

## Database Schema Changes

### Migration Script
```sql
-- Step 1: Add linking column
ALTER TABLE inventory_items 
ADD COLUMN product_id UUID;

-- Step 2: Add foreign key
ALTER TABLE inventory_items 
ADD CONSTRAINT fk_inventory_items_product 
FOREIGN KEY (product_id) REFERENCES products(id) 
ON DELETE SET NULL;

-- Step 3: Create index
CREATE INDEX idx_inventory_items_product_id 
ON inventory_items(product_id);

-- Step 4: Unique constraint (one inventory item per product)
CREATE UNIQUE INDEX idx_inventory_items_product_unique 
ON inventory_items(product_id, business_id) 
WHERE product_id IS NOT NULL;

-- Step 5: Match existing data by SKU
UPDATE inventory_items ii
SET product_id = p.id
FROM products p
WHERE ii.sku = p.sku 
  AND ii.business_id = p.business_id
  AND ii.product_id IS NULL;

-- Step 6: Report unmatched items
SELECT 
    'Unmatched Inventory Item' as issue_type,
    ii.id, 
    ii.name, 
    ii.sku,
    ii.business_id
FROM inventory_items ii
LEFT JOIN products p 
  ON ii.sku = p.sku 
  AND ii.business_id = p.business_id
WHERE ii.product_id IS NULL 
  AND ii.sku IS NOT NULL;
```

---

## Entity Relationship Diagram (After Fix)

```
┌─────────────────────────┐
│      businesses         │
│─────────────────────────│
│ id (PK)                 │
│ business_name           │
│ ...                     │
└────────┬────────────────┘
         │ 1:N
         │
    ┌────┴─────────────────────────────────┐
    │                                      │
    ▼                                      ▼
┌─────────────────────────┐    ┌─────────────────────────────┐
│       products          │    │   warehouse_locations       │
│─────────────────────────│    │─────────────────────────────│
│ id (PK)                 │    │ id (PK)                     │
│ business_id (FK)        │    │ business_id (FK)            │
│ name                    │    │ name                        │
│ sku                     │    │ code                        │
│ stock_quantity          │    │ is_primary                  │
│ ...                     │    │ ...                         │
└────────┬────────────────┘    └──────────┬──────────────────┘
         │                                 │
         │ 1:1                             │
         │ (optional)                      │
         ▼                                 │
┌─────────────────────────┐               │
│    inventory_items      │               │
│─────────────────────────│               │
│ id (PK)                 │               │
│ business_id (FK)        │               │
│ product_id (FK) ✅ NEW!│               │
│ sku                     │               │
│ reorder_point           │               │
│ ...                     │               │
└────────┬────────────────┘               │
         │ 1:N                             │
         │                                 │
         └─────────────┬───────────────────┘
                       │
                       ▼
            ┌─────────────────────────┐
            │     stock_levels        │
            │─────────────────────────│
            │ id (PK)                 │
            │ inventory_item_id (FK)  │
            │ warehouse_id (FK)       │
            │ quantity_on_hand        │
            │ quantity_reserved       │
            │ ...                     │
            └────────┬────────────────┘
                     │ 1:N
                     │
                     ▼
            ┌─────────────────────────┐
            │    stock_movements      │
            │─────────────────────────│
            │ id (PK)                 │
            │ item_id (FK)            │
            │ warehouse_id (FK)       │
            │ movement_type           │
            │ quantity                │
            │ reference               │
            │ document_id             │
            │ ...                     │
            └─────────────────────────┘
```

---

## Benefits of Proposed Architecture

### ✅ Single Source of Truth
- Warehouse system is authoritative
- Products table syncs from warehouses
- No conflicting stock counts

### ✅ Full Audit Trail
- Every stock change recorded in `stock_movements`
- Can trace back to original document (invoice, transfer, etc.)
- Regulatory compliance enabled

### ✅ Multi-Warehouse Support
- Track stock per location
- Transfer between warehouses
- Reserved stock tracking

### ✅ Backward Compatible
- Existing products without warehouses still work
- `product_id` is nullable in `inventory_items`
- Gradual migration possible

### ✅ Reporting Capabilities
```sql
-- Get stock summary for a product
SELECT 
    p.name,
    p.sku,
    p.stock_quantity as catalog_stock,
    ii.id as inventory_item_id,
    COALESCE(SUM(sl.quantity_on_hand), 0) as warehouse_total,
    (p.stock_quantity - COALESCE(SUM(sl.quantity_on_hand), 0)) as discrepancy
FROM products p
LEFT JOIN inventory_items ii ON p.id = ii.product_id
LEFT JOIN stock_levels sl ON ii.id = sl.inventory_item_id
WHERE p.business_id = :businessId
GROUP BY p.id, p.name, p.sku, p.stock_quantity, ii.id;
```

---

## Monitoring & Alerts

### Reconciliation Dashboard
```
╔══════════════════════════════════════════════════════════════╗
║           INVENTORY SYNCHRONIZATION HEALTH                   ║
╠══════════════════════════════════════════════════════════════╣
║ Last Sync:        2025-10-11 14:32:15                       ║
║ Products Checked: 1,247                                      ║
║ Discrepancies:    3 ⚠️                                      ║
║ Auto-Fixed:       3 ✅                                      ║
║ Manual Review:    0                                          ║
╠══════════════════════════════════════════════════════════════╣
║ DISCREPANCIES FOUND:                                         ║
║ ─────────────────────────────────────────────────────────── ║
║ Product: Laptop X (SKU: LAP-001)                            ║
║   Catalog:    95 units                                       ║
║   Warehouses: 100 units (W1: 60, W2: 40)                    ║
║   Diff:       +5 units                                       ║
║   Action:     Updated catalog → 100 ✅                      ║
║ ─────────────────────────────────────────────────────────── ║
║ Product: Mouse Y (SKU: MOU-002)                             ║
║   Catalog:    200 units                                      ║
║   Warehouses: 195 units (W1: 120, W2: 75)                   ║
║   Diff:       -5 units                                       ║
║   Action:     Updated catalog → 195 ✅                      ║
║ ─────────────────────────────────────────────────────────── ║
║ Product: Keyboard Z (SKU: KEY-003)                          ║
║   Catalog:    50 units                                       ║
║   Warehouses: 51 units (W1: 25, W2: 26)                     ║
║   Diff:       +1 unit                                        ║
║   Action:     Updated catalog → 51 ✅                       ║
╚══════════════════════════════════════════════════════════════╝
```

### Alert Configuration
```yaml
alerts:
  stock_discrepancy:
    enabled: true
    threshold: 5  # units or percentage
    channels:
      - email: inventory@company.com
      - slack: #inventory-alerts
    
  missing_link:
    enabled: true
    description: "Product sold but no inventory_item linked"
    severity: HIGH
    
  sync_failure:
    enabled: true
    description: "Scheduled sync job failed"
    severity: CRITICAL
```

---

## Comparison Table

| Feature | Current (Broken) | Proposed (Fixed) |
|---------|-----------------|------------------|
| **Stock Updates** | Only products table | Both systems synced |
| **Audit Trail** | ❌ None for sales | ✅ Full audit trail |
| **Multi-Warehouse** | ❌ Not supported | ✅ Fully supported |
| **Discrepancy Detection** | ❌ Impossible | ✅ Automatic detection |
| **Foreign Keys** | ❌ No relationship | ✅ Proper FK constraints |
| **Data Integrity** | ❌ Can drift | ✅ Enforced sync |
| **Reporting** | ❌ Inconsistent data | ✅ Accurate reports |
| **Compliance** | ❌ No audit trail | ✅ Full compliance |
| **Migration Effort** | N/A | ~2-3 weeks |
| **Risk** | 🔴 HIGH | 🟢 LOW |

---

**Diagram Version**: 1.0  
**Last Updated**: 2025-10-11  
**Created By**: Architecture Analysis



