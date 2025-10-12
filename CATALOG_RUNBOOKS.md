# Catalog Module - Operational Runbooks

**Module**: Catalog & Products  
**Version**: 1.0  
**Last Updated**: Implementation Complete

---

## 📚 Table of Contents

1. [Promotion Management](#promotion-management)
2. [Bulk Product Updates](#bulk-product-updates)
3. [Category Reorganization](#category-reorganization)
4. [Price Rule Debugging](#price-rule-debugging)
5. [Search Index Maintenance](#search-index-maintenance)
6. [Stock Alerts & Management](#stock-alerts)
7. [Data Integrity Checks](#data-integrity)
8. [Performance Troubleshooting](#performance)

---

## 1. Promotion Management {#promotion-management}

### Activate a Promotion

```bash
# Scenario: Activate a promotional campaign

curl -X POST http://localhost:8080/api/v1/catalog/promotions/{PROMO_ID}/activate \
  -H "Authorization: Bearer $JWT" \
  -H "X-Business-Id: $BUSINESS_ID"

# Verify activation
curl http://localhost:8080/api/v1/catalog/promotions/active \
  -H "Authorization: Bearer $JWT" \
  -H "X-Business-Id: $BUSINESS_ID"
```

### Deactivate a Promotion

```bash
# Scenario: Stop a promotion immediately

curl -X POST http://localhost:8080/api/v1/catalog/promotions/{PROMO_ID}/deactivate \
  -H "Authorization: Bearer $JWT" \
  -H "X-Business-Id: $BUSINESS_ID"
```

### Cleanup Expired Promotions

```bash
# Scenario: Scheduled task to deactivate expired promotions

curl -X POST http://localhost:8080/api/v1/catalog/promotions/cleanup-expired \
  -H "Authorization: Bearer $JWT" \
  -H "X-Business-Id: $BUSINESS_ID"

# Recommended: Run daily via cron
0 2 * * * /usr/local/bin/cleanup-expired-promotions.sh
```

### Validate Promotion Code

```bash
# Scenario: Test if a promo code is valid

curl "http://localhost:8080/api/v1/catalog/promotions/code/SUMMER2025" \
  -H "Authorization: Bearer $JWT" \
  -H "X-Business-Id: $BUSINESS_ID"

# Check response: isValid, isExpired, isUsable fields
```

---

## 2. Bulk Product Updates {#bulk-product-updates}

### Bulk Price Update

```sql
-- Scenario: Increase all product prices by 10% in category

BEGIN;

UPDATE products 
SET unit_price = unit_price * 1.10,
    updated_at = CURRENT_TIMESTAMP
WHERE category_id = 'CATEGORY_UUID'
  AND business_id = 'BUSINESS_UUID'
  AND is_active = TRUE;

-- Verify changes
SELECT id, name, unit_price FROM products 
WHERE category_id = 'CATEGORY_UUID'
LIMIT 10;

COMMIT;
```

### Bulk Stock Adjustment

```bash
# Scenario: Reset stock for all products to reorder point

psql -h localhost -U postgres -d bizsecure -c "
UPDATE products 
SET stock_quantity = COALESCE(reorder_quantity, 20),
    updated_at = CURRENT_TIMESTAMP
WHERE business_id = '$BUSINESS_ID'
  AND track_inventory = TRUE
  AND stock_quantity = 0;
"
```

### Deactivate Products by Category

```bash
# Scenario: Discontinue entire product line

curl -X POST http://localhost:8080/api/v1/catalog/products/bulk-deactivate \
  -H "Authorization: Bearer $JWT" \
  -H "X-Business-Id: $BUSINESS_ID" \
  -d '{"categoryId": "CATEGORY_UUID"}'
```

---

## 3. Category Reorganization {#category-reorganization}

### Move Products to New Category

```sql
-- Scenario: Reorganize catalog structure

BEGIN;

-- Move all laptops from "Electronics" to new "Computers" category
UPDATE products 
SET category_id = 'NEW_CATEGORY_UUID',
    updated_at = CURRENT_TIMESTAMP
WHERE category_id = 'OLD_CATEGORY_UUID'
  AND business_id = 'BUSINESS_UUID'
  AND name LIKE '%Laptop%';

-- Update category counts
UPDATE product_categories
SET product_count = (
    SELECT COUNT(*) FROM products 
    WHERE category_id = product_categories.id
)
WHERE id IN ('OLD_CATEGORY_UUID', 'NEW_CATEGORY_UUID');

COMMIT;
```

### Rebuild Category Tree

```bash
# Scenario: Refresh category hierarchy cache

curl -X POST http://localhost:8080/api/v1/catalog/categories/rebuild-tree \
  -H "Authorization: Bearer $JWT" \
  -H "X-Business-Id: $BUSINESS_ID"
```

---

## 4. Price Rule Debugging {#price-rule-debugging}

### Test Price Resolution

```bash
# Scenario: Debug why a price is incorrect

# Get detailed price breakdown
curl "http://localhost:8080/api/v1/catalog/pricing/products/PRODUCT_ID/price?quantity=10&customerSegment=VIP&promoCode=SUMMER2025&explain=true" \
  -H "Authorization: Bearer $JWT" \
  -H "X-Business-Id: $BUSINESS_ID" | jq

# Response shows each discount applied and calculation steps
```

### Verify Promotion Application

```bash
# Scenario: Check which promotions apply to a product

curl "http://localhost:8080/api/v1/catalog/promotions/product/PRODUCT_ID" \
  -H "Authorization: Bearer $JWT" \
  -H "X-Business-Id: $BUSINESS_ID" | jq

# Lists all applicable promotions with priority
```

### Pricing Rule Conflicts

```sql
-- Scenario: Find conflicting pricing rules

SELECT 
    id, rule_name, priority, conditions, price_adjustment
FROM pricing_rules
WHERE business_id = 'BUSINESS_UUID'
  AND is_active = TRUE
ORDER BY priority DESC;

-- Check for:
-- 1. Duplicate priorities
-- 2. Overlapping conditions
-- 3. Conflicting adjustments
```

---

## 5. Search Index Maintenance {#search-index-maintenance}

### Rebuild Full-Text Search Index

```sql
-- Scenario: Fix search accuracy issues

-- Rebuild FTS index
REINDEX INDEX idx_products_name_fts;
REINDEX INDEX idx_products_description_fts;

-- Update statistics
ANALYZE products;
```

### Test Search Performance

```bash
# Scenario: Benchmark search latency

time curl "http://localhost:8080/api/v1/catalog/search/products?q=laptop" \
  -H "Authorization: Bearer $JWT" \
  -H "X-Business-Id: $BUSINESS_ID"

# Should complete in < 300ms for P95
```

### Clear Search Cache

```bash
# Scenario: Force fresh search results

# If using Redis cache
redis-cli KEYS "search:*" | xargs redis-cli DEL
```

---

## 6. Stock Alerts & Management {#stock-alerts}

### Check Low Stock Products

```bash
# Scenario: Daily stock alert check

curl "http://localhost:8080/api/v1/catalog/search/products/low-stock" \
  -H "Authorization: Bearer $JWT" \
  -H "X-Business-Id: $BUSINESS_ID" | jq '.data[] | {name, sku, stock: .stockQuantity, threshold: .stockAlertThreshold}'
```

### Adjust Stock for Product

```bash
# Scenario: Receive new inventory

curl -X POST "http://localhost:8080/api/v1/catalog/products/PRODUCT_ID/stock/adjust?adjustment=50&reason=New shipment received" \
  -H "Authorization: Bearer $JWT" \
  -H "X-Business-Id: $BUSINESS_ID" \
  -H "Idempotency-Key: $(uuidgen)"
```

### Stock Report

```sql
-- Scenario: Generate stock report

SELECT 
    p.name,
    p.sku,
    p.stock_quantity AS current_stock,
    p.stock_alert_threshold AS alert_level,
    p.minimum_stock_level AS min_level,
    CASE 
        WHEN p.stock_quantity = 0 THEN 'OUT_OF_STOCK'
        WHEN p.stock_quantity <= p.stock_alert_threshold THEN 'LOW_STOCK'
        ELSE 'OK'
    END AS status
FROM products p
WHERE p.business_id = 'BUSINESS_UUID'
  AND p.track_inventory = TRUE
  AND p.is_active = TRUE
ORDER BY p.stock_quantity ASC;
```

---

## 7. Data Integrity Checks {#data-integrity}

### Verify SKU Uniqueness

```sql
-- Scenario: Find duplicate SKUs

SELECT sku, business_id, COUNT(*) as count
FROM products
WHERE sku IS NOT NULL
  AND is_active = TRUE
GROUP BY sku, business_id
HAVING COUNT(*) > 1;

-- Should return 0 rows
```

### Fix Category Counts

```sql
-- Scenario: Recalculate category product counts

UPDATE product_categories pc
SET 
    product_count = (
        SELECT COUNT(*) 
        FROM products p 
        WHERE p.category_id = pc.id 
          AND p.type = 'PRODUCT'
          AND p.is_active = TRUE
    ),
    service_count = (
        SELECT COUNT(*) 
        FROM products p 
        WHERE p.category_id = pc.id 
          AND p.type = 'SERVICE'
          AND p.is_active = TRUE
    ),
    updated_at = CURRENT_TIMESTAMP
WHERE business_id = 'BUSINESS_UUID';
```

### Orphaned Products Check

```sql
-- Scenario: Find products with invalid category references

SELECT p.id, p.name, p.category_id
FROM products p
LEFT JOIN product_categories pc ON p.category_id = pc.id
WHERE p.category_id IS NOT NULL
  AND pc.id IS NULL
  AND p.business_id = 'BUSINESS_UUID';

-- Fix by setting category_id to NULL or valid category
```

---

## 8. Performance Troubleshooting {#performance}

### Slow Search Queries

```sql
-- Scenario: Identify slow queries

-- Enable query logging
SET log_min_duration_statement = 100; -- Log queries > 100ms

-- Analyze specific query
EXPLAIN ANALYZE 
SELECT * FROM products 
WHERE business_id = 'BUSINESS_UUID'
  AND to_tsvector('english', name) @@ to_tsquery('laptop')
LIMIT 20;

-- Check if indices are being used
```

### Cache Hit Rates

```bash
# Scenario: Monitor cache effectiveness

# Check Redis stats (if using Redis)
redis-cli INFO stats | grep hits
redis-cli INFO stats | grep misses

# Calculate hit rate
# hit_rate = hits / (hits + misses)
```

### Database Connection Pool

```bash
# Scenario: Check connection pool health

curl http://localhost:8080/actuator/metrics/hikaricp.connections.active | jq
curl http://localhost:8080/actuator/metrics/hikaricp.connections.max | jq

# Adjust pool size if needed in application.yml
```

---

## 🚨 Emergency Procedures

### Disable All Promotions

```sql
-- Scenario: Emergency - promotions causing pricing issues

UPDATE promotions 
SET is_active = FALSE,
    updated_at = CURRENT_TIMESTAMP
WHERE business_id = 'BUSINESS_UUID';
```

### Revert Bulk Price Change

```sql
-- Scenario: Rollback recent price update

BEGIN;

-- Restore from audit log or backup
UPDATE products
SET unit_price = previous_price.unit_price
FROM product_price_history previous_price
WHERE products.id = previous_price.product_id
  AND previous_price.created_at = (
      SELECT MAX(created_at) 
      FROM product_price_history 
      WHERE product_id = products.id
  );

COMMIT;
```

### Clear Stuck Idempotency Keys

```sql
-- Scenario: Clear old idempotency keys

DELETE FROM idempotency_keys
WHERE request_path LIKE '/api/v1/catalog/%'
  AND expires_at < CURRENT_TIMESTAMP;
```

---

## 📋 Scheduled Maintenance Tasks

### Daily Tasks (2 AM)
```bash
#!/bin/bash
# daily-catalog-maintenance.sh

# 1. Cleanup expired promotions
curl -X POST $API/promotions/cleanup-expired

# 2. Generate low stock report
curl $API/search/products/low-stock | mail -s "Low Stock Alert" operations@company.com

# 3. Deactivate expired promotions
# (handled by cleanup endpoint)
```

### Weekly Tasks (Sunday 3 AM)
```bash
#!/bin/bash
# weekly-catalog-maintenance.sh

# 1. Recalculate category counts
psql -c "UPDATE product_categories SET product_count = ..."

# 2. Archive old products (inactive > 6 months)
# 3. Rebuild search indices
psql -c "REINDEX INDEX CONCURRENTLY idx_products_name_fts;"

# 4. Generate analytics report
```

### Monthly Tasks
```bash
# 1. Review pricing rules effectiveness
# 2. Analyze promotion ROI
# 3. Clean up unused categories
# 4. Optimize database indices
```

---

## 🎯 SLO Monitoring

### Check Current SLO Compliance

```promql
# Availability SLO (> 99.9%)
sum(rate(catalog_product_operation_success[5m])) / 
sum(rate(catalog_product_operation_total[5m]))

# Latency SLO (P95 < 200ms)
histogram_quantile(0.95, catalog_product_operation_duration_seconds_bucket) < 0.2

# Error Rate SLO (< 1%)
sum(rate(catalog_product_operation_errors[5m])) / 
sum(rate(catalog_product_operation_total[5m])) < 0.01
```

---

## 🔧 Common Issues & Solutions

### Issue: Search returns no results

**Cause**: FTS index not updated  
**Solution**:
```sql
REINDEX INDEX idx_products_name_fts;
ANALYZE products;
```

### Issue: Price incorrect after promotion

**Cause**: Promotion stacking issue  
**Solution**:
```bash
# Get price breakdown
curl "$API/pricing/products/PROD_ID/price?explain=true"

# Check applied promotions
# Verify is_stackable and priority settings
```

### Issue: Duplicate SKU error

**Cause**: SKU not unique  
**Solution**:
```sql
-- Find duplicates
SELECT sku, COUNT(*) FROM products 
WHERE business_id = 'BIZ_ID' GROUP BY sku HAVING COUNT(*) > 1;

-- Fix by updating SKUs
UPDATE products SET sku = sku || '-' || id::text 
WHERE id IN (SELECT id FROM duplicates);
```

---

## 📊 Monitoring Checklist

Daily:
- [ ] Check error rates < 1%
- [ ] Verify P95 latencies within SLO
- [ ] Review low stock alerts
- [ ] Check active promotions count

Weekly:
- [ ] Analyze search performance trends
- [ ] Review promotion ROI
- [ ] Check database index health
- [ ] Verify data integrity

Monthly:
- [ ] Review SLO compliance
- [ ] Optimize slow queries
- [ ] Archive inactive data
- [ ] Update capacity planning

---

**For escalations**: Contact engineering@bizsecure.ma with traceId from error response

