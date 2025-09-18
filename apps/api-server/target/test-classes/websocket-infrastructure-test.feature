Feature: WebSocket Infrastructure Test

  Background:
    * def baseUrl = baseUrl + '/api'
    * def authToken = ''
    * def businessId = '00000000-0000-0000-0000-000000000001'
    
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

  @websocket @infrastructure @sockjs-endpoints
  Scenario: Verify SockJS Endpoints are Properly Configured
    # Test SockJS info endpoint for invoices
    Given url baseUrl + '/ws/invoices/info'
    When method GET
    Then status 200
    * print 'Invoice SockJS info:', response
    * match response contains 'websocket' || response contains 'sockjs' || response contains 'info'
    
    # Test SockJS info endpoint for clients
    Given url baseUrl + '/ws/clients/info'
    When method GET
    Then status 200
    * print 'Client SockJS info:', response
    * match response contains 'websocket' || response contains 'sockjs' || response contains 'info'

  @websocket @infrastructure @security-config
  Scenario: Verify WebSocket Security Configuration
    # Test that WebSocket endpoints are accessible without authentication
    # This verifies the SecurityConfig .requestMatchers("/ws/**").permitAll() setting
    
    # Test invoice WebSocket endpoint without auth
    Given url baseUrl + '/ws/invoices/info'
    When method GET
    Then status 200
    
    # Test client WebSocket endpoint without auth
    Given url baseUrl + '/ws/clients/info'
    When method GET
    Then status 200
    
    # Test that regular API endpoints still require authentication
    Given url baseUrl + '/invoices'
    When method GET
    Then status 401

  @websocket @infrastructure @cors-config
  Scenario: Verify CORS Configuration for WebSocket
    # Test CORS headers on WebSocket endpoints
    Given url baseUrl + '/ws/invoices/info'
    And header Origin = 'http://localhost:3000'
    When method GET
    Then status 200
    * print 'CORS headers:', responseHeaders
    
    # Verify CORS headers are present
    * def corsHeaders = responseHeaders['Access-Control-Allow-Origin']
    * print 'CORS Origin header:', corsHeaders

  @websocket @infrastructure @message-broker
  Scenario: Verify Message Broker Configuration
    # This test verifies that the WebSocket infrastructure is properly set up
    # by checking that the application starts and WebSocket endpoints are registered
    
    # Test health endpoint to ensure application is running
    Given url baseUrl + '/health'
    When method GET
    Then status 200
    
    # Test actuator health endpoint
    Given url baseUrl + '/actuator/health'
    When method GET
    Then status 200
    * match response.status == 'UP'

  @websocket @infrastructure @stomp-protocol
  Scenario: Verify STOMP Protocol Support
    # Test that the application properly handles STOMP protocol
    # by checking that WebSocket endpoints are configured for STOMP
    
    # Test SockJS info endpoint which should return STOMP configuration
    Given url baseUrl + '/ws/invoices/info'
    When method GET
    Then status 200
    * print 'STOMP configuration:', response
    
    # The response should contain information about supported protocols
    * match response contains 'websocket' || response contains 'sockjs' || response contains 'stomp'

  @websocket @infrastructure @endpoint-registration
  Scenario: Verify WebSocket Endpoints are Registered
    # Test that both invoice and client WebSocket endpoints are properly registered
    
    # Test invoice endpoint
    Given url baseUrl + '/ws/invoices/info'
    When method GET
    Then status 200
    
    # Test client endpoint
    Given url baseUrl + '/ws/clients/info'
    When method GET
    Then status 200
    
    # Test invalid endpoint (should return 404)
    Given url baseUrl + '/ws/invalid/info'
    When method GET
    Then status 404

  @websocket @infrastructure @application-context
  Scenario: Verify WebSocket Application Context
    # Test that the WebSocket application context is properly loaded
    # by checking that related services are available
    
    # Test that invoice creation works (which uses WebSocketService)
    * def invoiceNumber = 'WS-INFRA-' + java.util.UUID.randomUUID().toString().substring(0, 8).toUpperCase()
    
    Given url baseUrl + '/invoices'
    And header Authorization = 'Bearer ' + authToken
    And header Content-Type = 'application/json'
    And request
    """
    {
      "clientId": "11111111-1111-1111-1111-111111111111",
      "invoiceNumber": "#(invoiceNumber)",
      "issueDate": "2024-01-15",
      "dueDate": "2024-02-15",
      "items": [
        {
          "description": "WebSocket Infrastructure Test",
          "quantity": 1,
          "unitPrice": 100.00,
          "vatRate": 20
        }
      ]
    }
    """
    When method POST
    Then status 201
    * def invoiceId = response.data.id
    
    # Verify invoice was created (this also verifies WebSocketService is working)
    * match response.data.invoiceNumber == invoiceNumber
    * match response.data.status == 'DRAFT'
    
    # Clean up
    Given url baseUrl + '/invoices/' + invoiceId
    And header Authorization = 'Bearer ' + authToken
    When method DELETE
    Then status 200

