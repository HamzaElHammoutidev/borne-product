#!/bin/bash

# Clients Module API Testing Script
# Tests all 24 endpoints created in Phases 1-7

BASE_URL="http://localhost:8080/api/v1"
AUTH_TOKEN="YOUR_JWT_TOKEN_HERE"  # Replace with actual token
BUSINESS_ID="00000000-0000-0000-0000-000000000001"  # Default business
IDEMPOTENCY_KEY=$(uuidgen)

echo "=================================================="
echo "Clients Module API Testing"
echo "=================================================="
echo ""

# Colors
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Test counter
TESTS_PASSED=0
TESTS_FAILED=0

# Helper function to test endpoint
test_endpoint() {
    local method=$1
    local endpoint=$2
    local data=$3
    local description=$4
    local expected_status=$5
    
    echo -e "${YELLOW}Testing:${NC} $description"
    echo "  $method $endpoint"
    
    if [ -z "$data" ]; then
        response=$(curl -s -w "\n%{http_code}" -X $method \
            -H "Authorization: Bearer $AUTH_TOKEN" \
            -H "X-Business-Id: $BUSINESS_ID" \
            "$BASE_URL$endpoint")
    else
        response=$(curl -s -w "\n%{http_code}" -X $method \
            -H "Authorization: Bearer $AUTH_TOKEN" \
            -H "X-Business-Id: $BUSINESS_ID" \
            -H "Content-Type: application/json" \
            -H "Idempotency-Key: $IDEMPOTENCY_KEY" \
            -d "$data" \
            "$BASE_URL$endpoint")
    fi
    
    status_code=$(echo "$response" | tail -n1)
    body=$(echo "$response" | sed '$d')
    
    if [ "$status_code" -eq "$expected_status" ] || [ "$status_code" -eq 200 ] || [ "$status_code" -eq 201 ]; then
        echo -e "  ${GREEN}✓ PASS${NC} (Status: $status_code)"
        ((TESTS_PASSED++))
        
        # Extract and save IDs for subsequent tests
        if [[ $body == *"\"id\""* ]]; then
            extracted_id=$(echo "$body" | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)
            if [ ! -z "$extracted_id" ]; then
                echo "  Created ID: $extracted_id"
                
                # Save IDs based on endpoint
                if [[ $endpoint == *"/clients"* ]] && [[ $method == "POST" ]]; then
                    CLIENT_ID=$extracted_id
                elif [[ $endpoint == *"/contacts"* ]] && [[ $method == "POST" ]]; then
                    CONTACT_ID=$extracted_id
                elif [[ $endpoint == *"/groups"* ]] && [[ $method == "POST" ]]; then
                    GROUP_ID=$extracted_id
                fi
            fi
        fi
    else
        echo -e "  ${RED}✗ FAIL${NC} (Status: $status_code, Expected: $expected_status)"
        ((TESTS_FAILED++))
        echo "  Response: $body"
    fi
    echo ""
}

# ==================================================
# 1. CLIENT ENDPOINTS (8 tests)
# ==================================================

echo "==================================================
1. TESTING CLIENT ENDPOINTS
=================================================="
echo ""

# Test 1: Health Check
test_endpoint "GET" "/actuator/health" "" "Health check endpoint" 200

# Test 2: Get client stats
test_endpoint "GET" "/clients/stats" "" "Get client statistics" 200

# Test 3: List all clients
test_endpoint "GET" "/clients" "" "List all clients" 200

# Test 4: Create client (with idempotency)
client_data='{
  "name": "Test Client Inc",
  "email": "test@example.com",
  "phone": "+212612345678",
  "ice": "001234567890001",
  "rc": "123456",
  "address": "123 Test Street, Casablanca"
}'
test_endpoint "POST" "/clients" "$client_data" "Create new client" 201

# Test 5: Get client by ID
if [ ! -z "$CLIENT_ID" ]; then
    test_endpoint "GET" "/clients/$CLIENT_ID" "" "Get client by ID" 200
fi

# Test 6: Update client
if [ ! -z "$CLIENT_ID" ]; then
    update_data='{
      "name": "Test Client Inc - Updated",
      "email": "updated@example.com",
      "phone": "+212612345679"
    }'
    test_endpoint "PUT" "/clients/$CLIENT_ID" "$update_data" "Update client" 200
fi

# Test 7: Search clients
test_endpoint "GET" "/clients/search?q=Test" "" "Search clients" 200

# Test 8: Filter clients (advanced pagination)
filter_data='{
  "page": 0,
  "size": 10,
  "sortBy": "name",
  "sortDirection": "asc",
  "includeInactive": false
}'
test_endpoint "POST" "/clients/filter" "$filter_data" "Filter and paginate clients" 200

