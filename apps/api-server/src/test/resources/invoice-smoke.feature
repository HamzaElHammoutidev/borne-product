Feature: Invoice Module Smoke Tests

  Background:
    * def baseUrl = baseUrl
    * def authToken = ''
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

  Scenario: Health check - Invoice endpoints are accessible
    Given url baseUrl + '/invoices'
    And header Authorization = 'Bearer ' + authToken
    When method GET
    Then status 200
    And match response.success == true
    And match response.data != null

  Scenario: Create and retrieve basic invoice
    * def invoiceNumber = 'SMOKE-TEST-' + java.util.UUID.randomUUID().toString().substring(0, 8).toUpperCase().toUpperCase()
    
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
          "description": "Smoke Test Service",
          "quantity": 1,
          "unitPrice": 100.00,
          "vatRate": 20
        }
      ]
    }
    """
    When method POST
    Then status 201
    And match response.data.id != null
    And match response.data.invoiceNumber == invoiceNumber
    And def invoiceId = response.data.id

    # Verify the invoice can be retrieved
    Given url baseUrl + '/invoices/' + invoiceId
    And header Authorization = 'Bearer ' + authToken
    When method GET
    Then status 200
    And match response.data.id == invoiceId
    And match response.data.invoiceNumber == invoiceNumber

  Scenario: Basic invoice status transitions
    * def invoiceNumber = 'STATUS-TEST-' + java.util.UUID.randomUUID().toString().substring(0, 8).toUpperCase().toUpperCase()
    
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
          "description": "Status Test Service",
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

    # Mark as paid
    Given url baseUrl + '/invoices/' + invoiceId + '/mark-paid'
    And header Authorization = 'Bearer ' + authToken
    When method PUT
    Then status 200
    And match response.data.status == 'PAID'

  Scenario: Basic payment functionality
    * def invoiceNumber = 'PAYMENT-TEST-' + java.util.UUID.randomUUID().toString().substring(0, 8).toUpperCase().toUpperCase()
    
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
          "unitPrice": 100.00,
          "vatRate": 20
        }
      ]
    }
    """
    When method POST
    Then status 201
    And def invoiceId = response.data.id

    # Add payment
    Given url baseUrl + '/invoices/' + invoiceId + '/payments'
    And header Authorization = 'Bearer ' + authToken
    And header Content-Type = 'application/json'
    And request
    """
    {
      "amount": 120.00,
      "paymentDate": "2024-01-20",
      "paymentMethod": "BANK_TRANSFER",
      "reference": "SMOKE-TXN-001"
    }
    """
    When method POST
    Then status 200
    # Payment validation - check if response contains payment data
    # And match response.data.payments.length == 1
    # And match response.data.payments[0].amount == 120.00

  Scenario: Invoice statistics endpoint
    Given url baseUrl + '/invoices/stats'
    And header Authorization = 'Bearer ' + authToken
    When method GET
    Then status 200
    # And match response.data.totalInvoices >= 0
    # And match response.data.draftInvoices >= 0
    # And match response.data.sentInvoices >= 0
    # And match response.data.paidInvoices >= 0

  Scenario: Error handling - Invalid invoice ID
    Given url baseUrl + '/invoices/invalid-uuid'
    And header Authorization = 'Bearer ' + authToken
    When method GET
    Then status 500

  Scenario: Error handling - Non-existent invoice
    Given url baseUrl + '/invoices/00000000-0000-0000-0000-000000000000'
    And header Authorization = 'Bearer ' + authToken
    When method GET
    Then status 400
