#!/bin/bash

echo "Testing Swagger Endpoints"
echo "========================"

BASE_URL="http://localhost:3001/api"

echo "1. Testing OpenAPI JSON endpoint..."
if curl -s "$BASE_URL/v3/api-docs" > /dev/null; then
    echo "✅ OpenAPI JSON endpoint is accessible"
else
    echo "❌ OpenAPI JSON endpoint failed"
fi

echo ""
echo "2. Testing Swagger UI endpoint..."
if curl -s "$BASE_URL/swagger-ui.html" > /dev/null; then
    echo "✅ Swagger UI endpoint is accessible"
else
    echo "❌ Swagger UI endpoint failed"
fi

echo ""
echo "3. Testing Swagger config endpoint..."
if curl -s "$BASE_URL/v3/api-docs/swagger-config" > /dev/null; then
    echo "✅ Swagger config endpoint is accessible"
else
    echo "❌ Swagger config endpoint failed"
fi

echo ""
echo "4. Getting OpenAPI JSON content..."
curl -s "$BASE_URL/v3/api-docs" | jq '.info.title' 2>/dev/null || echo "Could not parse JSON or jq not available"

echo ""
echo "Access URLs:"
echo "- Swagger UI: $BASE_URL/swagger-ui.html"
echo "- OpenAPI JSON: $BASE_URL/v3/api-docs"
echo "- Swagger Config: $BASE_URL/v3/api-docs/swagger-config"

