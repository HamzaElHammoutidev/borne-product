#!/bin/bash

# Test script to create superadmin via API
echo "Testing superadmin creation via API..."

# API endpoint
API_URL="http://localhost:3001"

# First, try to register a superadmin user
echo "Attempting to register superadmin user..."
curl -X POST "$API_URL/auth/register" \
  -H "Content-Type: application/json" \
  -d '{
    "email": "superadmin@bizsecure.com",
    "password": "SuperAdmin123!",
    "name": "Super Administrator",
    "businessName": "System Business"
  }' \
  -w "\nHTTP Status: %{http_code}\n" \
  -s

echo ""
echo "Now testing login with superadmin credentials..."
curl -X POST "$API_URL/auth/login" \
  -H "Content-Type: application/json" \
  -d '{
    "email": "superadmin@bizsecure.com",
    "password": "Password123"
  }' \
  -w "\nHTTP Status: %{http_code}\n" \
  -s

echo ""
echo "API test completed!"
