#!/bin/bash

# Script to seed BizSecurePortal invoice data
# This script calls the seeding endpoint to create invoices for the BizSecurePortal business

echo "🌱 Seeding BizSecurePortal Invoice Data..."
echo "=========================================="

# Configuration
BASE_URL="http://localhost:8080"
ENDPOINT="/api/invoices/debug/seed-bizsecure-data"

# Check if auth token is provided
if [ -z "$1" ]; then
    echo "❌ Error: Please provide your authentication token as the first argument"
    echo "Usage: ./seed-bizsecure-invoices.sh <your_auth_token>"
    echo ""
    echo "Example:"
    echo "  ./seed-bizsecure-invoices.sh eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
    exit 1
fi

AUTH_TOKEN="$1"

echo "📡 Calling seeding endpoint..."
echo "URL: ${BASE_URL}${ENDPOINT}"
echo ""

# Make the API call
RESPONSE=$(curl -s -w "\n%{http_code}" -X POST \
  "${BASE_URL}${ENDPOINT}" \
  -H "Authorization: Bearer ${AUTH_TOKEN}" \
  -H "Content-Type: application/json")

# Extract HTTP status code and response body
HTTP_CODE=$(echo "$RESPONSE" | tail -n1)
RESPONSE_BODY=$(echo "$RESPONSE" | sed '$d')

echo "📊 Response:"
echo "HTTP Status: $HTTP_CODE"
echo "Response Body:"
echo "$RESPONSE_BODY" | jq '.' 2>/dev/null || echo "$RESPONSE_BODY"
echo ""

if [ "$HTTP_CODE" = "200" ]; then
    echo "✅ Seeding completed successfully!"
    echo ""
    echo "🔍 Next steps:"
    echo "1. Check database state: GET ${BASE_URL}/api/invoices/debug/database-state"
    echo "2. Test regular endpoint: GET ${BASE_URL}/api/invoices"
    echo "3. You should now see 8 BizSecurePortal invoices in the regular endpoint!"
else
    echo "❌ Seeding failed with HTTP status: $HTTP_CODE"
    echo "Please check your authentication token and try again."
fi

echo ""
echo "🎯 Expected Result:"
echo "After successful seeding, you should have 8 invoices in the BizSecurePortal business"
echo "and be able to see them when calling GET /api/invoices as a super admin."
