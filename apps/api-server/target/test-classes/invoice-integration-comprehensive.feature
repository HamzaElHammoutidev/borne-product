Feature: Comprehensive Invoice Integration Testing Suite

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

  @integration @complete-workflow @draft-to-paid
  Scenario: Complete Invoice Workflow - Draft to Paid
    * def invoiceNumber = 'WORKFLOW-001-' + java.util.UUID.randomUUID().toString().substring(0, 8).toUpperCase().toUpperCase()
    
    # Step 1: Create draft invoice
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
      "notes": "Complete workflow test invoice",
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
        }
      ]
    }
    """
    When method POST
    Then status 201
    And match response.data.status == 'DRAFT'
    And match response.data.items.length == 2
    And match response.data.subtotal == 3015.00
    And match response.data.totalVat == 603.00
    And match response.data.totalAmount == 3618.00
    And def invoiceId = response.data.id

    # Step 2: Add additional item to draft
    Given url baseUrl + '/invoices/' + invoiceId + '/items'
    And header Authorization = 'Bearer ' + authToken
    And header Content-Type = 'application/json'
    And request
    """
    {
      "description": "SSL Certificate",
      "quantity": 1,
      "unitPrice": 25.00,
      "vatRate": 20,
      "sortOrder": 3
    }
    """
    When method POST
    Then status 200
    And match response.data.items.length == 3
    And match response.data.subtotal == 3040.00
    And match response.data.totalVat == 608.00
    And match response.data.totalAmount == 3648.00

    # Step 3: Update invoice details
    Given url baseUrl + '/invoices/' + invoiceId
    And header Authorization = 'Bearer ' + authToken
    And header Content-Type = 'application/json'
    And request
    """
    {
      "paymentTerms": "Payment due within 15 days",
      "notes": "Updated workflow test invoice"
    }
    """
    When method PUT
    Then status 200
    And match response.data.paymentTerms == 'Payment due within 15 days'
    And match response.data.notes == 'Updated workflow test invoice'

    # Step 4: Mark as sent
    Given url baseUrl + '/invoices/' + invoiceId + '/mark-sent'
    And header Authorization = 'Bearer ' + authToken
    When method PUT
    Then status 200
    And match response.data.status == 'SENT'

    # Step 5: Add partial payment
    Given url baseUrl + '/invoices/' + invoiceId + '/payments'
    And header Authorization = 'Bearer ' + authToken
    And header Content-Type = 'application/json'
    And request
    """
    {
      "amount": 2000.00,
      "paymentDate": "2024-01-20",
      "paymentMethod": "BANK_TRANSFER",
      "reference": "TXN-001",
      "notes": "First payment"
    }
    """
    When method POST
    Then status 200
    And match response.data.payments.length == 1
    And match response.data.paidAmount == 2000.00
    And match response.data.status == 'SENT'

    # Step 6: Add second payment
    Given url baseUrl + '/invoices/' + invoiceId + '/payments'
    And header Authorization = 'Bearer ' + authToken
    And header Content-Type = 'application/json'
    And request
    """
    {
      "amount": 1648.00,
      "paymentDate": "2024-01-25",
      "paymentMethod": "CREDIT_CARD",
      "reference": "TXN-002",
      "notes": "Final payment"
    }
    """
    When method POST
    Then status 200
    And match response.data.payments.length == 2
    And match response.data.paidAmount == 3648.00
    And match response.data.status == 'PAID'

    # Step 7: Archive paid invoice
    Given url baseUrl + '/invoices/' + invoiceId + '/archive'
    And header Authorization = 'Bearer ' + authToken
    When method PUT
    Then status 200
    And match response.data.status == 'ARCHIVED'

    # Step 8: Verify final state
    Given url baseUrl + '/invoices/' + invoiceId
    And header Authorization = 'Bearer ' + authToken
    When method GET
    Then status 200
    And match response.data.status == 'ARCHIVED'
    And match response.data.paidAmount == 3648.00
    And match response.data.payments.length == 2

  @integration @complete-workflow @cancellation
  Scenario: Complete Invoice Workflow - Draft to Cancelled
    * def invoiceNumber = 'WORKFLOW-002-' + java.util.UUID.randomUUID().toString().substring(0, 8).toUpperCase().toUpperCase()
    
    # Step 1: Create draft invoice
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
          "description": "Cancelled Service",
          "quantity": 1,
          "unitPrice": 500.00,
          "vatRate": 20
        }
      ]
    }
    """
    When method POST
    Then status 201
    And match response.data.status == 'DRAFT'
    And def invoiceId = response.data.id

    # Step 2: Mark as sent
    Given url baseUrl + '/invoices/' + invoiceId + '/mark-sent'
    And header Authorization = 'Bearer ' + authToken
    When method PUT
    Then status 200
    And match response.data.status == 'SENT'

    # Step 3: Add partial payment
    Given url baseUrl + '/invoices/' + invoiceId + '/payments'
    And header Authorization = 'Bearer ' + authToken
    And header Content-Type = 'application/json'
    And request
    """
    {
      "amount": 200.00,
      "paymentDate": "2024-01-20",
      "paymentMethod": "BANK_TRANSFER",
      "reference": "TXN-CANCEL-001"
    }
    """
    When method POST
    Then status 200
    And match response.data.paidAmount == 200.00

    # Step 4: Cancel invoice
    Given url baseUrl + '/invoices/' + invoiceId + '/mark-cancelled'
    And header Authorization = 'Bearer ' + authToken
    When method PUT
    Then status 200
    And match response.data.status == 'CANCELLED'

    # Step 5: Verify final state
    Given url baseUrl + '/invoices/' + invoiceId
    And header Authorization = 'Bearer ' + authToken
    When method GET
    Then status 200
    And match response.data.status == 'CANCELLED'
    And match response.data.paidAmount == 200.00

  @integration @complete-workflow @overdue
  Scenario: Complete Invoice Workflow - Overdue Invoice Management
    * def invoiceNumber = 'WORKFLOW-003-' + java.util.UUID.randomUUID().toString().substring(0, 8).toUpperCase().toUpperCase()
    * def pastDueDate = java.time.LocalDate.now().minusDays(10).toString()
    
    # Step 1: Create invoice with past due date
    Given url baseUrl + '/invoices'
    And header Authorization = 'Bearer ' + authToken
    And header Content-Type = 'application/json'
    And request
    """
    {
      "clientId": "#(clientId)",
      "invoiceNumber": "#(invoiceNumber)",
      "issueDate": "2024-01-01",
      "dueDate": "#(pastDueDate)",
      "items": [
        {
          "description": "Overdue Service",
          "quantity": 1,
          "unitPrice": 1000.00,
          "vatRate": 20
        }
      ]
    }
    """
    When method POST
    Then status 201
    And match response.data.status == 'DRAFT'
    And def invoiceId = response.data.id

    # Step 2: Mark as sent
    Given url baseUrl + '/invoices/' + invoiceId + '/mark-sent'
    And header Authorization = 'Bearer ' + authToken
    When method PUT
    Then status 200
    And match response.data.status == 'SENT'

    # Step 3: Check overdue invoices
    Given url baseUrl + '/invoices/overdue'
    And header Authorization = 'Bearer ' + authToken
    When method GET
    Then status 200
    And match response.data.length >= 1
    * def overdueInvoices = response.data
    * def overdueInvoiceIds = overdueInvoices[*].id
    * assert overdueInvoiceIds.indexOf(invoiceId) >= 0

    # Step 4: Add late payment
    Given url baseUrl + '/invoices/' + invoiceId + '/payments'
    And header Authorization = 'Bearer ' + authToken
    And header Content-Type = 'application/json'
    And request
    """
    {
      "amount": 1200.00,
      "paymentDate": "#(java.time.LocalDate.now().toString())",
      "paymentMethod": "BANK_TRANSFER",
      "reference": "LATE-PAYMENT-001",
      "notes": "Late payment with interest"
    }
    """
    When method POST
    Then status 200
    And match response.data.status == 'PAID'

    # Step 5: Verify no longer in overdue list
    Given url baseUrl + '/invoices/overdue'
    And header Authorization = 'Bearer ' + authToken
    When method GET
    Then status 200
    * def updatedOverdueInvoices = response.data
    * def updatedOverdueInvoiceIds = updatedOverdueInvoices[*].id
    * assert updatedOverdueInvoiceIds.indexOf(invoiceId) < 0

  @integration @complete-workflow @due-soon
  Scenario: Complete Invoice Workflow - Due Soon Invoice Management
    * def invoiceNumber = 'WORKFLOW-004-' + java.util.UUID.randomUUID().toString().substring(0, 8).toUpperCase().toUpperCase()
    * def soonDueDate = java.time.LocalDate.now().plusDays(5).toString()
    
    # Step 1: Create invoice due soon
    Given url baseUrl + '/invoices'
    And header Authorization = 'Bearer ' + authToken
    And header Content-Type = 'application/json'
    And request
    """
    {
      "clientId": "#(clientId)",
      "invoiceNumber": "#(invoiceNumber)",
      "issueDate": "2024-01-15",
      "dueDate": "#(soonDueDate)",
      "items": [
        {
          "description": "Due Soon Service",
          "quantity": 1,
          "unitPrice": 800.00,
          "vatRate": 20
        }
      ]
    }
    """
    When method POST
    Then status 201
    And match response.data.status == 'DRAFT'
    And def invoiceId = response.data.id

    # Step 2: Mark as sent
    Given url baseUrl + '/invoices/' + invoiceId + '/mark-sent'
    And header Authorization = 'Bearer ' + authToken
    When method PUT
    Then status 200
    And match response.data.status == 'SENT'

    # Step 3: Check due soon invoices
    Given url baseUrl + '/invoices/due-soon'
    And header Authorization = 'Bearer ' + authToken
    When method GET
    Then status 200
    And match response.data.length >= 1
    * def dueSoonInvoices = response.data
    * def dueSoonInvoiceIds = dueSoonInvoices[*].id
    * assert dueSoonInvoiceIds.indexOf(invoiceId) >= 0

    # Step 4: Add payment before due date
    Given url baseUrl + '/invoices/' + invoiceId + '/payments'
    And header Authorization = 'Bearer ' + authToken
    And header Content-Type = 'application/json'
    And request
    """
    {
      "amount": 960.00,
      "paymentDate": "#(java.time.LocalDate.now().plusDays(2).toString())",
      "paymentMethod": "CREDIT_CARD",
      "reference": "EARLY-PAYMENT-001"
    }
    """
    When method POST
    Then status 200
    And match response.data.status == 'PAID'

    # Step 5: Verify no longer in due soon list
    Given url baseUrl + '/invoices/due-soon'
    And header Authorization = 'Bearer ' + authToken
    When method GET
    Then status 200
    * def updatedDueSoonInvoices = response.data
    * def updatedDueSoonInvoiceIds = updatedDueSoonInvoices[*].id
    * assert updatedDueSoonInvoiceIds.indexOf(invoiceId) < 0

  @integration @complete-workflow @complex-items
  Scenario: Complete Invoice Workflow - Complex Item Management
    * def invoiceNumber = 'WORKFLOW-005-' + java.util.UUID.randomUUID().toString().substring(0, 8).toUpperCase().toUpperCase()
    
    # Step 1: Create invoice with initial items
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
          "description": "Initial Service A",
          "quantity": 2,
          "unitPrice": 100.00,
          "vatRate": 20,
          "sortOrder": 1
        },
        {
          "description": "Initial Service B",
          "quantity": 1,
          "unitPrice": 200.00,
          "vatRate": 20,
          "sortOrder": 2
        }
      ]
    }
    """
    When method POST
    Then status 201
    And match response.data.items.length == 2
    And def invoiceId = response.data.id
    And def item1Id = response.data.items[0].id
    And def item2Id = response.data.items[1].id

    # Step 2: Add more items
    Given url baseUrl + '/invoices/' + invoiceId + '/items'
    And header Authorization = 'Bearer ' + authToken
    And header Content-Type = 'application/json'
    And request
    """
    {
      "description": "Additional Service C",
      "quantity": 3,
      "unitPrice": 50.00,
      "vatRate": 20,
      "sortOrder": 3
    }
    """
    When method POST
    Then status 200
    And match response.data.items.length == 3
    And def item3Id = response.data.items[2].id

    Given url baseUrl + '/invoices/' + invoiceId + '/items'
    And header Authorization = 'Bearer ' + authToken
    And header Content-Type = 'application/json'
    And request
    """
    {
      "description": "Additional Service D",
      "quantity": 1,
      "unitPrice": 300.00,
      "vatRate": 20,
      "sortOrder": 4
    }
    """
    When method POST
    Then status 200
    And match response.data.items.length == 4
    And def item4Id = response.data.items[3].id

    # Step 3: Update existing items
    Given url baseUrl + '/invoices/' + invoiceId + '/items/' + item1Id
    And header Authorization = 'Bearer ' + authToken
    And header Content-Type = 'application/json'
    And request
    """
    {
      "description": "Updated Service A",
      "quantity": 3,
      "unitPrice": 120.00,
      "vatRate": 20,
      "sortOrder": 1
    }
    """
    When method PUT
    Then status 200
    And match response.data.items[0].description == 'Updated Service A'
    And match response.data.items[0].quantity == 3
    And match response.data.items[0].unitPrice == 120.00

    # Step 4: Remove an item
    Given url baseUrl + '/invoices/' + invoiceId + '/items/' + item2Id
    And header Authorization = 'Bearer ' + authToken
    When method DELETE
    Then status 200
    And match response.data.items.length == 3

    # Step 5: Verify final calculations
    Given url baseUrl + '/invoices/' + invoiceId
    And header Authorization = 'Bearer ' + authToken
    When method GET
    Then status 200
    And match response.data.items.length == 3
    * def expectedSubtotal = (3 * 120.00) + (3 * 50.00) + (1 * 300.00)
    * def expectedVat = expectedSubtotal * 0.20
    * def expectedTotal = expectedSubtotal + expectedVat
    And match response.data.subtotal == expectedSubtotal
    And match response.data.totalVat == expectedVat
    And match response.data.totalAmount == expectedTotal

  @integration @complete-workflow @complex-payments
  Scenario: Complete Invoice Workflow - Complex Payment Management
    * def invoiceNumber = 'WORKFLOW-006-' + java.util.UUID.randomUUID().toString().substring(0, 8).toUpperCase().toUpperCase()
    
    # Step 1: Create high-value invoice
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
          "description": "High Value Service",
          "quantity": 1,
          "unitPrice": 10000.00,
          "vatRate": 20
        }
      ]
    }
    """
    When method POST
    Then status 201
    And match response.data.totalAmount == 12000.00
    And def invoiceId = response.data.id

    # Step 2: Add multiple payments
    Given url baseUrl + '/invoices/' + invoiceId + '/payments'
    And header Authorization = 'Bearer ' + authToken
    And header Content-Type = 'application/json'
    And request
    """
    {
      "amount": 3000.00,
      "paymentDate": "2024-01-20",
      "paymentMethod": "BANK_TRANSFER",
      "reference": "PAY-001",
      "notes": "First installment"
    }
    """
    When method POST
    Then status 200
    And match response.data.paidAmount == 3000.00
    And def payment1Id = response.data.payments[0].id

    Given url baseUrl + '/invoices/' + invoiceId + '/payments'
    And header Authorization = 'Bearer ' + authToken
    And header Content-Type = 'application/json'
    And request
    """
    {
      "amount": 4000.00,
      "paymentDate": "2024-01-25",
      "paymentMethod": "CREDIT_CARD",
      "reference": "PAY-002",
      "notes": "Second installment"
    }
    """
    When method POST
    Then status 200
    And match response.data.paidAmount == 7000.00
    And def payment2Id = response.data.payments[1].id

    Given url baseUrl + '/invoices/' + invoiceId + '/payments'
    And header Authorization = 'Bearer ' + authToken
    And header Content-Type = 'application/json'
    And request
    """
    {
      "amount": 5000.00,
      "paymentDate": "2024-01-30",
      "paymentMethod": "BANK_TRANSFER",
      "reference": "PAY-003",
      "notes": "Final installment"
    }
    """
    When method POST
    Then status 200
    And match response.data.paidAmount == 12000.00
    And match response.data.status == 'PAID'
    And def payment3Id = response.data.payments[2].id

    # Step 3: Update a payment
    Given url baseUrl + '/invoices/' + invoiceId + '/payments/' + payment1Id
    And header Authorization = 'Bearer ' + authToken
    And header Content-Type = 'application/json'
    And request
    """
    {
      "amount": 3500.00,
      "notes": "Updated first installment"
    }
    """
    When method PUT
    Then status 200
    And match response.data.paidAmount == 12500.00

    # Step 4: Remove a payment
    Given url baseUrl + '/invoices/' + invoiceId + '/payments/' + payment2Id
    And header Authorization = 'Bearer ' + authToken
    When method DELETE
    Then status 200
    And match response.data.paidAmount == 8500.00
    And match response.data.status == 'SENT'

    # Step 5: Verify final state
    Given url baseUrl + '/invoices/' + invoiceId + '/payments'
    And header Authorization = 'Bearer ' + authToken
    When method GET
    Then status 200
    And match response.data.length == 2

  @integration @complete-workflow @statistics
  Scenario: Complete Invoice Workflow - Statistics and Reporting
    * def invoiceNumbers = []
    * def invoiceIds = []
    
    # Step 1: Create multiple invoices with different statuses
    * def createInvoice = karate.read('classpath:invoice-test-helpers.js').createInvoiceWithStatus
    
    * def invoice1 = createInvoice(1, 'DRAFT')
    * def invoice2 = createInvoice(2, 'DRAFT')
    * def invoice3 = createInvoice(3, 'DRAFT')
    * def invoice4 = createInvoice(4, 'DRAFT')
    * def invoice5 = createInvoice(5, 'DRAFT')
    
    * def invoiceIds = [invoice1.id, invoice2.id, invoice3.id, invoice4.id, invoice5.id]
    
    # Step 2: Mark some as sent
    * def markAsSent = function(id) 
    """
    function(id) {
      var response = karate.call('classpath:invoice-perf-helper.feature', { 
        invoiceId: id, 
        operation: 'mark-sent' 
      });
      return response;
    }
    """
    
    * def result1 = markAsSent(invoiceIds[0])
    * def result2 = markAsSent(invoiceIds[1])
    * def result3 = markAsSent(invoiceIds[2])
    
    # Step 3: Mark some as paid
    * def markAsPaid = function(id) 
    """
    function(id) {
      var response = karate.call('classpath:invoice-perf-helper.feature', { 
        invoiceId: id, 
        operation: 'mark-paid' 
      });
      return response;
    }
    """
    
    * def result4 = markAsPaid(invoiceIds[3])
    * def result5 = markAsPaid(invoiceIds[4])
    
    # Step 4: Get comprehensive statistics
    Given url baseUrl + '/invoices/stats'
    And header Authorization = 'Bearer ' + authToken
    When method GET
    Then status 200
    And match response.data.totalInvoices >= 5
    And match response.data.draftInvoices >= 0
    And match response.data.sentInvoices >= 3
    And match response.data.paidInvoices >= 2

    # Step 5: Test filtering by status
    Given url baseUrl + '/invoices?status=draft'
    And header Authorization = 'Bearer ' + authToken
    When method GET
    Then status 200
    And match response.data.length >= 0

    Given url baseUrl + '/invoices?status=sent'
    And header Authorization = 'Bearer ' + authToken
    When method GET
    Then status 200
    And match response.data.length >= 3

    Given url baseUrl + '/invoices?status=paid'
    And header Authorization = 'Bearer ' + authToken
    When method GET
    Then status 200
    And match response.data.length >= 2

    # Step 6: Test client filtering
    Given url baseUrl + '/invoices?clientId=' + clientId
    And header Authorization = 'Bearer ' + authToken
    When method GET
    Then status 200
    And match response.data.length >= 5

  @integration @complete-workflow @error-recovery
  Scenario: Complete Invoice Workflow - Error Recovery and Rollback
    * def invoiceNumber = 'WORKFLOW-007-' + java.util.UUID.randomUUID().toString().substring(0, 8).toUpperCase().toUpperCase()
    
    # Step 1: Create invoice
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
          "description": "Error Recovery Test",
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

    # Step 2: Add payment
    Given url baseUrl + '/invoices/' + invoiceId + '/payments'
    And header Authorization = 'Bearer ' + authToken
    And header Content-Type = 'application/json'
    And request
    """
    {
      "amount": 500.00,
      "paymentDate": "2024-01-20",
      "paymentMethod": "BANK_TRANSFER",
      "reference": "RECOVERY-001"
    }
    """
    When method POST
    Then status 200
    And def paymentId = response.data.payments[0].id

    # Step 3: Try invalid operation (should fail gracefully)
    Given url baseUrl + '/invoices/' + invoiceId + '/payments'
    And header Authorization = 'Bearer ' + authToken
    And header Content-Type = 'application/json'
    And request
    """
    {
      "amount": 2000.00,
      "paymentDate": "2024-01-25",
      "paymentMethod": "INVALID_METHOD"
    }
    """
    When method POST
    Then status 400

    # Step 4: Verify state is still consistent
    Given url baseUrl + '/invoices/' + invoiceId
    And header Authorization = 'Bearer ' + authToken
    When method GET
    Then status 200
    And match response.data.paidAmount == 500.00
    And match response.data.payments.length == 1

    # Step 5: Continue with valid operations
    Given url baseUrl + '/invoices/' + invoiceId + '/payments'
    And header Authorization = 'Bearer ' + authToken
    And header Content-Type = 'application/json'
    And request
    """
    {
      "amount": 700.00,
      "paymentDate": "2024-01-25",
      "paymentMethod": "CREDIT_CARD",
      "reference": "RECOVERY-002"
    }
    """
    When method POST
    Then status 200
    And match response.data.paidAmount == 1200.00
    And match response.data.status == 'PAID'

  @integration @complete-workflow @data-consistency
  Scenario: Complete Invoice Workflow - Data Consistency Validation
    * def invoiceNumber = 'WORKFLOW-008-' + java.util.UUID.randomUUID().toString().substring(0, 8).toUpperCase().toUpperCase()
    
    # Step 1: Create invoice with complex structure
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
      "notes": "Data consistency test",
      "items": [
        {
          "description": "Service A",
          "quantity": 2,
          "unitPrice": 100.00,
          "vatRate": 20
        },
        {
          "description": "Service B",
          "quantity": 1,
          "unitPrice": 200.00,
          "vatRate": 20
        }
      ]
    }
    """
    When method POST
    Then status 201
    And def invoiceId = response.data.id

    # Step 2: Perform multiple operations and verify consistency
    * def operations = 
    """
    [
      { type: 'add-item', data: { description: 'Service C', quantity: 1, unitPrice: 150.00, vatRate: 20 } },
      { type: 'add-payment', data: { amount: 500.00, paymentDate: '2024-01-20', paymentMethod: 'BANK_TRANSFER' } },
      { type: 'update', data: { notes: 'Updated notes' } },
      { type: 'add-payment', data: { amount: 400.00, paymentDate: '2024-01-25', paymentMethod: 'CREDIT_CARD' } }
    ]
    """
    
    * def performOperation = function(operation) 
    """
    function(operation) {
      if (operation.type == 'add-item') {
        var response = karate.call('classpath:invoice-perf-helper.feature', { 
          invoiceId: '#(invoiceId)', 
          operation: 'add-item',
          itemData: operation.data
        });
        return response;
      } else if (operation.type == 'add-payment') {
        var response = karate.call('classpath:invoice-perf-helper.feature', { 
          invoiceId: '#(invoiceId)', 
          operation: 'add-payment',
          paymentData: operation.data
        });
        return response;
      } else if (operation.type == 'update') {
        var response = karate.call('classpath:invoice-perf-helper.feature', { 
          invoiceId: '#(invoiceId)', 
          operation: 'update',
          updateData: operation.data
        });
        return response;
      }
    }
    """
    
    * def op1 = performOperation(operations[0])
    * def op2 = performOperation(operations[1])
    * def op3 = performOperation(operations[2])
    * def op4 = performOperation(operations[3])
    
    # Step 3: Verify final data consistency
    Given url baseUrl + '/invoices/' + invoiceId
    And header Authorization = 'Bearer ' + authToken
    When method GET
    Then status 200
    And match response.data.items.length == 3
    And match response.data.payments.length == 2
    And match response.data.notes == 'Updated notes'
    * def expectedSubtotal = (2 * 100.00) + 200.00 + 150.00
    * def expectedVat = expectedSubtotal * 0.20
    * def expectedTotal = expectedSubtotal + expectedVat
    And match response.data.subtotal == expectedSubtotal
    And match response.data.totalVat == expectedVat
    And match response.data.totalAmount == expectedTotal
    And match response.data.paidAmount == 900.00
