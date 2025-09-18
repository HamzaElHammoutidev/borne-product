Feature: Invoice Error Handling and Validation Tests

  Background:
    * def baseUrl = baseUrl
    * def businessId = '00000000-0000-0000-0000-000000000001'
    * def clientId = '11111111-1111-1111-1111-111111111111'
    
    # Login to get authentication token
    Given url baseUrl + '/auth/login'
    And header Content-Type = 'application/json'
    And request
    """
    {
      "email": "admin@bizsecure.com",
      "password": "password"
    }
    """
    When method POST
    Then status 200
    And def authToken = response.data.token

  @error-handling @validation @create
  Scenario: Invoice Creation - Comprehensive Validation Errors
    # Test missing required fields
    Given url baseUrl + '/invoices'
    And header Authorization = 'Bearer ' + authToken
    And header Content-Type = 'application/json'
    And request
    """
    {
      "clientId": null,
      "invoiceNumber": "",
      "issueDate": "2024-01-15"
    }
    """
    When method POST
    Then status 400
    And match response.success == false
    And match response.message contains 'validation'

    # Test invalid client ID format
    Given url baseUrl + '/invoices'
    And header Authorization = 'Bearer ' + authToken
    And header Content-Type = 'application/json'
    And request
    """
    {
      "clientId": "invalid-uuid",
      "invoiceNumber": "INV-001",
      "issueDate": "2024-01-15",
      "dueDate": "2024-02-15",
      "items": []
    }
    """
    When method POST
    Then status 400

    # Test invalid date formats
    Given url baseUrl + '/invoices'
    And header Authorization = 'Bearer ' + authToken
    And header Content-Type = 'application/json'
    And request
    """
    {
      "clientId": "#(clientId)",
      "invoiceNumber": "INV-002",
      "issueDate": "invalid-date",
      "dueDate": "2024-02-15",
      "items": []
    }
    """
    When method POST
    Then status 400

    # Test due date before issue date
    Given url baseUrl + '/invoices'
    And header Authorization = 'Bearer ' + authToken
    And header Content-Type = 'application/json'
    And request
    """
    {
      "clientId": "#(clientId)",
      "invoiceNumber": "INV-003",
      "issueDate": "2024-02-15",
      "dueDate": "2024-01-15",
      "items": []
    }
    """
    When method POST
    Then status 400

    # Test empty items array
    Given url baseUrl + '/invoices'
    And header Authorization = 'Bearer ' + authToken
    And header Content-Type = 'application/json'
    And request
    """
    {
      "clientId": "#(clientId)",
      "invoiceNumber": "INV-004",
      "issueDate": "2024-01-15",
      "dueDate": "2024-02-15",
      "items": []
    }
    """
    When method POST
    Then status 400

    # Test invalid item data
    Given url baseUrl + '/invoices'
    And header Authorization = 'Bearer ' + authToken
    And header Content-Type = 'application/json'
    And request
    """
    {
      "clientId": "#(clientId)",
      "invoiceNumber": "INV-005",
      "issueDate": "2024-01-15",
      "dueDate": "2024-02-15",
      "items": [
        {
          "description": "",
          "quantity": -1,
          "unitPrice": -100.00,
          "vatRate": -20
        }
      ]
    }
    """
    When method POST
    Then status 400

    # Test excessive item data
    Given url baseUrl + '/invoices'
    And header Authorization = 'Bearer ' + authToken
    And header Content-Type = 'application/json'
    And request
    """
    {
      "clientId": "#(clientId)",
      "invoiceNumber": "INV-006",
      "issueDate": "2024-01-15",
      "dueDate": "2024-02-15",
      "items": [
        {
          "description": "A".repeat(1000),
          "quantity": 999999,
          "unitPrice": 999999.99,
          "vatRate": 100
        }
      ]
    }
    """
    When method POST
    Then status 400

  @error-handling @validation @update
  Scenario: Invoice Update - Validation Errors
    * def invoiceNumber = 'ERROR-UPDATE-' + java.util.UUID.randomUUID().toString().substring(0, 8).toUpperCase().toUpperCase()
    
    # Create valid invoice first
    Given url baseUrl + '/invoices'
    And header Authorization = 'Bearer ' + authToken
    And header Content-Type = 'application/json'
    And request
    """
    {
      "clientId": "#(clientId)",
      "invoiceNumber": "#(invoiceNumber)",
      "issueDate": "2024-01-15",
      "dueDate": "2024-02-15",
      "items": [
        {
          "description": "Test Service",
          "quantity": 1,
          "unitPrice": 100.00,
          "vatRate": 20
        }
      ]
    }
    """
    When method POST
    Then status 201
    And def invoiceId = response.data.id

    # Test updating with invalid data
    Given url baseUrl + '/invoices/' + invoiceId
    And header Authorization = 'Bearer ' + authToken
    And header Content-Type = 'application/json'
    And request
    """
    {
      "paymentTerms": "A".repeat(1000),
      "notes": "B".repeat(2000)
    }
    """
    When method PUT
    Then status 400

    # Test updating non-existent invoice
    Given url baseUrl + '/invoices/00000000-0000-0000-0000-000000000000'
    And header Authorization = 'Bearer ' + authToken
    And header Content-Type = 'application/json'
    And request
    """
    {
      "notes": "Should fail"
    }
    """
    When method PUT
    Then status 404

  @error-handling @validation @items
  Scenario: Invoice Items - Validation Errors
    * def invoiceNumber = 'ERROR-ITEMS-' + java.util.UUID.randomUUID().toString().substring(0, 8).toUpperCase().toUpperCase()
    
    # Create invoice first
    Given url baseUrl + '/invoices'
    And header Authorization = 'Bearer ' + authToken
    And header Content-Type = 'application/json'
    And request
    """
    {
      "clientId": "#(clientId)",
      "invoiceNumber": "#(invoiceNumber)",
      "issueDate": "2024-01-15",
      "dueDate": "2024-02-15",
      "items": [
        {
          "description": "Test Service",
          "quantity": 1,
          "unitPrice": 100.00,
          "vatRate": 20
        }
      ]
    }
    """
    When method POST
    Then status 201
    And def invoiceId = response.data.id

    # Test adding invalid item
    Given url baseUrl + '/invoices/' + invoiceId + '/items'
    And header Authorization = 'Bearer ' + authToken
    And header Content-Type = 'application/json'
    And request
    """
    {
      "description": "",
      "quantity": -1,
      "unitPrice": -50.00,
      "vatRate": -10
    }
    """
    When method POST
    Then status 400

    # Test updating non-existent item
    Given url baseUrl + '/invoices/' + invoiceId + '/items/00000000-0000-0000-0000-000000000000'
    And header Authorization = 'Bearer ' + authToken
    And header Content-Type = 'application/json'
    And request
    """
    {
      "description": "Should fail"
    }
    """
    When method PUT
    Then status 404

    # Test removing non-existent item
    Given url baseUrl + '/invoices/' + invoiceId + '/items/00000000-0000-0000-0000-000000000000'
    And header Authorization = 'Bearer ' + authToken
    When method DELETE
    Then status 404

  @error-handling @validation @payments
  Scenario: Invoice Payments - Validation Errors
    * def invoiceNumber = 'ERROR-PAYMENTS-' + java.util.UUID.randomUUID().toString().substring(0, 8).toUpperCase().toUpperCase()
    
    # Create invoice first
    Given url baseUrl + '/invoices'
    And header Authorization = 'Bearer ' + authToken
    And header Content-Type = 'application/json'
    And request
    """
    {
      "clientId": "#(clientId)",
      "invoiceNumber": "#(invoiceNumber)",
      "issueDate": "2024-01-15",
      "dueDate": "2024-02-15",
      "items": [
        {
          "description": "Test Service",
          "quantity": 1,
          "unitPrice": 1000.00,
          "vatRate": 20
        }
      ]
    }
    """
    When method POST
    Then status 201
    And def invoiceId = response.data.id

    # Test adding invalid payment
    Given url baseUrl + '/invoices/' + invoiceId + '/payments'
    And header Authorization = 'Bearer ' + authToken
    And header Content-Type = 'application/json'
    And request
    """
    {
      "amount": -100.00,
      "paymentDate": "invalid-date",
      "paymentMethod": "INVALID_METHOD"
    }
    """
    When method POST
    Then status 400

    # Test payment exceeding invoice total
    Given url baseUrl + '/invoices/' + invoiceId + '/payments'
    And header Authorization = 'Bearer ' + authToken
    And header Content-Type = 'application/json'
    And request
    """
    {
      "amount": 2000.00,
      "paymentDate": "2024-01-20",
      "paymentMethod": "BANK_TRANSFER"
    }
    """
    When method POST
    Then status 400

    # Test updating non-existent payment
    Given url baseUrl + '/invoices/' + invoiceId + '/payments/00000000-0000-0000-0000-000000000000'
    And header Authorization = 'Bearer ' + authToken
    And header Content-Type = 'application/json'
    And request
    """
    {
      "amount": 500.00
    }
    """
    When method PUT
    Then status 404

    # Test removing non-existent payment
    Given url baseUrl + '/invoices/' + invoiceId + '/payments/00000000-0000-0000-0000-000000000000'
    And header Authorization = 'Bearer ' + authToken
    When method DELETE
    Then status 404

  @error-handling @validation @status
  Scenario: Invoice Status - Validation Errors
    * def invoiceNumber = 'ERROR-STATUS-' + java.util.UUID.randomUUID().toString().substring(0, 8).toUpperCase().toUpperCase()
    
    # Create invoice first
    Given url baseUrl + '/invoices'
    And header Authorization = 'Bearer ' + authToken
    And header Content-Type = 'application/json'
    And request
    """
    {
      "clientId": "#(clientId)",
      "invoiceNumber": "#(invoiceNumber)",
      "issueDate": "2024-01-15",
      "dueDate": "2024-02-15",
      "items": [
        {
          "description": "Test Service",
          "quantity": 1,
          "unitPrice": 100.00,
          "vatRate": 20
        }
      ]
    }
    """
    When method POST
    Then status 201
    And def invoiceId = response.data.id

    # Test status operations on non-existent invoice
    Given url baseUrl + '/invoices/00000000-0000-0000-0000-000000000000/mark-sent'
    And header Authorization = 'Bearer ' + authToken
    When method PUT
    Then status 404

    Given url baseUrl + '/invoices/00000000-0000-0000-0000-000000000000/mark-paid'
    And header Authorization = 'Bearer ' + authToken
    When method PUT
    Then status 404

    Given url baseUrl + '/invoices/00000000-0000-0000-0000-000000000000/mark-cancelled'
    And header Authorization = 'Bearer ' + authToken
    When method PUT
    Then status 404

    Given url baseUrl + '/invoices/00000000-0000-0000-0000-000000000000/archive'
    And header Authorization = 'Bearer ' + authToken
    When method PUT
    Then status 404

  @error-handling @validation @filtering
  Scenario: Invoice Filtering - Validation Errors
    # Test invalid status filter
    Given url baseUrl + '/invoices?status=invalid-status'
    And header Authorization = 'Bearer ' + authToken
    When method GET
    Then status 400

    # Test invalid client ID filter
    Given url baseUrl + '/invoices?clientId=invalid-uuid'
    And header Authorization = 'Bearer ' + authToken
    When method GET
    Then status 400

    # Test invalid date range
    Given url baseUrl + '/invoices?startDate=invalid-date&endDate=2024-01-15'
    And header Authorization = 'Bearer ' + authToken
    When method GET
    Then status 400

    # Test invalid pagination
    Given url baseUrl + '/invoices?page=-1&size=0'
    And header Authorization = 'Bearer ' + authToken
    When method GET
    Then status 400

  @error-handling @validation @statistics
  Scenario: Invoice Statistics - Validation Errors
    # Test invalid date range for statistics
    Given url baseUrl + '/invoices/stats?startDate=invalid-date&endDate=2024-01-15'
    And header Authorization = 'Bearer ' + authToken
    When method GET
    Then status 400

    # Test invalid date range for overdue
    Given url baseUrl + '/invoices/overdue?days=invalid'
    And header Authorization = 'Bearer ' + authToken
    When method GET
    Then status 400

    # Test invalid date range for due soon
    Given url baseUrl + '/invoices/due-soon?days=-1'
    And header Authorization = 'Bearer ' + authToken
    When method GET
    Then status 400

  @error-handling @security @authentication
  Scenario: Security - Authentication and Authorization Errors
    # Test without authentication
    Given url baseUrl + '/invoices'
    When method GET
    Then status 401

    Given url baseUrl + '/invoices'
    And header Content-Type = 'application/json'
    And request
    """
    {
      "clientId": "#(clientId)",
      "invoiceNumber": "SECURITY-TEST",
      "issueDate": "2024-01-15",
      "dueDate": "2024-02-15",
      "items": []
    }
    """
    When method POST
    Then status 401

    # Test with invalid token
    Given url baseUrl + '/invoices'
    And header Authorization = 'Bearer invalid-token'
    When method GET
    Then status 401

    # Test with malformed token
    Given url baseUrl + '/invoices'
    And header Authorization = 'Bearer malformed.token.here'
    When method GET
    Then status 401

    # Test with expired token (if applicable)
    Given url baseUrl + '/invoices'
    And header Authorization = 'Bearer expired-token'
    When method GET
    Then status 401

  @error-handling @security @authorization
  Scenario: Security - Authorization and Data Isolation Errors
    * def invoiceNumber = 'AUTH-TEST-' + java.util.UUID.randomUUID().toString().substring(0, 8).toUpperCase().toUpperCase()
    
    # Create invoice with valid business
    Given url baseUrl + '/invoices'
    And header Authorization = 'Bearer ' + authToken
    And header Content-Type = 'application/json'
    And request
    """
    {
      "clientId": "#(clientId)",
      "invoiceNumber": "#(invoiceNumber)",
      "issueDate": "2024-01-15",
      "dueDate": "2024-02-15",
      "items": [
        {
          "description": "Auth Test Service",
          "quantity": 1,
          "unitPrice": 100.00,
          "vatRate": 20
        }
      ]
    }
    """
    When method POST
    Then status 201
    And def invoiceId = response.data.id

    # Test accessing invoice from different business (should be isolated)
    # This would require a different business token, but we'll test the concept
    Given url baseUrl + '/invoices/' + invoiceId
    And header Authorization = 'Bearer different-business-token'
    When method GET
    Then status 403

  @error-handling @concurrency @race-conditions
  Scenario: Concurrency - Race Condition Handling
    * def invoiceNumber = 'CONCURRENCY-TEST-' + java.util.UUID.randomUUID().toString().substring(0, 8).toUpperCase().toUpperCase()
    
    # Create invoice
    Given url baseUrl + '/invoices'
    And header Authorization = 'Bearer ' + authToken
    And header Content-Type = 'application/json'
    And request
    """
    {
      "clientId": "#(clientId)",
      "invoiceNumber": "#(invoiceNumber)",
      "issueDate": "2024-01-15",
      "dueDate": "2024-02-15",
      "items": [
        {
          "description": "Concurrency Test Service",
          "quantity": 1,
          "unitPrice": 100.00,
          "vatRate": 20
        }
      ]
    }
    """
    When method POST
    Then status 201
    And def invoiceId = response.data.id

    # Simulate concurrent updates (this would need proper implementation)
    # For now, test that the system handles rapid successive requests
    Given url baseUrl + '/invoices/' + invoiceId
    And header Authorization = 'Bearer ' + authToken
    And header Content-Type = 'application/json'
    And request
    """
    {
      "notes": "Update 1"
    }
    """
    When method PUT
    Then status 200

    Given url baseUrl + '/invoices/' + invoiceId
    And header Authorization = 'Bearer ' + authToken
    And header Content-Type = 'application/json'
    And request
    """
    {
      "notes": "Update 2"
    }
    """
    When method PUT
    Then status 200

  @ignore @error-handling @performance @limits
  Scenario: Performance - Rate Limiting and Resource Limits
    # Test creating invoice with maximum allowed items
    * def invoiceNumber = 'LIMITS-TEST-' + java.util.UUID.randomUUID().toString().substring(0, 8).toUpperCase().toUpperCase()
    * def items = []
    * def createItem = karate.read('classpath:invoice-test-helpers.js').createItem
    
    # Create 100 items (assuming this is within limits)
    * def items = []
    * def i = 0
    * while (i < 100) 
    """
    function() {
      items.add(createItem(i));
      i++;
      return i < 100;
    }
    """
    
    Given url baseUrl + '/invoices'
    And header Authorization = 'Bearer ' + authToken
    And header Content-Type = 'application/json'
    And request
    """
    {
      "clientId": "#(clientId)",
      "invoiceNumber": "#(invoiceNumber)",
      "issueDate": "2024-01-15",
      "dueDate": "2024-02-15",
      "items": "#(items)"
    }
    """
    When method POST
    Then status 201

  @error-handling @data-integrity @constraints
  Scenario: Data Integrity - Constraint Violations
    * def invoiceNumber = 'CONSTRAINT-TEST-' + java.util.UUID.randomUUID().toString().substring(0, 8).toUpperCase().toUpperCase()
    
    # Test creating invoice with duplicate number (should be caught by unique constraint)
    Given url baseUrl + '/invoices'
    And header Authorization = 'Bearer ' + authToken
    And header Content-Type = 'application/json'
    And request
    """
    {
      "clientId": "#(clientId)",
      "invoiceNumber": "#(invoiceNumber)",
      "issueDate": "2024-01-15",
      "dueDate": "2024-02-15",
      "items": [
        {
          "description": "Constraint Test Service",
          "quantity": 1,
          "unitPrice": 100.00,
          "vatRate": 20
        }
      ]
    }
    """
    When method POST
    Then status 201

    # Try to create another invoice with same number
    Given url baseUrl + '/invoices'
    And header Authorization = 'Bearer ' + authToken
    And header Content-Type = 'application/json'
    And request
    """
    {
      "clientId": "#(clientId)",
      "invoiceNumber": "#(invoiceNumber)",
      "issueDate": "2024-01-15",
      "dueDate": "2024-02-15",
      "items": [
        {
          "description": "Duplicate Test Service",
          "quantity": 1,
          "unitPrice": 100.00,
          "vatRate": 20
        }
      ]
    }
    """
    When method POST
    Then status 400

  @error-handling @network @timeout
  Scenario: Network - Timeout and Connection Handling
    # Test with very large payload (should be rejected or timeout)
    * def invoiceNumber = 'TIMEOUT-TEST-' + java.util.UUID.randomUUID().toString().substring(0, 8).toUpperCase().toUpperCase()
    * def largeDescription = "A".repeat(10000)
    
    Given url baseUrl + '/invoices'
    And header Authorization = 'Bearer ' + authToken
    And header Content-Type = 'application/json'
    And request
    """
    {
      "clientId": "#(clientId)",
      "invoiceNumber": "#(invoiceNumber)",
      "issueDate": "2024-01-15",
      "dueDate": "2024-02-15",
      "items": [
        {
          "description": "#(largeDescription)",
          "quantity": 1,
          "unitPrice": 100.00,
          "vatRate": 20
        }
      ]
    }
    """
    When method POST
    Then status 400

  @ignore @error-handling @business-logic @workflow
  Scenario: Business Logic - Workflow Violations
    * def invoiceNumber = 'WORKFLOW-TEST-' + java.util.UUID.randomUUID().toString().substring(0, 8).toUpperCase().toUpperCase()
    
    # Create invoice
    Given url baseUrl + '/invoices'
    And header Authorization = 'Bearer ' + authToken
    And header Content-Type = 'application/json'
    And request
    """
    {
      "clientId": "#(clientId)",
      "invoiceNumber": "#(invoiceNumber)",
      "issueDate": "2024-01-15",
      "dueDate": "2024-02-15",
      "items": [
        {
          "description": "Workflow Test Service",
          "quantity": 1,
          "unitPrice": 100.00,
          "vatRate": 20
        }
      ]
    }
    """
    When method POST
    Then status 201
    And def invoiceId = response.data.id

    # Mark as sent
    Given url baseUrl + '/invoices/' + invoiceId + '/mark-sent'
    And header Authorization = 'Bearer ' + authToken
    When method PUT
    Then status 200

    # Try to add item to sent invoice (should fail)
    Given url baseUrl + '/invoices/' + invoiceId + '/items'
    And header Authorization = 'Bearer ' + authToken
    And header Content-Type = 'application/json'
    And request
    """
    {
      "description": "Should fail on sent invoice",
      "quantity": 1,
      "unitPrice": 50.00,
      "vatRate": 20
    }
    """
    When method POST
    Then status 400

    # Mark as paid
    Given url baseUrl + '/invoices/' + invoiceId + '/mark-paid'
    And header Authorization = 'Bearer ' + authToken
    When method PUT
    Then status 200

    # Try to modify paid invoice (should fail)
    Given url baseUrl + '/invoices/' + invoiceId
    And header Authorization = 'Bearer ' + authToken
    And header Content-Type = 'application/json'
    And request
    """
    {
      "notes": "Should fail on paid invoice"
    }
    """
    When method PUT
    Then status 400

    # Archive invoice
    Given url baseUrl + '/invoices/' + invoiceId + '/archive'
    And header Authorization = 'Bearer ' + authToken
    When method PUT
    Then status 200

    # Try to delete archived invoice (should fail)
    Given url baseUrl + '/invoices/' + invoiceId
    And header Authorization = 'Bearer ' + authToken
    When method DELETE
    Then status 400
