#!/bin/bash

# CORS Configuration Test Script
# This script tests the CORS configuration for the BizSecure Portal API

API_URL="http://localhost:3001/api"
VALID_ORIGIN="http://localhost:8080"
INVALID_ORIGIN="http://malicious-site.com"

echo "🔍 Testing CORS Configuration for BizSecure Portal API"
echo "=================================================="
echo "API URL: $API_URL"
echo "Valid Origin: $VALID_ORIGIN"
echo "Invalid Origin: $INVALID_ORIGIN"
echo ""

# Test 1: Preflight request with valid origin
echo "✅ Test 1: Preflight request with valid origin"
echo "----------------------------------------------"
response=$(curl -s -X OPTIONS \
  -H "Origin: $VALID_ORIGIN" \
  -H "Access-Control-Request-Method: POST" \
  -H "Access-Control-Request-Headers: Content-Type,Authorization" \
  -w "\n%{http_code}\n" \
  "$API_URL/auth/login")

http_code=$(echo "$response" | tail -n1)
cors_headers=$(echo "$response" | head -n -1 | grep -i "access-control")

echo "HTTP Status: $http_code"
echo "CORS Headers:"
echo "$cors_headers"
echo ""

# Test 2: Actual request with valid origin
echo "✅ Test 2: Actual request with valid origin"
echo "------------------------------------------"
response=$(curl -s -X GET \
  -H "Origin: $VALID_ORIGIN" \
  -H "Content-Type: application/json" \
  -w "\n%{http_code}\n" \
  "$API_URL/health")

http_code=$(echo "$response" | tail -n1)
cors_headers=$(echo "$response" | head -n -1 | grep -i "access-control")

echo "HTTP Status: $http_code"
echo "CORS Headers:"
echo "$cors_headers"
echo ""

# Test 3: Preflight request with invalid origin
echo "❌ Test 3: Preflight request with invalid origin"
echo "-----------------------------------------------"
response=$(curl -s -X OPTIONS \
  -H "Origin: $INVALID_ORIGIN" \
  -H "Access-Control-Request-Method: POST" \
  -H "Access-Control-Request-Method: Content-Type,Authorization" \
  -w "\n%{http_code}\n" \
  "$API_URL/auth/login")

http_code=$(echo "$response" | tail -n1)
cors_headers=$(echo "$response" | head -n -1 | grep -i "access-control")

echo "HTTP Status: $http_code"
echo "CORS Headers:"
if [ -z "$cors_headers" ]; then
    echo "No CORS headers (request blocked) ✅"
else
    echo "$cors_headers"
fi
echo ""

# Test 4: Check if server is running
echo "🔍 Test 4: Server health check"
echo "-----------------------------"
health_response=$(curl -s -w "\n%{http_code}\n" "$API_URL/health")
health_code=$(echo "$health_response" | tail -n1)

if [ "$health_code" = "200" ]; then
    echo "✅ Server is running and responding"
    echo "Response: $(echo "$health_response" | head -n -1)"
else
    echo "❌ Server is not responding (HTTP $health_code)"
    echo "Please ensure the API server is running on port 3001"
fi

echo ""
echo "📋 CORS Configuration Summary"
echo "============================="
echo "✅ Valid origins should receive CORS headers"
echo "❌ Invalid origins should be blocked (no CORS headers)"
echo "🔒 Credentials should be allowed for valid origins"
echo "🛡️  Only specific HTTP methods should be allowed"

echo ""
echo "🔧 Expected CORS Headers for Valid Origins:"
echo "Access-Control-Allow-Origin: $VALID_ORIGIN"
echo "Access-Control-Allow-Methods: GET,POST,PUT,DELETE,OPTIONS,PATCH"
echo "Access-Control-Allow-Headers: Authorization,Content-Type,X-Requested-With,Accept,Origin,Access-Control-Request-Method,Access-Control-Request-Headers"
echo "Access-Control-Allow-Credentials: true"
echo "Access-Control-Max-Age: 3600"
