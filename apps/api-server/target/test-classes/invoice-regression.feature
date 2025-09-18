Feature: Invoice Module Regression Tests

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

  Scenario: Complex invoice with multiple items and payments
    * def invoiceNumber = 'REGRESSION-' + java.util.UUID.randomUUID().toString().substring(0, 8).toUpperCase().toUpperCase()
    
    # Create complex invoice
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
      "paymentTerms": "Payment due within 30 days",
      "notes": "Complex regression test invoice",
      "items": [
        {
          "description": "Web Development Services",
          "quantity": 40,
          "unitPrice": 75.00,
          "vatRate": 20,
          "sortOrder": 1
        },
        {
          "description": "Domain Registration",
          "quantity": 1,
          "unitPrice": 15.00,
          "vatRate": 20,
          "sortOrder": 2
        },
        {
          "description": "SSL Certificate",
          "quantity": 1,
          "unitPrice": 25.00,
          "vatRate": 20,
          "sortOrder": 3
        }
      ]
    }
    """
    When method POST
    Then status 201
    And match response.data.items.length == 3
    And match response.data.totalAmount > 0
    And def invoiceId = response.data.id
    And def totalAmount = response.data.totalAmount

    # Verify calculations are correct
    * def expectedSubtotal = (40 * 75.00) + 15.00 + 25.00
    * def expectedVat = expectedSubtotal * 0.20
    * def expectedTotal = expectedSubtotal + expectedVat
    And match response.data.subtotal == expectedSubtotal
    And match response.data.totalVat == expectedVat
    And match response.data.totalAmount == expectedTotal

  Scenario: Invoice item management operations
    * def invoiceNumber = 'ITEMS-TEST-' + java.util.UUID.randomUUID().toString().substring(0, 8).toUpperCase().toUpperCase()
    
    # Create invoice with one item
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
          "description": "Initial Service",
          "quantity": 10,
          "unitPrice": 50.00,
          "vatRate": 20
        }
      ]
    }
    """
    When method POST
    Then status 201
    And def invoiceId = response.data.id
    And def initialItemId = response.data.items[0].id

    # Add new item
    Given url baseUrl + '/invoices/' + invoiceId + '/items'
    And header Authorization = 'Bearer ' + authToken
    And header Content-Type = 'application/json'
    And request
    """
    {
      "description": "Additional Service",
      "quantity": 5,
      "unitPrice": 30.00,
      "vatRate": 20
    }
    """
    When method POST
    Then status 200
    And match response.data.items.length == 2
    And def newItemId = response.data.items[1].id

    # Update the new item
    Given url baseUrl + '/invoices/' + invoiceId + '/items/' + newItemId
    And header Authorization = 'Bearer ' + authToken
    And header Content-Type = 'application/json'
    And request
    """
    {
      "description": "Updated Additional Service",
      "quantity": 8,
      "unitPrice": 35.00,
      "vatRate": 20
    }
    """
    When method PUT
    Then status 200
    And match response.data.items[1].description == 'Updated Additional Service'
    And match response.data.items[1].quantity == 8
    And match response.data.items[1].unitPrice == 35.00

    # Remove the updated item
    Given url baseUrl + '/invoices/' + invoiceId + '/items/' + newItemId
    And header Authorization = 'Bearer ' + authToken
    When method DELETE
    Then status 200
    And match response.data.items.length == 1

  Scenario: Payment management operations
    * def invoiceNumber = 'PAYMENTS-TEST-' + java.util.UUID.randomUUID().toString().substring(0, 8).toUpperCase().toUpperCase()
    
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
          "description": "Payment Test Service",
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
    And def totalAmount = response.data.totalAmount

    # Add first payment
    Given url baseUrl + '/invoices/' + invoiceId + '/payments'
    And header Authorization = 'Bearer ' + authToken
    And header Content-Type = 'application/json'
    And request
    """
    {
      "amount": 500.00,
      "paymentDate": "2024-01-20",
      "paymentMethod": "BANK_TRANSFER",
      "reference": "TXN-001",
      "notes": "First payment"
    }
    """
    When method POST
    Then status 200
    And match response.data.payments.length == 1
    And match response.data.paidAmount == 500.00
    And def firstPaymentId = response.data.payments[0].id

    # Add second payment
    Given url baseUrl + '/invoices/' + invoiceId + '/payments'
    And header Authorization = 'Bearer ' + authToken
    And header Content-Type = 'application/json'
    And request
    """
    {
      "amount": 300.00,
      "paymentDate": "2024-01-25",
      "paymentMethod": "CREDIT_CARD",
      "reference": "TXN-002",
      "notes": "Second payment"
    }
    """
    When method POST
    Then status 200
    And match response.data.payments.length == 2
    And match response.data.paidAmount == 800.00

    # Update first payment
    Given url baseUrl + '/invoices/' + invoiceId + '/payments/' + firstPaymentId
    And header Authorization = 'Bearer ' + authToken
    And header Content-Type = 'application/json'
    And request
    """
    {
      "amount": 600.00,
      "notes": "Updated first payment"
    }
    """
    When method PUT
    Then status 200
    And match response.data.paidAmount == 900.00

    # Get payments
    Given url baseUrl + '/invoices/' + invoiceId + '/payments'
    And header Authorization = 'Bearer ' + authToken
    When method GET
    Then status 200
    And match response.data.length == 2

  Scenario: Invoice status workflow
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
    And match response.data.status == 'DRAFT'
    And def invoiceId = response.data.id

    # Mark as sent
    Given url baseUrl + '/invoices/' + invoiceId + '/mark-sent'
    And header Authorization = 'Bearer ' + authToken
    When method PUT
    Then status 200
    And match response.data.status == 'SENT'

    # Try to add item to sent invoice (should fail)
    Given url baseUrl + '/invoices/' + invoiceId + '/items'
    And header Authorization = 'Bearer ' + authToken
    And header Content-Type = 'application/json'
    And request
    """
    {
      "description": "Should fail",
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
    And match response.data.status == 'PAID'

    # Archive paid invoice
    Given url baseUrl + '/invoices/' + invoiceId + '/archive'
    And header Authorization = 'Bearer ' + authToken
    When method PUT
    Then status 200
    And match response.data.status == 'ARCHIVED'

  Scenario: Invoice filtering and search
    * def invoiceNumber1 = 'FILTER-1-' + java.util.UUID.randomUUID().toString().substring(0, 8).toUpperCase().toUpperCase()
    * def invoiceNumber2 = 'FILTER-2-' + java.util.UUID.randomUUID().toString().substring(0, 8).toUpperCase().toUpperCase()
    
    # Create two invoices with different statuses
    Given url baseUrl + '/invoices'
    And header Authorization = 'Bearer ' + authToken
    And header Content-Type = 'application/json'
    And request
    """
    {
      "clientId": "#(clientId)",
      "invoiceNumber": "#(invoiceNumber1)",
      "issueDate": "2024-01-15",
      "dueDate": "2024-02-15",
      "items": [
        {
          "description": "Filter Test 1",
          "quantity": 1,
          "unitPrice": 100.00,
          "vatRate": 20
        }
      ]
    }
    """
    When method POST
    Then status 201
    And def invoiceId1 = response.data.id

    Given url baseUrl + '/invoices'
    And header Authorization = 'Bearer ' + authToken
    And header Content-Type = 'application/json'
    And request
    """
    {
      "clientId": "#(clientId)",
      "invoiceNumber": "#(invoiceNumber2)",
      "issueDate": "2024-01-15",
      "dueDate": "2024-02-15",
      "items": [
        {
          "description": "Filter Test 2",
          "quantity": 1,
          "unitPrice": 200.00,
          "vatRate": 20
        }
      ]
    }
    """
    When method POST
    Then status 201
    And def invoiceId2 = response.data.id

    # Mark second invoice as sent
    Given url baseUrl + '/invoices/' + invoiceId2 + '/mark-sent'
    And header Authorization = 'Bearer ' + authToken
    When method PUT
    Then status 200

    # Filter by draft status
    Given url baseUrl + '/invoices?status=draft'
    And header Authorization = 'Bearer ' + authToken
    When method GET
    Then status 200
    And match response.data.length >= 1

    # Filter by sent status
    Given url baseUrl + '/invoices?status=sent'
    And header Authorization = 'Bearer ' + authToken
    When method GET
    Then status 200
    And match response.data.length >= 1

    # Filter by client
    Given url baseUrl + '/invoices?clientId=' + clientId
    And header Authorization = 'Bearer ' + authToken
    When method GET
    Then status 200
    And match response.data.length >= 2

  Scenario: Error handling and validation
    # Test invalid invoice creation
    Given url baseUrl + '/invoices'
    And header Authorization = 'Bearer ' + authToken
    And header Content-Type = 'application/json'
    And request
    """
    {
      "clientId": null,
      "invoiceNumber": "",
      "issueDate": "2024-01-15",
      "items": []
    }
    """
    When method POST
    Then status 400

    # Test invalid payment amount
    * def invoiceNumber = 'VALIDATION-TEST-' + java.util.UUID.randomUUID().toString().substring(0, 8).toUpperCase().toUpperCase()
    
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
          "description": "Validation Test",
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

    # Try to add payment with amount exceeding invoice total
    Given url baseUrl + '/invoices/' + invoiceId + '/payments'
    And header Authorization = 'Bearer ' + authToken
    And header Content-Type = 'application/json'
    And request
    """
    {
      "amount": 1000.00,
      "paymentDate": "2024-01-20",
      "paymentMethod": "BANK_TRANSFER"
    }
    """
    When method POST
    Then status 400

  Scenario: Performance test - Multiple operations
    * def invoiceNumbers = []
    * def invoiceIds = []
    
    # Create multiple invoices
    * def createInvoice = karate.read('classpath:invoice-test-helpers.js').createInvoice
    
    # Create 5 invoices
    * def invoice1 = createInvoice(1)
    * def invoice2 = createInvoice(2)
    * def invoice3 = createInvoice(3)
    * def invoice4 = createInvoice(4)
    * def invoice5 = createInvoice(5)
    
    # Verify all invoices were created
    Given url baseUrl + '/invoices'
    And header Authorization = 'Bearer ' + authToken
    When method GET
    Then status 200
    And match response.data.length >= 5

    # Test bulk operations
    * def invoiceIds = [invoice1.id, invoice2.id, invoice3.id, invoice4.id, invoice5.id]
    
    # Mark all as sent
    * def markAsSent = function(id) 
    """
    function(id) {
      var response = karate.call('classpath:invoice-perf-helper.feature', { invoiceId: id, operation: 'mark-sent' });
      return response;
    }
    """
    
    * def result1 = markAsSent(invoiceIds[0])
    * def result2 = markAsSent(invoiceIds[1])
    * def result3 = markAsSent(invoiceIds[2])
    * def result4 = markAsSent(invoiceIds[3])
    * def result5 = markAsSent(invoiceIds[4])
    
    # Verify all are marked as sent
    Given url baseUrl + '/invoices?status=sent'
    And header Authorization = 'Bearer ' + authToken
    When method GET
    Then status 200
    And match response.data.length >= 5
