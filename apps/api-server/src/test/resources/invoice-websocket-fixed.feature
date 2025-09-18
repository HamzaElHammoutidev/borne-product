Feature: Invoice WebSocket Testing Suite - Fixed Version

  Background:
    * def baseUrl = baseUrl + '/api'
    * def sockJsUrl = 'http://localhost:' + (karate.properties['local.server.port'] || '8080') + '/api/ws/invoices'
    * def authToken = ''
    * def businessId = '00000000-0000-0000-0000-000000000001'
    * def clientId = '11111111-1111-1111-1111-111111111111'
    * def invoiceId = ''
    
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

  @websocket @invoice-created
  Scenario: WebSocket - Invoice Created Notification
    * def invoiceNumber = 'WS-CREATE-' + java.util.UUID.randomUUID().toString().substring(0, 8).toUpperCase()
    
    # Connect to WebSocket using SockJS
    * def ws = karate.webSocket(sockJsUrl)
    
    # Send STOMP CONNECT frame
    * ws.send('CONNECT\naccept-version:1.1,1.0\nheart-beat:10000,10000\n\n\x00')
    
    # Wait for CONNECTED frame
    * def connected = ws.receive()
    * print 'WebSocket connected:', connected
    * match connected contains 'CONNECTED'
    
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

  @websocket @invoice-updated
  Scenario: WebSocket - Invoice Updated Notification
    * def invoiceNumber = 'WS-UPDATE-' + java.util.UUID.randomUUID().toString().substring(0, 8).toUpperCase()
    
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
    
    # Connect to WebSocket using SockJS
    * def ws = karate.webSocket(sockJsUrl)
    
    # Send STOMP CONNECT frame
    * ws.send('CONNECT\naccept-version:1.1,1.0\nheart-beat:10000,10000\n\n\x00')
    
    # Wait for CONNECTED frame
    * def connected = ws.receive()
    * print 'WebSocket connected:', connected
    * match connected contains 'CONNECTED'
    
    # Subscribe to invoice notifications
    * ws.send('SUBSCRIBE\nid:sub-0\ndestination:/topic/invoices/enterprise/' + businessId + '\n\n\x00')
    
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
    * match message contains 'MESSAGE'
    * match message contains 'INVOICE_UPDATED'
    * match message contains invoiceId
    * match message contains 'Updated via WebSocket test'
    
    # Unsubscribe and disconnect
    * ws.send('UNSUBSCRIBE\nid:sub-0\n\n\x00')
    * ws.send('DISCONNECT\n\n\x00')
    * ws.close()

  @websocket @invoice-deleted
  Scenario: WebSocket - Invoice Deleted Notification
    * def invoiceNumber = 'WS-DELETE-' + java.util.UUID.randomUUID().toString().substring(0, 8).toUpperCase()
    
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
    
    # Connect to WebSocket using SockJS
    * def ws = karate.webSocket(sockJsUrl)
    
    # Send STOMP CONNECT frame
    * ws.send('CONNECT\naccept-version:1.1,1.0\nheart-beat:10000,10000\n\n\x00')
    
    # Wait for CONNECTED frame
    * def connected = ws.receive()
    * print 'WebSocket connected:', connected
    * match connected contains 'CONNECTED'
    
    # Subscribe to invoice notifications
    * ws.send('SUBSCRIBE\nid:sub-0\ndestination:/topic/invoices/enterprise/' + businessId + '\n\n\x00')
    
    # Delete invoice
    Given url baseUrl + '/invoices/' + invoiceId
    And header Authorization = 'Bearer ' + authToken
    When method DELETE
    Then status 200
    
    # Wait for WebSocket message
    * def message = ws.receive()
    * print 'Received WebSocket message:', message
    * match message contains 'MESSAGE'
    * match message contains 'INVOICE_DELETED'
    * match message contains invoiceId
    
    # Unsubscribe and disconnect
    * ws.send('UNSUBSCRIBE\nid:sub-0\n\n\x00')
    * ws.send('DISCONNECT\n\n\x00')
    * ws.close()

  @websocket @connection-test
  Scenario: WebSocket - Connection and Subscription Test
    # Test WebSocket connection using SockJS
    * def ws = karate.webSocket(sockJsUrl)
    
    # Send STOMP CONNECT frame
    * ws.send('CONNECT\naccept-version:1.1,1.0\nheart-beat:10000,10000\n\n\x00')
    
    # Wait for CONNECTED frame
    * def connected = ws.receive()
    * print 'WebSocket connected:', connected
    * match connected contains 'CONNECTED'
    
    # Test subscription
    * ws.send('SUBSCRIBE\nid:sub-0\ndestination:/topic/invoices/enterprise/' + businessId + '\n\n\x00')
    
    # Test invalid subscription
    * ws.send('SUBSCRIBE\nid:sub-1\ndestination:/topic/invoices/enterprise/invalid-id\n\n\x00')
    
    # Test sending a message
    * ws.send('SEND\ndestination:/app/ping\n\n{"type":"ping"}\x00')
    
    # Close WebSocket
    * ws.send('DISCONNECT\n\n\x00')
    * ws.close()

  @websocket @error-handling
  Scenario: WebSocket - Error Handling
    # Test connection to invalid endpoint
    * def invalidWs = karate.webSocket('http://localhost:' + (karate.properties['local.server.port'] || '8080') + '/api/ws/invalid')
    * def error = invalidWs.receive()
    * print 'Connection error:', error
    * match error contains 'error' || error contains 'failed' || error contains '404'
    
    # Test malformed STOMP message
    * def ws = karate.webSocket(sockJsUrl)
    * ws.send('INVALID_STOMP_FRAME\n\n\x00')
    * def error2 = ws.receive()
    * print 'STOMP error:', error2
    * match error2 contains 'ERROR' || error2 contains 'error'
    
    # Close WebSocket
    * ws.send('DISCONNECT\n\n\x00')
    * ws.close()
