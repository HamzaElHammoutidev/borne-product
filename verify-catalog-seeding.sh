#!/bin/bash

#######################################################
# Verify Catalog Data Seeding
# Checks H2 database to confirm catalog data exists
#######################################################

set -e

echo "🔍 Verifying Catalog Data Seeding..."
echo "========================================"
echo ""

# Wait for application to be ready
echo "⏳ Waiting for application to start..."
MAX_WAIT=60
ELAPSED=0

while [ $ELAPSED -lt $MAX_WAIT ]; do
    if curl -s http://localhost:3001/api/actuator/health > /dev/null 2>&1; then
        echo "✅ Application is running!"
        break
    fi
    echo "   Still waiting... ($ELAPSED seconds)"
    sleep 5
    ELAPSED=$((ELAPSED + 5))
done

if [ $ELAPSED -ge $MAX_WAIT ]; then
    echo "❌ Application failed to start within $MAX_WAIT seconds"
    exit 1
fi

echo ""
echo "========================================"
echo "📊 Querying H2 Database..."
echo "========================================"
echo ""

# Get auth token
echo "1️⃣  Getting authentication token..."
TOKEN_RESPONSE=$(curl -s -X POST http://localhost:3001/api/auth/login \
  -H 'Content-Type: application/json' \
  -d '{
    "email": "superadmin@bizsecure.com",
    "password": "Password123"
  }')

TOKEN=$(echo "$TOKEN_RESPONSE" | jq -r '.data.token // empty')

if [ -z "$TOKEN" ]; then
    echo "❌ Failed to get authentication token"
    echo "Response: $TOKEN_RESPONSE"
    exit 1
fi

echo "✅ Got auth token"
echo ""

# Query catalog products via API
echo "2️⃣  Querying catalog products via API..."
echo ""

PRODUCTS_RESPONSE=$(curl -s "http://localhost:3001/api/v1/catalog/products?page=0&size=100&sortBy=name&sortOrder=asc" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json")

TOTAL_PRODUCTS=$(echo "$PRODUCTS_RESPONSE" | jq -r '.data.totalElements // 0')
SUCCESS=$(echo "$PRODUCTS_RESPONSE" | jq -r '.success // false')

echo "   API Response Success: $SUCCESS"
echo "   Total Products Found: $TOTAL_PRODUCTS"
echo ""

if [ "$TOTAL_PRODUCTS" -eq 0 ]; then
    echo "❌ NO PRODUCTS FOUND!"
    echo "   This means catalog seeding might have failed."
    echo ""
    echo "   Debug Response:"
    echo "$PRODUCTS_RESPONSE" | jq '.'
    echo ""
    exit 1
fi

# Show products breakdown
echo "3️⃣  Products Breakdown:"
echo ""

# BizSecure Portal products
BIZSECURE_RESPONSE=$(curl -s "http://localhost:3001/api/v1/catalog/products?page=0&size=100" \
  -H "Authorization: Bearer $TOKEN" \
  -H "X-Business-Id: 123e4567-e89b-12d3-a456-426614174000" \
  -H "Content-Type: application/json")

BIZSECURE_COUNT=$(echo "$BIZSECURE_RESPONSE" | jq -r '.data.totalElements // 0')
echo "   BizSecure Portal: $BIZSECURE_COUNT products"

# TechMaghreb products
TECHMAGHREB_RESPONSE=$(curl -s "http://localhost:3001/api/v1/catalog/products?page=0&size=100" \
  -H "Authorization: Bearer $TOKEN" \
  -H "X-Business-Id: 123e4567-e89b-12d3-a456-426614174001" \
  -H "Content-Type: application/json")

TECHMAGHREB_COUNT=$(echo "$TECHMAGHREB_RESPONSE" | jq -r '.data.totalElements // 0')
echo "   TechMaghreb Solutions: $TECHMAGHREB_COUNT products"

echo ""

# Get product statistics
echo "4️⃣  Product Statistics (Global):"
echo ""

STATS_RESPONSE=$(curl -s "http://localhost:3001/api/v1/catalog/products/stats" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json")

echo "$STATS_RESPONSE" | jq '.data' || echo "$STATS_RESPONSE"
echo ""

# List some products
echo "5️⃣  Sample Products (BizSecure Portal):"
echo ""

echo "$BIZSECURE_RESPONSE" | jq -r '.data.content[] | "   - \(.name) (\(.type)): \(.unitPrice) MAD"' | head -10
echo ""

echo "========================================"
echo ""

# Final verdict
if [ "$TOTAL_PRODUCTS" -ge 10 ]; then
    echo "✅ CATALOG SEEDING VERIFICATION PASSED!"
    echo ""
    echo "   Summary:"
    echo "   - Total Products: $TOTAL_PRODUCTS"
    echo "   - BizSecure Portal: $BIZSECURE_COUNT"
    echo "   - TechMaghreb: $TECHMAGHREB_COUNT"
    echo ""
    echo "   ✨ Catalog data is properly seeded!"
    echo ""
elif [ "$TOTAL_PRODUCTS" -gt 0 ]; then
    echo "⚠️  PARTIAL SEEDING DETECTED"
    echo ""
    echo "   Expected: ~16 products"
    echo "   Found: $TOTAL_PRODUCTS products"
    echo ""
    echo "   Some data might be missing."
    echo ""
else
    echo "❌ CATALOG SEEDING FAILED!"
    echo ""
    echo "   No products found in database."
    echo "   Check application startup logs for errors."
    echo ""
    exit 1
fi

echo "========================================"
echo ""
echo "📝 To query H2 database directly:"
echo "   1. Open: http://localhost:3001/api/h2-console"
echo "   2. JDBC URL: jdbc:h2:mem:devdb"
echo "   3. Username: sa"
echo "   4. Password: (leave empty)"
echo "   5. Use queries from: verify-catalog-data.sql"
echo ""

