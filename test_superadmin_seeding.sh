#!/bin/bash

echo "Testing superadmin seeding..."

# Wait for server to be ready
echo "Waiting for server to start..."
sleep 20

# Test if server is responding
echo "Testing server health..."
curl -s http://localhost:3001/api/health || echo "Server not ready yet"

echo ""
echo "Attempting to seed superadmin..."
curl -X POST "http://localhost:3001/api/admin/seed-superadmin" \
  -H "Content-Type: application/json" \
  -w "\nHTTP Status: %{http_code}\n" \
  -s

echo ""
echo "Testing superadmin login..."
curl -X POST "http://localhost:3001/api/auth/login" \
  -H "Content-Type: application/json" \
  -d '{
    "email": "superadmin@bizsecure.com",
    "password": "Password123"
  }' \
  -w "\nHTTP Status: %{http_code}\n" \
  -s

echo ""
echo "Test completed!"
