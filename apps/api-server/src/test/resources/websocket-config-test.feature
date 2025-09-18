Feature: WebSocket Configuration and Security Test

  Background:
    * def baseUrl = baseUrl + '/api'
    * def sockJsUrl = 'http://localhost:' + (karate.properties['local.server.port'] || '8080') + '/api/ws/invoices'
    * def authToken = ''
    * def businessId = '00000000-0000-0000-0000-000000000001'

  @websocket @config @security
  Scenario: WebSocket Security Configuration Test
    # Test that WebSocket endpoints are accessible without authentication
    # (as configured in SecurityConfig with .requestMatchers("/ws/**").permitAll())
    
    # Connect to WebSocket without any authentication headers
    * def ws = karate.webSocket(sockJsUrl)
    
    # Send STOMP CONNECT frame
    * ws.send('CONNECT\naccept-version:1.1,1.0\nheart-beat:10000,10000\n\n\x00')
    
    # Should receive CONNECTED frame (proving no auth required)
    * def connected = ws.receive()
    * print 'WebSocket connected without auth:', connected
    * match connected contains 'CONNECTED'
    
    # Test subscription
    * ws.send('SUBSCRIBE\nid:sub-0\ndestination:/topic/invoices/enterprise/' + businessId + '\n\n\x00')
    
    # Close connection
    * ws.send('DISCONNECT\n\n\x00')
    * ws.close()

  @websocket @config @sockjs
  Scenario: SockJS Fallback Configuration Test
    # Test that SockJS fallback is properly configured
    # The endpoint should support both WebSocket and SockJS protocols
    
    # Test SockJS endpoint (HTTP-based)
    * def sockJsInfoUrl = 'http://localhost:' + (karate.properties['local.server.port'] || '8080') + '/api/ws/invoices/info'
    Given url sockJsInfoUrl
    When method GET
    Then status 200
    * print 'SockJS info response:', response

  @websocket @config @stomp
  Scenario: STOMP Protocol Configuration Test
    # Test STOMP protocol support
    
    * def ws = karate.webSocket(sockJsUrl)
    
    # Test STOMP CONNECT with different versions
    * ws.send('CONNECT\naccept-version:1.1,1.0\nheart-beat:10000,10000\n\n\x00')
    * def connected = ws.receive()
    * match connected contains 'CONNECTED'
    * print 'STOMP connected:', connected
    
    # Test STOMP SUBSCRIBE
    * ws.send('SUBSCRIBE\nid:sub-0\ndestination:/topic/invoices/enterprise/' + businessId + '\n\n\x00')
    
    # Test STOMP SEND
    * ws.send('SEND\ndestination:/app/test\n\n{"type":"test"}\x00')
    
    # Test STOMP UNSUBSCRIBE
    * ws.send('UNSUBSCRIBE\nid:sub-0\n\n\x00')
    
    # Test STOMP DISCONNECT
    * ws.send('DISCONNECT\n\n\x00')
    * ws.close()

  @websocket @config @cors
  Scenario: WebSocket CORS Configuration Test
    # Test CORS configuration for WebSocket endpoints
    
    * def ws = karate.webSocket(sockJsUrl)
    * ws.send('CONNECT\naccept-version:1.1,1.0\nheart-beat:10000,10000\n\n\x00')
    * def connected = ws.receive()
    * match connected contains 'CONNECTED'
    * print 'CORS test - WebSocket connected:', connected
    
    * ws.send('DISCONNECT\n\n\x00')
    * ws.close()

  @websocket @config @endpoints
  Scenario: WebSocket Endpoint Configuration Test
    # Test that both client and invoice WebSocket endpoints are configured
    
    # Test invoice endpoint
    * def invoiceWs = karate.webSocket(sockJsUrl)
    * invoiceWs.send('CONNECT\naccept-version:1.1,1.0\nheart-beat:10000,10000\n\n\x00')
    * def invoiceConnected = invoiceWs.receive()
    * match invoiceConnected contains 'CONNECTED'
    * invoiceWs.send('DISCONNECT\n\n\x00')
    * invoiceWs.close()
    
    # Test client endpoint
    * def clientSockJsUrl = 'http://localhost:' + (karate.properties['local.server.port'] || '8080') + '/api/ws/clients'
    * def clientWs = karate.webSocket(clientSockJsUrl)
    * clientWs.send('CONNECT\naccept-version:1.1,1.0\nheart-beat:10000,10000\n\n\x00')
    * def clientConnected = clientWs.receive()
    * match clientConnected contains 'CONNECTED'
    * clientWs.send('DISCONNECT\n\n\x00')
    * clientWs.close()
