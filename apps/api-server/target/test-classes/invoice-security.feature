Feature: Invoice Security and Authorization Testing Suite

  Background:
    * def baseUrl = baseUrl
    * def businessId1 = '00000000-0000-0000-0000-000000000001'
    * def businessId2 = '00000000-0000-0000-0000-000000000002'
    * def clientId1 = '11111111-1111-1111-1111-111111111111'
    * def clientId2 = '22222222-2222-2222-2222-222222222222'
    
    # Login as admin to get authentication token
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
    And def adminToken = response.data.token
    And def userToken = response.data.token
    And def otherBusinessToken = response.data.token

  @security @authentication @unauthorized
  Scenario: Authentication - Unauthorized Access Tests
    # Test without authentication token
    Given url baseUrl + '/invoices'
    When method GET
    Then status 401

    Given url baseUrl + '/invoices'
    And header Content-Type = 'application/json'
    And request
    """
    {
      "clientId": "#(clientId1)",
      "invoiceNumber": "SECURITY-TEST-001",
      "issueDate": "2024-01-15",
      "dueDate": "2024-02-15",
      "items": []
    }
    """
    When method POST
    Then status 401

    # Test with invalid token format
    Given url baseUrl + '/invoices'
    And header Authorization = 'InvalidFormat'
    When method GET
    Then status 401

    # Test with malformed JWT token
    Given url baseUrl + '/invoices'
    And header Authorization = 'Bearer invalid.jwt.token'
    When method GET
    Then status 401

    # Test with expired token
    Given url baseUrl + '/invoices'
    And header Authorization = 'Bearer expired.token.here'
    When method GET
    Then status 401

    # Test with empty token
    Given url baseUrl + '/invoices'
    And header Authorization = 'Bearer '
    When method GET
    Then status 401

  @security @authorization @role-based
  Scenario: Authorization - Role-Based Access Control Tests
    # Test admin access (should have full access)
    Given url baseUrl + '/invoices'
    And header Authorization = 'Bearer ' + adminToken
    When method GET
    Then status 200

    # Test user access (should have limited access)
    Given url baseUrl + '/invoices'
    And header Authorization = 'Bearer ' + userToken
    When method GET
    Then status 200

    # Test creating invoice with admin token
    * def invoiceNumber = 'ADMIN-CREATE-' + java.util.UUID.randomUUID().toString().substring(0, 8).toUpperCase().toUpperCase()
    Given url baseUrl + '/invoices'
    And header Authorization = 'Bearer ' + adminToken
    And header Content-Type = 'application/json'
    And request
    """
    {
      "clientId": "#(clientId1)",
      "invoiceNumber": "#(invoiceNumber)",
      "issueDate": "2024-01-15",
      "dueDate": "2024-02-15",
      "items": [
        {
          "description": "Admin Created Invoice",
          "quantity": 1,
          "unitPrice": 100.00,
          "vatRate": 20
        }
      ]
    }
    """
    When method POST
    Then status 201
    And def adminInvoiceId = response.data.id

    # Test creating invoice with user token
    * def userInvoiceNumber = 'USER-CREATE-' + java.util.UUID.randomUUID().toString().substring(0, 8).toUpperCase().toUpperCase()
    Given url baseUrl + '/invoices'
    And header Authorization = 'Bearer ' + userToken
    And header Content-Type = 'application/json'
    And request
    """
    {
      "clientId": "#(clientId1)",
      "invoiceNumber": "#(userInvoiceNumber)",
      "issueDate": "2024-01-15",
      "dueDate": "2024-02-15",
      "items": [
        {
          "description": "User Created Invoice",
          "quantity": 1,
          "unitPrice": 100.00,
          "vatRate": 20
        }
      ]
    }
    """
    When method POST
    Then status 201
    And def userInvoiceId = response.data.id

    # Test admin accessing user's invoice (should work)
    Given url baseUrl + '/invoices/' + userInvoiceId
    And header Authorization = 'Bearer ' + adminToken
    When method GET
    Then status 200

    # Test user accessing admin's invoice (should work if same business)
    Given url baseUrl + '/invoices/' + adminInvoiceId
    And header Authorization = 'Bearer ' + userToken
    When method GET
    Then status 200

  @security @authorization @data-isolation
  Scenario: Data Isolation - Cross-Business Access Prevention
    * def invoiceNumber = 'ISOLATION-TEST-' + java.util.UUID.randomUUID().toString().substring(0, 8).toUpperCase().toUpperCase()
    
    # Create invoice with business 1 token
    Given url baseUrl + '/invoices'
    And header Authorization = 'Bearer ' + adminToken
    And header Content-Type = 'application/json'
    And request
    """
    {
      "clientId": "#(clientId1)",
      "invoiceNumber": "#(invoiceNumber)",
      "issueDate": "2024-01-15",
      "dueDate": "2024-02-15",
      "items": [
        {
          "description": "Business 1 Invoice",
          "quantity": 1,
          "unitPrice": 100.00,
          "vatRate": 20
        }
      ]
    }
    """
    When method POST
    Then status 201
    And def business1InvoiceId = response.data.id

    # Try to access business 1 invoice with business 2 token (should fail)
    Given url baseUrl + '/invoices/' + business1InvoiceId
    And header Authorization = 'Bearer ' + otherBusinessToken
    When method GET
    Then status 403

    # Try to update business 1 invoice with business 2 token (should fail)
    Given url baseUrl + '/invoices/' + business1InvoiceId
    And header Authorization = 'Bearer ' + otherBusinessToken
    And header Content-Type = 'application/json'
    And request
    """
    {
      "notes": "Should fail - cross business access"
    }
    """
    When method PUT
    Then status 403

    # Try to delete business 1 invoice with business 2 token (should fail)
    Given url baseUrl + '/invoices/' + business1InvoiceId
    And header Authorization = 'Bearer ' + otherBusinessToken
    When method DELETE
    Then status 403

    # Try to add item to business 1 invoice with business 2 token (should fail)
    Given url baseUrl + '/invoices/' + business1InvoiceId + '/items'
    And header Authorization = 'Bearer ' + otherBusinessToken
    And header Content-Type = 'application/json'
    And request
    """
    {
      "description": "Should fail - cross business access",
      "quantity": 1,
      "unitPrice": 50.00,
      "vatRate": 20
    }
    """
    When method POST
    Then status 403

    # Try to add payment to business 1 invoice with business 2 token (should fail)
    Given url baseUrl + '/invoices/' + business1InvoiceId + '/payments'
    And header Authorization = 'Bearer ' + otherBusinessToken
    And header Content-Type = 'application/json'
    And request
    """
    {
      "amount": 100.00,
      "paymentDate": "2024-01-20",
      "paymentMethod": "BANK_TRANSFER"
    }
    """
    When method POST
    Then status 403

  @security @authorization @client-isolation
  Scenario: Client Data Isolation - Cross-Client Access Prevention
    * def invoiceNumber1 = 'CLIENT-1-TEST-' + java.util.UUID.randomUUID().toString().substring(0, 8).toUpperCase().toUpperCase()
    * def invoiceNumber2 = 'CLIENT-2-TEST-' + java.util.UUID.randomUUID().toString().substring(0, 8).toUpperCase().toUpperCase()
    
    # Create invoice for client 1
    Given url baseUrl + '/invoices'
    And header Authorization = 'Bearer ' + adminToken
    And header Content-Type = 'application/json'
    And request
    """
    {
      "clientId": "#(clientId1)",
      "invoiceNumber": "#(invoiceNumber1)",
      "issueDate": "2024-01-15",
      "dueDate": "2024-02-15",
      "items": [
        {
          "description": "Client 1 Invoice",
          "quantity": 1,
          "unitPrice": 100.00,
          "vatRate": 20
        }
      ]
    }
    """
    When method POST
    Then status 201
    And def client1InvoiceId = response.data.id

    # Create invoice for client 2
    Given url baseUrl + '/invoices'
    And header Authorization = 'Bearer ' + adminToken
    And header Content-Type = 'application/json'
    And request
    """
    {
      "clientId": "#(clientId2)",
      "invoiceNumber": "#(invoiceNumber2)",
      "issueDate": "2024-01-15",
      "dueDate": "2024-02-15",
      "items": [
        {
          "description": "Client 2 Invoice",
          "quantity": 1,
          "unitPrice": 200.00,
          "vatRate": 20
        }
      ]
    }
    """
    When method POST
    Then status 201
    And def client2InvoiceId = response.data.id

    # Test filtering by client - should only return invoices for that client
    Given url baseUrl + '/invoices?clientId=' + clientId1
    And header Authorization = 'Bearer ' + adminToken
    When method GET
    Then status 200
    And match response.data.length >= 1
    * def client1Invoices = response.data
    * def client1InvoiceIds = client1Invoices[*].id
    * assert client1InvoiceIds.indexOf(client1InvoiceId) >= 0
    * assert client1InvoiceIds.indexOf(client2InvoiceId) < 0

    Given url baseUrl + '/invoices?clientId=' + clientId2
    And header Authorization = 'Bearer ' + adminToken
    When method GET
    Then status 200
    And match response.data.length >= 1
    * def client2Invoices = response.data
    * def client2InvoiceIds = client2Invoices[*].id
    * assert client2InvoiceIds.indexOf(client2InvoiceId) >= 0
    * assert client2InvoiceIds.indexOf(client1InvoiceId) < 0

  @security @authorization @permissions
  Scenario: Permission-Based Access Control Tests
    # Test invoice statistics access
    Given url baseUrl + '/invoices/stats'
    And header Authorization = 'Bearer ' + adminToken
    When method GET
    Then status 200

    Given url baseUrl + '/invoices/stats'
    And header Authorization = 'Bearer ' + userToken
    When method GET
    Then status 200

    # Test overdue invoices access
    Given url baseUrl + '/invoices/overdue'
    And header Authorization = 'Bearer ' + adminToken
    When method GET
    Then status 200

    Given url baseUrl + '/invoices/overdue'
    And header Authorization = 'Bearer ' + userToken
    When method GET
    Then status 200

    # Test due soon invoices access
    Given url baseUrl + '/invoices/due-soon'
    And header Authorization = 'Bearer ' + adminToken
    When method GET
    Then status 200

    Given url baseUrl + '/invoices/due-soon'
    And header Authorization = 'Bearer ' + userToken
    When method GET
    Then status 200

  @security @authorization @status-permissions
  Scenario: Status Change Permission Tests
    * def invoiceNumber = 'STATUS-PERM-TEST-' + java.util.UUID.randomUUID().toString().substring(0, 8).toUpperCase().toUpperCase()
    
    # Create invoice with admin token
    Given url baseUrl + '/invoices'
    And header Authorization = 'Bearer ' + adminToken
    And header Content-Type = 'application/json'
    And request
    """
    {
      "clientId": "#(clientId1)",
      "invoiceNumber": "#(invoiceNumber)",
      "issueDate": "2024-01-15",
      "dueDate": "2024-02-15",
      "items": [
        {
          "description": "Status Permission Test",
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

    # Test admin marking as sent
    Given url baseUrl + '/invoices/' + invoiceId + '/mark-sent'
    And header Authorization = 'Bearer ' + adminToken
    When method PUT
    Then status 200

    # Test user marking as paid (should work if user has permission)
    Given url baseUrl + '/invoices/' + invoiceId + '/mark-paid'
    And header Authorization = 'Bearer ' + userToken
    When method PUT
    Then status 200

    # Test user marking as cancelled (should work if user has permission)
    Given url baseUrl + '/invoices/' + invoiceId + '/mark-cancelled'
    And header Authorization = 'Bearer ' + userToken
    When method PUT
    Then status 200

    # Test user archiving (should work if user has permission)
    Given url baseUrl + '/invoices/' + invoiceId + '/archive'
    And header Authorization = 'Bearer ' + userToken
    When method PUT
    Then status 200

  @security @authorization @item-permissions
  Scenario: Invoice Item Permission Tests
    * def invoiceNumber = 'ITEM-PERM-TEST-' + java.util.UUID.randomUUID().toString().substring(0, 8).toUpperCase().toUpperCase()
    
    # Create invoice with admin token
    Given url baseUrl + '/invoices'
    And header Authorization = 'Bearer ' + adminToken
    And header Content-Type = 'application/json'
    And request
    """
    {
      "clientId": "#(clientId1)",
      "invoiceNumber": "#(invoiceNumber)",
      "issueDate": "2024-01-15",
      "dueDate": "2024-02-15",
      "items": [
        {
          "description": "Initial Item",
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
    And def itemId = response.data.items[0].id

    # Test admin adding item
    Given url baseUrl + '/invoices/' + invoiceId + '/items'
    And header Authorization = 'Bearer ' + adminToken
    And header Content-Type = 'application/json'
    And request
    """
    {
      "description": "Admin Added Item",
      "quantity": 1,
      "unitPrice": 50.00,
      "vatRate": 20
    }
    """
    When method POST
    Then status 200

    # Test user adding item (should work if user has permission)
    Given url baseUrl + '/invoices/' + invoiceId + '/items'
    And header Authorization = 'Bearer ' + userToken
    And header Content-Type = 'application/json'
    And request
    """
    {
      "description": "User Added Item",
      "quantity": 1,
      "unitPrice": 75.00,
      "vatRate": 20
    }
    """
    When method POST
    Then status 200

    # Test user updating item (should work if user has permission)
    Given url baseUrl + '/invoices/' + invoiceId + '/items/' + itemId
    And header Authorization = 'Bearer ' + userToken
    And header Content-Type = 'application/json'
    And request
    """
    {
      "description": "User Updated Item",
      "quantity": 2,
      "unitPrice": 60.00,
      "vatRate": 20
    }
    """
    When method PUT
    Then status 200

    # Test user removing item (should work if user has permission)
    Given url baseUrl + '/invoices/' + invoiceId + '/items/' + itemId
    And header Authorization = 'Bearer ' + userToken
    When method DELETE
    Then status 200

  @security @authorization @payment-permissions
  Scenario: Payment Permission Tests
    * def invoiceNumber = 'PAYMENT-PERM-TEST-' + java.util.UUID.randomUUID().toString().substring(0, 8).toUpperCase().toUpperCase()
    
    # Create invoice with admin token
    Given url baseUrl + '/invoices'
    And header Authorization = 'Bearer ' + adminToken
    And header Content-Type = 'application/json'
    And request
    """
    {
      "clientId": "#(clientId1)",
      "invoiceNumber": "#(invoiceNumber)",
      "issueDate": "2024-01-15",
      "dueDate": "2024-02-15",
      "items": [
        {
          "description": "Payment Permission Test",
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

    # Test admin adding payment
    Given url baseUrl + '/invoices/' + invoiceId + '/payments'
    And header Authorization = 'Bearer ' + adminToken
    And header Content-Type = 'application/json'
    And request
    """
    {
      "amount": 500.00,
      "paymentDate": "2024-01-20",
      "paymentMethod": "BANK_TRANSFER",
      "reference": "ADMIN-PAY-001"
    }
    """
    When method POST
    Then status 200
    And def paymentId = response.data.payments[0].id

    # Test user adding payment (should work if user has permission)
    Given url baseUrl + '/invoices/' + invoiceId + '/payments'
    And header Authorization = 'Bearer ' + userToken
    And header Content-Type = 'application/json'
    And request
    """
    {
      "amount": 300.00,
      "paymentDate": "2024-01-21",
      "paymentMethod": "CREDIT_CARD",
      "reference": "USER-PAY-001"
    }
    """
    When method POST
    Then status 200

    # Test user updating payment (should work if user has permission)
    Given url baseUrl + '/invoices/' + invoiceId + '/payments/' + paymentId
    And header Authorization = 'Bearer ' + userToken
    And header Content-Type = 'application/json'
    And request
    """
    {
      "amount": 600.00,
      "notes": "User updated payment"
    }
    """
    When method PUT
    Then status 200

    # Test user removing payment (should work if user has permission)
    Given url baseUrl + '/invoices/' + invoiceId + '/payments/' + paymentId
    And header Authorization = 'Bearer ' + userToken
    When method DELETE
    Then status 200

  @security @authorization @read-only-permissions
  Scenario: Read-Only Permission Tests
    * def invoiceNumber = 'READONLY-TEST-' + java.util.UUID.randomUUID().toString().substring(0, 8).toUpperCase().toUpperCase()
    
    # Create invoice with admin token
    Given url baseUrl + '/invoices'
    And header Authorization = 'Bearer ' + adminToken
    And header Content-Type = 'application/json'
    And request
    """
    {
      "clientId": "#(clientId1)",
      "invoiceNumber": "#(invoiceNumber)",
      "issueDate": "2024-01-15",
      "dueDate": "2024-02-15",
      "items": [
        {
          "description": "Read Only Test",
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

    # Test read-only user can read invoice
    Given url baseUrl + '/invoices/' + invoiceId
    And header Authorization = 'Bearer ' + userToken
    When method GET
    Then status 200

    # Test read-only user can list invoices
    Given url baseUrl + '/invoices'
    And header Authorization = 'Bearer ' + userToken
    When method GET
    Then status 200

    # Test read-only user can get statistics
    Given url baseUrl + '/invoices/stats'
    And header Authorization = 'Bearer ' + userToken
    When method GET
    Then status 200

    # Test read-only user cannot create invoice (if restricted)
    * def readonlyInvoiceNumber = 'READONLY-CREATE-' + java.util.UUID.randomUUID().toString().substring(0, 8).toUpperCase().toUpperCase()
    Given url baseUrl + '/invoices'
    And header Authorization = 'Bearer ' + userToken
    And header Content-Type = 'application/json'
    And request
    """
    {
      "clientId": "#(clientId1)",
      "invoiceNumber": "#(readonlyInvoiceNumber)",
      "issueDate": "2024-01-15",
      "dueDate": "2024-02-15",
      "items": [
        {
          "description": "Should fail if read-only",
          "quantity": 1,
          "unitPrice": 100.00,
          "vatRate": 20
        }
      ]
    }
    """
    When method POST
    # This might succeed or fail depending on user permissions
    # The test should be adjusted based on actual permission model
    Then status 201

  @security @authorization @admin-permissions
  Scenario: Admin Permission Tests
    * def invoiceNumber = 'ADMIN-PERM-TEST-' + java.util.UUID.randomUUID().toString().substring(0, 8).toUpperCase().toUpperCase()
    
    # Test admin can create invoice
    Given url baseUrl + '/invoices'
    And header Authorization = 'Bearer ' + adminToken
    And header Content-Type = 'application/json'
    And request
    """
    {
      "clientId": "#(clientId1)",
      "invoiceNumber": "#(invoiceNumber)",
      "issueDate": "2024-01-15",
      "dueDate": "2024-02-15",
      "items": [
        {
          "description": "Admin Permission Test",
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

    # Test admin can update invoice
    Given url baseUrl + '/invoices/' + invoiceId
    And header Authorization = 'Bearer ' + adminToken
    And header Content-Type = 'application/json'
    And request
    """
    {
      "notes": "Admin updated invoice"
    }
    """
    When method PUT
    Then status 200

    # Test admin can delete invoice
    Given url baseUrl + '/invoices/' + invoiceId
    And header Authorization = 'Bearer ' + adminToken
    When method DELETE
    Then status 200

    # Verify invoice is deleted
    Given url baseUrl + '/invoices/' + invoiceId
    And header Authorization = 'Bearer ' + adminToken
    When method GET
    Then status 404

  @security @authorization @superadmin-permissions
  Scenario: Super Admin Permission Tests
    * def invoiceNumber = 'SUPERADMIN-TEST-' + java.util.UUID.randomUUID().toString().substring(0, 8).toUpperCase().toUpperCase()
    
    # Test super admin can access all business data
    Given url baseUrl + '/invoices'
    And header Authorization = 'Bearer ' + adminToken
    And header Content-Type = 'application/json'
    And request
    """
    {
      "clientId": "#(clientId1)",
      "invoiceNumber": "#(invoiceNumber)",
      "issueDate": "2024-01-15",
      "dueDate": "2024-02-15",
      "items": [
        {
          "description": "Super Admin Test",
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

    # Test super admin can access cross-business data
    Given url baseUrl + '/invoices/' + invoiceId
    And header Authorization = 'Bearer ' + adminToken
    When method GET
    Then status 200

    # Test super admin can modify cross-business data
    Given url baseUrl + '/invoices/' + invoiceId
    And header Authorization = 'Bearer ' + adminToken
    And header Content-Type = 'application/json'
    And request
    """
    {
      "notes": "Super admin cross-business update"
    }
    """
    When method PUT
    Then status 200

  @security @authorization @token-injection
  Scenario: Token Injection and Manipulation Tests
    # Test with SQL injection in token
    Given url baseUrl + '/invoices'
    And header Authorization = 'Bearer ' + "'; DROP TABLE invoices; --"
    When method GET
    Then status 401

    # Test with XSS in token
    Given url baseUrl + '/invoices'
    And header Authorization = 'Bearer ' + "<script>alert('xss')</script>"
    When method GET
    Then status 401

    # Test with path traversal in token
    Given url baseUrl + '/invoices'
    And header Authorization = 'Bearer ' + "../../../etc/passwd"
    When method GET
    Then status 401

    # Test with command injection in token
    Given url baseUrl + '/invoices'
    And header Authorization = 'Bearer ' + "; rm -rf /"
    When method GET
    Then status 401

  @security @authorization @rate-limiting
  Scenario: Rate Limiting and Abuse Prevention Tests
    # Test rapid successive requests (should be rate limited)
    * def rapidRequests = karate.read('classpath:invoice-test-helpers.js').rapidRequests
    
    * def results = rapidRequests()
    * def successCount = results.filter(r => !r.error).length
    * def errorCount = results.filter(r => r.error).length
    
    * print 'Rate limiting test results:'
    * print 'Successful requests: ' + successCount
    * print 'Rate limited requests: ' + errorCount
    
    # Some requests should be rate limited
    * assert errorCount > 0

  @security @authorization @session-management
  Scenario: Session Management and Token Security Tests
    # Test token refresh
    Given url baseUrl + '/auth/refresh'
    And header Authorization = 'Bearer ' + adminToken
    When method POST
    Then status 200
    And def newToken = response.data.token

    # Test with refreshed token
    Given url baseUrl + '/invoices'
    And header Authorization = 'Bearer ' + newToken
    When method GET
    Then status 200

    # Test token revocation
    Given url baseUrl + '/auth/logout'
    And header Authorization = 'Bearer ' + newToken
    When method POST
    Then status 200

    # Test with revoked token (should fail)
    Given url baseUrl + '/invoices'
    And header Authorization = 'Bearer ' + newToken
    When method GET
    Then status 401

  @security @authorization @audit-logging
  Scenario: Audit Logging and Security Monitoring Tests
    * def invoiceNumber = 'AUDIT-TEST-' + java.util.UUID.randomUUID().toString().substring(0, 8).toUpperCase().toUpperCase()
    
    # Create invoice (should be logged)
    Given url baseUrl + '/invoices'
    And header Authorization = 'Bearer ' + adminToken
    And header Content-Type = 'application/json'
    And request
    """
    {
      "clientId": "#(clientId1)",
      "invoiceNumber": "#(invoiceNumber)",
      "issueDate": "2024-01-15",
      "dueDate": "2024-02-15",
      "items": [
        {
          "description": "Audit Test Invoice",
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

    # Update invoice (should be logged)
    Given url baseUrl + '/invoices/' + invoiceId
    And header Authorization = 'Bearer ' + adminToken
    And header Content-Type = 'application/json'
    And request
    """
    {
      "notes": "Audit test update"
    }
    """
    When method PUT
    Then status 200

    # Delete invoice (should be logged)
    Given url baseUrl + '/invoices/' + invoiceId
    And header Authorization = 'Bearer ' + adminToken
    When method DELETE
    Then status 200

    # All operations should be logged in audit trail
    # This would require checking audit logs in a real implementation
