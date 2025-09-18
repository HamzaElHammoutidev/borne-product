Feature: Invoice Performance Test Helper

  Background:
    * def baseUrl = baseUrl
    * def authToken = ''

  Scenario: Create invoice helper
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
          "description": "Performance Test Service",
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

  Scenario: Mark invoice as sent helper
    Given url baseUrl + '/invoices/' + invoiceId + '/mark-sent'
    And header Authorization = 'Bearer ' + authToken
    When method PUT
    Then status 200

  Scenario: Add item helper
    Given url baseUrl + '/invoices/' + invoiceId + '/items'
    And header Authorization = 'Bearer ' + authToken
    And header Content-Type = 'application/json'
    And request itemData
    When method POST
    Then status 200

  Scenario: Add payment helper
    Given url baseUrl + '/invoices/' + invoiceId + '/payments'
    And header Authorization = 'Bearer ' + authToken
    And header Content-Type = 'application/json'
    And request paymentData
    When method POST
    Then status 200

  Scenario: Update invoice helper
    Given url baseUrl + '/invoices/' + invoiceId
    And header Authorization = 'Bearer ' + authToken
    And header Content-Type = 'application/json'
    And request updateData
    When method PUT
    Then status 200

  Scenario: Read invoice helper
    Given url baseUrl + '/invoices/' + invoiceId
    And header Authorization = 'Bearer ' + authToken
    When method GET
    Then status 200

  Scenario: Delete invoice helper
    Given url baseUrl + '/invoices/' + invoiceId
    And header Authorization = 'Bearer ' + authToken
    When method DELETE
    Then status 200

  Scenario: Mark as paid helper
    Given url baseUrl + '/invoices/' + invoiceId + '/mark-paid'
    And header Authorization = 'Bearer ' + authToken
    When method PUT
    Then status 200

  Scenario: Mark as cancelled helper
    Given url baseUrl + '/invoices/' + invoiceId + '/mark-cancelled'
    And header Authorization = 'Bearer ' + authToken
    When method PUT
    Then status 200

  Scenario: Archive invoice helper
    Given url baseUrl + '/invoices/' + invoiceId + '/archive'
    And header Authorization = 'Bearer ' + authToken
    When method PUT
    Then status 200

  Scenario: Generic operation helper
    * def operation = operation || 'read'
    * def authHeader = authToken ? 'Bearer ' + authToken : ''
    
    * if (operation == 'create') 
    """
    function() {
      Given url baseUrl + '/invoices'
      And header Authorization = authHeader
      And header Content-Type = 'application/json'
      And request invoiceData
      When method POST
      Then status 201
    }
    """
    * else if (operation == 'read')
    """
    function() {
      Given url baseUrl + '/invoices/' + invoiceId
      And header Authorization = authHeader
      When method GET
      Then status 200
    }
    """
    * else if (operation == 'update')
    """
    function() {
      Given url baseUrl + '/invoices/' + invoiceId
      And header Authorization = authHeader
      And header Content-Type = 'application/json'
      And request updateData
      When method PUT
      Then status 200
    }
    """
    * else if (operation == 'delete')
    """
    function() {
      Given url baseUrl + '/invoices/' + invoiceId
      And header Authorization = authHeader
      When method DELETE
      Then status 200
    }
    """
    * else if (operation == 'mark-sent')
    """
    function() {
      Given url baseUrl + '/invoices/' + invoiceId + '/mark-sent'
      And header Authorization = authHeader
      When method PUT
      Then status 200
    }
    """
    * else if (operation == 'mark-paid')
    """
    function() {
      Given url baseUrl + '/invoices/' + invoiceId + '/mark-paid'
      And header Authorization = authHeader
      When method PUT
      Then status 200
    }
    """
    * else if (operation == 'mark-cancelled')
    """
    function() {
      Given url baseUrl + '/invoices/' + invoiceId + '/mark-cancelled'
      And header Authorization = authHeader
      When method PUT
      Then status 200
    }
    """
    * else if (operation == 'archive')
    """
    function() {
      Given url baseUrl + '/invoices/' + invoiceId + '/archive'
      And header Authorization = authHeader
      When method PUT
      Then status 200
    }
    """
    * else if (operation == 'add-item')
    """
    function() {
      Given url baseUrl + '/invoices/' + invoiceId + '/items'
      And header Authorization = authHeader
      And header Content-Type = 'application/json'
      And request itemData
      When method POST
      Then status 200
    }
    """
    * else if (operation == 'add-payment')
    """
    function() {
      Given url baseUrl + '/invoices/' + invoiceId + '/payments'
      And header Authorization = authHeader
      And header Content-Type = 'application/json'
      And request paymentData
      When method POST
      Then status 200
    }
    """
    * else if (operation == 'rapid-request')
    """
    function() {
      Given url baseUrl + '/invoices'
      And header Authorization = authHeader
      When method GET
      Then status 200
    }
    """