# ==================================================
# 2. CONTACT ENDPOINTS (7 tests)
# ==================================================

echo "==================================================
2. TESTING CONTACT ENDPOINTS
=================================================="
echo ""

if [ ! -z "$CLIENT_ID" ]; then
    # Test 9: Create contact
    contact_data='{
      "fullName": "John Doe",
      "email": "john.doe@example.com",
      "phone": "+212612345680",
      "position": "CEO",
      "isPrimary": true
    }'
    test_endpoint "POST" "/clients/$CLIENT_ID/contacts" "$contact_data" "Create contact" 201
    
    # Test 10: List contacts for client
    test_endpoint "GET" "/clients/$CLIENT_ID/contacts" "" "List contacts for client" 200
    
    # Test 11: Get primary contact
    test_endpoint "GET" "/clients/$CLIENT_ID/contacts/primary" "" "Get primary contact" 200
    
    if [ ! -z "$CONTACT_ID" ]; then
        # Test 12: Get contact by ID
        test_endpoint "GET" "/clients/$CLIENT_ID/contacts/$CONTACT_ID" "" "Get contact by ID" 200
        
        # Test 13: Update contact
        update_contact='{
          "fullName": "John Doe - Updated",
          "email": "john.updated@example.com",
          "position": "Managing Director"
        }'
        test_endpoint "PUT" "/clients/$CLIENT_ID/contacts/$CONTACT_ID" "$update_contact" "Update contact" 200
        
        # Test 14: Set as primary contact
        test_endpoint "POST" "/clients/$CLIENT_ID/contacts/$CONTACT_ID/set-primary" "" "Set as primary contact" 200
        
        # Test 15: Delete contact
        test_endpoint "DELETE" "/clients/$CLIENT_ID/contacts/$CONTACT_ID" "" "Delete contact (soft)" 200
    fi
else
    echo -e "${YELLOW}Skipping contact tests (no CLIENT_ID)${NC}"
    echo ""
fi

# ==================================================
# 3. CLIENT GROUP ENDPOINTS (8 tests)
# ==================================================

echo "==================================================
3. TESTING CLIENT GROUP ENDPOINTS
=================================================="
echo ""

# Test 16: Create client group
group_data='{
  "name": "VIP Clients",
  "description": "High-value clients with premium service",
  "tags": ["vip", "premium"]
}'
test_endpoint "POST" "/clients/groups" "$group_data" "Create client group" 201

# Test 17: List all groups
test_endpoint "GET" "/clients/groups" "" "List all client groups" 200

if [ ! -z "$GROUP_ID" ]; then
    # Test 18: Get group by ID
    test_endpoint "GET" "/clients/groups/$GROUP_ID" "" "Get group by ID" 200
    
    # Test 19: Update group
    update_group='{
      "name": "VIP Clients - Updated",
      "description": "Updated description",
      "tags": ["vip", "premium", "enterprise"]
    }'
    test_endpoint "PUT" "/clients/groups/$GROUP_ID" "$update_group" "Update group" 200
    
    # Test 20: Add clients to group
    if [ ! -z "$CLIENT_ID" ]; then
        add_members="{\"clientIds\": [\"$CLIENT_ID\"]}"
        test_endpoint "POST" "/clients/groups/$GROUP_ID/members" "$add_members" "Add clients to group" 200
        
        # Test 21: List group members
        test_endpoint "GET" "/clients/groups/$GROUP_ID/members" "" "List group members" 200
        
        # Test 22: Remove clients from group
        remove_members="{\"clientIds\": [\"$CLIENT_ID\"]}"
        test_endpoint "DELETE" "/clients/groups/$GROUP_ID/members" "$remove_members" "Remove clients from group" 200
    fi
    
    # Test 23: Delete group
    test_endpoint "DELETE" "/clients/groups/$GROUP_ID" "" "Delete client group" 200
fi

# Test 24: Delete client (last test)
if [ ! -z "$CLIENT_ID" ]; then
    test_endpoint "DELETE" "/clients/$CLIENT_ID" "" "Delete client (soft)" 200
fi

# ==================================================
# SUMMARY
# ==================================================

echo "=================================================="
echo "TEST SUMMARY"
echo "=================================================="
echo -e "Total Tests: $((TESTS_PASSED + TESTS_FAILED))"
echo -e "${GREEN}Passed: $TESTS_PASSED${NC}"
echo -e "${RED}Failed: $TESTS_FAILED${NC}"
echo ""

if [ $TESTS_FAILED -eq 0 ]; then
    echo -e "${GREEN}✓ All tests passed!${NC}"
    exit 0
else
    echo -e "${RED}✗ Some tests failed${NC}"
    exit 1
fi

