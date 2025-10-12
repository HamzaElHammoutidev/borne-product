-- =========================================
-- H2 Database Queries to Verify Catalog Data
-- =========================================
-- Use these queries in H2 Console: http://localhost:8080/h2-console
-- JDBC URL: jdbc:h2:mem:devdb
-- Username: sa
-- Password: (leave empty)
-- =========================================

-- 1. Count total categories
SELECT 'Total Categories' AS metric, COUNT(*) AS count FROM catalog_categories;

-- 2. Count categories per business
SELECT 
    b.business_name,
    COUNT(c.id) AS category_count
FROM catalog_categories c
JOIN businesses b ON c.business_id = b.id
GROUP BY b.business_name
ORDER BY b.business_name;

-- 3. Count total products
SELECT 'Total Products' AS metric, COUNT(*) AS count FROM catalog_products;

-- 4. Count products per business
SELECT 
    b.business_name,
    COUNT(p.id) AS product_count
FROM catalog_products p
JOIN businesses b ON p.business_id = b.id
GROUP BY b.business_name
ORDER BY b.business_name;

-- 5. List all products for BizSecure Portal
SELECT 
    p.name,
    p.type,
    p.sku,
    p.code,
    p.unit_price,
    p.cost_price,
    p.stock_quantity,
    c.name AS category_name
FROM catalog_products p
LEFT JOIN catalog_categories c ON p.category_id = c.id
JOIN businesses b ON p.business_id = b.id
WHERE b.business_name = 'BizSecure Portal'
ORDER BY p.name;

-- 6. List all products for TechMaghreb
SELECT 
    p.name,
    p.type,
    p.sku,
    p.code,
    p.unit_price,
    p.cost_price,
    p.stock_quantity,
    c.name AS category_name
FROM catalog_products p
LEFT JOIN catalog_categories c ON p.category_id = c.id
JOIN businesses b ON p.business_id = b.id
WHERE b.business_name = 'TechMaghreb Solutions'
ORDER BY p.name;

-- 7. Count products by type
SELECT 
    type,
    COUNT(*) AS count
FROM catalog_products
GROUP BY type;

-- 8. Count promotions
SELECT 'Total Promotions' AS metric, COUNT(*) AS count FROM catalog_promotions;

-- 9. List all promotions
SELECT 
    b.business_name,
    p.name,
    p.code,
    p.promotion_type,
    p.discount_percentage,
    p.start_date,
    p.end_date,
    p.is_active
FROM catalog_promotions p
JOIN businesses b ON p.business_id = b.id
ORDER BY b.business_name, p.name;

-- 10. Hierarchical category view
SELECT 
    b.business_name,
    parent.name AS parent_category,
    child.name AS child_category,
    child.code AS category_code
FROM catalog_categories child
LEFT JOIN catalog_categories parent ON child.parent_id = parent.id
JOIN businesses b ON child.business_id = b.id
ORDER BY b.business_name, parent.name, child.sort_order;

-- 11. Products with low stock (inventory tracking enabled)
SELECT 
    b.business_name,
    p.name,
    p.sku,
    p.stock_quantity,
    p.stock_alert_threshold,
    CASE 
        WHEN p.stock_quantity <= p.stock_alert_threshold THEN 'LOW STOCK'
        ELSE 'OK'
    END AS stock_status
FROM catalog_products p
JOIN businesses b ON p.business_id = b.id
WHERE p.track_inventory = TRUE
ORDER BY p.stock_quantity ASC;

-- 12. Summary statistics
SELECT 
    'Total Businesses' AS metric,
    COUNT(DISTINCT business_id) AS count
FROM catalog_products
UNION ALL
SELECT 
    'Total Categories',
    COUNT(*) 
FROM catalog_categories
UNION ALL
SELECT 
    'Total Products',
    COUNT(*) 
FROM catalog_products
UNION ALL
SELECT 
    'Total Services',
    COUNT(*) 
FROM catalog_products 
WHERE type = 'SERVICE'
UNION ALL
SELECT 
    'Total Physical Products',
    COUNT(*) 
FROM catalog_products 
WHERE type = 'PRODUCT'
UNION ALL
SELECT 
    'Total Promotions',
    COUNT(*) 
FROM catalog_promotions;

