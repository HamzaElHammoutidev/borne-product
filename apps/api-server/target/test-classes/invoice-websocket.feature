Feature: Invoice WebSocket Testing Suite

  Background:
    * def baseUrl = baseUrl
    * def wsUrl = 'ws://localhost:' + (karate.properties['local.server.port'] || '8080') + '/api/ws/invoices'
    * def sockJsUrl = 'http://localhost:' + (karate.properties['local.server.port'] || '8080') + '/api/ws/invoices'
    * def authToken = ''
    * def businessId = '00000000-0000-0000-0000-000000000001'
    * def clientId = '11111111-1111-1111-1111-111111111111'
    * def invoiceId = ''
    * def websocketMessages = []
    
    # Login to get authentication token for API calls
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

  @ignore @websocket @invoice-created
  Scenario: WebSocket - Invoice Created Notification
    * def invoiceNumber = 'WS-CREATE-' + java.util.UUID.randomUUID().toString().substring(0, 8).toUpperCase()
    
    # Connect to WebSocket using SockJS
    * def ws = karate.webSocket(sockJsUrl)
    
    # Send STOMP CONNECT frame
    * ws.send('CONNECT\naccept-version:1.1,1.0\nheart-beat:10000,10000\n\n\x00')
    
    # Wait for CONNECTED frame
    * def connected = ws.receive()
    * print 'WebSocket connected:', connected
    
    # Subscribe to invoice notifications
    * ws.send('SUBSCRIBE\nid:sub-0\ndestination:/topic/invoices/enterprise/' + businessId + '\n\n\x00')
    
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
          "description": "WebSocket Test Service",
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
    
    # Wait for WebSocket message (STOMP MESSAGE frame)
    * def message = ws.receive()
    * print 'Received WebSocket message:', message
    * match message contains 'MESSAGE'
    * match message contains 'INVOICE_CREATED'
    * match message contains invoiceId
    * match message contains invoiceNumber
    
    # Unsubscribe and disconnect
    * ws.send('UNSUBSCRIBE\nid:sub-0\n\n\x00')
    * ws.send('DISCONNECT\n\n\x00')
    * ws.close()

  @ignore @websocket @invoice-updated
  Scenario: WebSocket - Invoice Updated Notification
    * def invoiceNumber = 'WS-UPDATE-' + java.util.UUID.randomUUID().toString().substring(0, 8).toUpperCase().toUpperCase()
    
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
          "description": "WebSocket Update Test",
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
    
    # Connect to WebSocket
    * def ws = karate.webSocket(wsUrl)
    * ws.send('{"type": "subscribe", "enterpriseId": "' + businessId + '"}')
    
    # Update invoice
    Given url baseUrl + '/invoices/' + invoiceId
    And header Authorization = 'Bearer ' + authToken
    And header Content-Type = 'application/json'
    And request
    """
    {
      "notes": "Updated via WebSocket test"
    }
    """
    When method PUT
    Then status 200
    
    # Wait for WebSocket message
    * def message = ws.receive()
    * print 'Received WebSocket message:', message
    * match message.type == 'INVOICE_UPDATED'
    * match message.data.id == invoiceId
    * match message.data.notes == 'Updated via WebSocket test'
    
    # Close WebSocket
    * ws.close()

  @ignore @websocket @invoice-deleted
  Scenario: WebSocket - Invoice Deleted Notification
    * def invoiceNumber = 'WS-DELETE-' + java.util.UUID.randomUUID().toString().substring(0, 8).toUpperCase().toUpperCase()
    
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
          "description": "WebSocket Delete Test",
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
    
    # Connect to WebSocket
    * def ws = karate.webSocket(wsUrl)
    * ws.send('{"type": "subscribe", "enterpriseId": "' + businessId + '"}')
    
    # Delete invoice
    Given url baseUrl + '/invoices/' + invoiceId
    And header Authorization = 'Bearer ' + authToken
    When method DELETE
    Then status 200
    
    # Wait for WebSocket message
    * def message = ws.receive()
    * print 'Received WebSocket message:', message
    * match message.type == 'INVOICE_DELETED'
    * match message.data == invoiceId
    
    # Close WebSocket
    * ws.close()

  @ignore @websocket @invoice-status-changed
  Scenario: WebSocket - Invoice Status Changed Notification
    * def invoiceNumber = 'WS-STATUS-' + java.util.UUID.randomUUID().toString().substring(0, 8).toUpperCase().toUpperCase()
    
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
          "description": "WebSocket Status Test",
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
    
    # Connect to WebSocket
    * def ws = karate.webSocket(wsUrl)
    * ws.send('{"type": "subscribe", "enterpriseId": "' + businessId + '"}')
    
    # Mark as sent
    Given url baseUrl + '/invoices/' + invoiceId + '/mark-sent'
    And header Authorization = 'Bearer ' + authToken
    When method PUT
    Then status 200
    
    # Wait for WebSocket message
    * def message = ws.receive()
    * print 'Received WebSocket message:', message
    * match message.type == 'INVOICE_STATUS_CHANGED'
    * match message.data.invoice.id == invoiceId
    * match message.data.oldStatus == 'DRAFT'
    * match message.data.newStatus == 'SENT'
    
    # Mark as paid
    Given url baseUrl + '/invoices/' + invoiceId + '/mark-paid'
    And header Authorization = 'Bearer ' + authToken
    When method PUT
    Then status 200
    
    # Wait for another WebSocket message
    * def message2 = ws.receive()
    * print 'Received WebSocket message 2:', message2
    * match message2.type == 'INVOICE_STATUS_CHANGED'
    * match message2.data.invoice.id == invoiceId
    * match message2.data.oldStatus == 'SENT'
    * match message2.data.newStatus == 'PAID'
    
    # Close WebSocket
    * ws.close()

  @ignore @websocket @payment-added
  Scenario: WebSocket - Payment Added Notification
    * def invoiceNumber = 'WS-PAYMENT-ADD-' + java.util.UUID.randomUUID().toString().substring(0, 8).toUpperCase().toUpperCase()
    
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
          "description": "WebSocket Payment Test",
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
    
    # Connect to WebSocket
    * def ws = karate.webSocket(wsUrl)
    * ws.send('{"type": "subscribe", "enterpriseId": "' + businessId + '"}')
    
    # Add payment
    Given url baseUrl + '/invoices/' + invoiceId + '/payments'
    And header Authorization = 'Bearer ' + authToken
    And header Content-Type = 'application/json'
    And request
    """
    {
      "amount": 500.00,
      "paymentDate": "2024-01-20",
      "paymentMethod": "BANK_TRANSFER",
      "reference": "WS-TXN-001",
      "notes": "WebSocket payment test"
    }
    """
    When method POST
    Then status 200
    And def paymentId = response.data.payments[0].id
    
    # Wait for WebSocket message
    * def message = ws.receive()
    * print 'Received WebSocket message:', message
    * match message.type == 'INVOICE_PAYMENT_ADDED'
    * match message.data.invoice.id == invoiceId
    * match message.data.payment.id == paymentId
    * match message.data.payment.amount == 500.00
    
    # Close WebSocket
    * ws.close()

  @ignore @websocket @payment-updated
  Scenario: WebSocket - Payment Updated Notification
    * def invoiceNumber = 'WS-PAYMENT-UPDATE-' + java.util.UUID.randomUUID().toString().substring(0, 8).toUpperCase().toUpperCase()
    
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
          "description": "WebSocket Payment Update Test",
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
    
    # Add payment first
    Given url baseUrl + '/invoices/' + invoiceId + '/payments'
    And header Authorization = 'Bearer ' + authToken
    And header Content-Type = 'application/json'
    And request
    """
    {
      "amount": 500.00,
      "paymentDate": "2024-01-20",
      "paymentMethod": "BANK_TRANSFER",
      "reference": "WS-TXN-002"
    }
    """
    When method POST
    Then status 200
    And def paymentId = response.data.payments[0].id
    
    # Connect to WebSocket
    * def ws = karate.webSocket(wsUrl)
    * ws.send('{"type": "subscribe", "enterpriseId": "' + businessId + '"}')
    
    # Update payment
    Given url baseUrl + '/invoices/' + invoiceId + '/payments/' + paymentId
    And header Authorization = 'Bearer ' + authToken
    And header Content-Type = 'application/json'
    And request
    """
    {
      "amount": 600.00,
      "notes": "Updated via WebSocket test"
    }
    """
    When method PUT
    Then status 200
    
    # Wait for WebSocket message
    * def message = ws.receive()
    * print 'Received WebSocket message:', message
    * match message.type == 'INVOICE_PAYMENT_UPDATED'
    * match message.data.invoice.id == invoiceId
    * match message.data.payment.id == paymentId
    * match message.data.payment.amount == 600.00
    
    # Close WebSocket
    * ws.close()

  @ignore @websocket @payment-removed
  Scenario: WebSocket - Payment Removed Notification
    * def invoiceNumber = 'WS-PAYMENT-REMOVE-' + java.util.UUID.randomUUID().toString().substring(0, 8).toUpperCase().toUpperCase()
    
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
          "description": "WebSocket Payment Remove Test",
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
    
    # Add payment first
    Given url baseUrl + '/invoices/' + invoiceId + '/payments'
    And header Authorization = 'Bearer ' + authToken
    And header Content-Type = 'application/json'
    And request
    """
    {
      "amount": 500.00,
      "paymentDate": "2024-01-20",
      "paymentMethod": "BANK_TRANSFER",
      "reference": "WS-TXN-003"
    }
    """
    When method POST
    Then status 200
    And def paymentId = response.data.payments[0].id
    
    # Connect to WebSocket
    * def ws = karate.webSocket(wsUrl)
    * ws.send('{"type": "subscribe", "enterpriseId": "' + businessId + '"}')
    
    # Remove payment
    Given url baseUrl + '/invoices/' + invoiceId + '/payments/' + paymentId
    And header Authorization = 'Bearer ' + authToken
    When method DELETE
    Then status 200
    
    # Wait for WebSocket message
    * def message = ws.receive()
    * print 'Received WebSocket message:', message
    * match message.type == 'INVOICE_PAYMENT_REMOVED'
    * match message.data.invoice.id == invoiceId
    * match message.data.paymentId == paymentId
    
    # Close WebSocket
    * ws.close()

  @ignore @websocket @item-added
  Scenario: WebSocket - Invoice Item Added Notification
    * def invoiceNumber = 'WS-ITEM-ADD-' + java.util.UUID.randomUUID().toString().substring(0, 8).toUpperCase().toUpperCase()
    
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
    
    # Connect to WebSocket
    * def ws = karate.webSocket(wsUrl)
    * ws.send('{"type": "subscribe", "enterpriseId": "' + businessId + '"}')
    
    # Add item
    Given url baseUrl + '/invoices/' + invoiceId + '/items'
    And header Authorization = 'Bearer ' + authToken
    And header Content-Type = 'application/json'
    And request
    """
    {
      "description": "Additional Item via WebSocket",
      "quantity": 2,
      "unitPrice": 50.00,
      "vatRate": 20
    }
    """
    When method POST
    Then status 200
    And def itemId = response.data.items[1].id
    
    # Wait for WebSocket message
    * def message = ws.receive()
    * print 'Received WebSocket message:', message
    * match message.type == 'INVOICE_ITEM_ADDED'
    * match message.data.invoice.id == invoiceId
    * match message.data.item.id == itemId
    * match message.data.item.description == 'Additional Item via WebSocket'
    
    # Close WebSocket
    * ws.close()

  @ignore @websocket @item-updated
  Scenario: WebSocket - Invoice Item Updated Notification
    * def invoiceNumber = 'WS-ITEM-UPDATE-' + java.util.UUID.randomUUID().toString().substring(0, 8).toUpperCase().toUpperCase()
    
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
    
    # Connect to WebSocket
    * def ws = karate.webSocket(wsUrl)
    * ws.send('{"type": "subscribe", "enterpriseId": "' + businessId + '"}')
    
    # Update item
    Given url baseUrl + '/invoices/' + invoiceId + '/items/' + itemId
    And header Authorization = 'Bearer ' + authToken
    And header Content-Type = 'application/json'
    And request
    """
    {
      "description": "Updated Item via WebSocket",
      "quantity": 3,
      "unitPrice": 75.00,
      "vatRate": 20
    }
    """
    When method PUT
    Then status 200
    
    # Wait for WebSocket message
    * def message = ws.receive()
    * print 'Received WebSocket message:', message
    * match message.type == 'INVOICE_ITEM_UPDATED'
    * match message.data.invoice.id == invoiceId
    * match message.data.item.id == itemId
    * match message.data.item.description == 'Updated Item via WebSocket'
    * match message.data.item.quantity == 3
    * match message.data.item.unitPrice == 75.00
    
    # Close WebSocket
    * ws.close()

  @ignore @websocket @item-removed
  Scenario: WebSocket - Invoice Item Removed Notification
    * def invoiceNumber = 'WS-ITEM-REMOVE-' + java.util.UUID.randomUUID().toString().substring(0, 8).toUpperCase().toUpperCase()
    
    # Create invoice with two items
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
          "description": "Item 1",
          "quantity": 1,
          "unitPrice": 100.00,
          "vatRate": 20
        },
        {
          "description": "Item 2",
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
    And def itemId = response.data.items[1].id
    
    # Connect to WebSocket
    * def ws = karate.webSocket(wsUrl)
    * ws.send('{"type": "subscribe", "enterpriseId": "' + businessId + '"}')
    
    # Remove item
    Given url baseUrl + '/invoices/' + invoiceId + '/items/' + itemId
    And header Authorization = 'Bearer ' + authToken
    When method DELETE
    Then status 200
    
    # Wait for WebSocket message
    * def message = ws.receive()
    * print 'Received WebSocket message:', message
    * match message.type == 'INVOICE_ITEM_REMOVED'
    * match message.data.invoice.id == invoiceId
    * match message.data.itemId == itemId
    
    # Close WebSocket
    * ws.close()

  @ignore @websocket @multiple-notifications
  Scenario: WebSocket - Multiple Notifications in Sequence
    * def invoiceNumber = 'WS-MULTI-' + java.util.UUID.randomUUID().toString().substring(0, 8).toUpperCase().toUpperCase()
    
    # Connect to WebSocket
    * def ws = karate.webSocket(wsUrl)
    * ws.send('{"type": "subscribe", "enterpriseId": "' + businessId + '"}')
    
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
          "description": "Multi Test Service",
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
    
    # Wait for creation notification
    * def message1 = ws.receive()
    * match message1.type == 'INVOICE_CREATED'
    
    # Add item
    Given url baseUrl + '/invoices/' + invoiceId + '/items'
    And header Authorization = 'Bearer ' + authToken
    And header Content-Type = 'application/json'
    And request
    """
    {
      "description": "Additional Item",
      "quantity": 1,
      "unitPrice": 500.00,
      "vatRate": 20
    }
    """
    When method POST
    Then status 200
    
    # Wait for item added notification
    * def message2 = ws.receive()
    * match message2.type == 'INVOICE_ITEM_ADDED'
    
    # Add payment
    Given url baseUrl + '/invoices/' + invoiceId + '/payments'
    And header Authorization = 'Bearer ' + authToken
    And header Content-Type = 'application/json'
    And request
    """
    {
      "amount": 500.00,
      "paymentDate": "2024-01-20",
      "paymentMethod": "BANK_TRANSFER"
    }
    """
    When method POST
    Then status 200
    
    # Wait for payment added notification
    * def message3 = ws.receive()
    * match message3.type == 'INVOICE_PAYMENT_ADDED'
    
    # Mark as sent
    Given url baseUrl + '/invoices/' + invoiceId + '/mark-sent'
    And header Authorization = 'Bearer ' + authToken
    When method PUT
    Then status 200
    
    # Wait for status change notification
    * def message4 = ws.receive()
    * match message4.type == 'INVOICE_STATUS_CHANGED'
    
    # Close WebSocket
    * ws.close()

  @ignore @websocket @connection-test
  Scenario: WebSocket - Connection and Subscription Test
    # Test WebSocket connection
    * def ws = karate.webSocket(wsUrl)
    
    # Test subscription
    * ws.send('{"type": "subscribe", "enterpriseId": "' + businessId + '"}')
    
    # Test invalid subscription
    * ws.send('{"type": "subscribe", "enterpriseId": "invalid-id"}')
    
    # Test ping/pong
    * ws.send('{"type": "ping"}')
    * def pong = ws.receive()
    * match pong.type == 'pong'
    
    # Close WebSocket
    * ws.close()

  @ignore @websocket @error-handling
  Scenario: WebSocket - Error Handling
    # Test connection to invalid endpoint
    * def invalidWs = karate.webSocket('ws://localhost:' + (karate.properties['local.server.port'] || '8080') + '/ws/invalid')
    * def error = invalidWs.receive()
    * match error.type == 'error'
    
    # Test malformed message
    * def ws = karate.webSocket(wsUrl)
    * ws.send('invalid json')
    * def error2 = ws.receive()
    * match error2.type == 'error'
    
    # Close WebSocket
    * ws.close()
