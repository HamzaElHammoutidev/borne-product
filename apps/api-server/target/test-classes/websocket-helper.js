// WebSocket Helper Functions for Karate Tests
// This file provides utilities for working with STOMP WebSocket connections

function createStompConnectFrame() {
  return 'CONNECT\naccept-version:1.1,1.0\nheart-beat:10000,10000\n\n\x00';
}

function createStompSubscribeFrame(subscriptionId, destination) {
  return 'SUBSCRIBE\nid:' + subscriptionId + '\ndestination:' + destination + '\n\n\x00';
}

function createStompUnsubscribeFrame(subscriptionId) {
  return 'UNSUBSCRIBE\nid:' + subscriptionId + '\n\n\x00';
}

function createStompDisconnectFrame() {
  return 'DISCONNECT\n\n\x00';
}

function createStompSendFrame(destination, body) {
  return 'SEND\ndestination:' + destination + '\n\n' + body + '\x00';
}

function parseStompMessage(message) {
  if (!message || typeof message !== 'string') {
    return null;
  }
  
  const lines = message.split('\n');
  const command = lines[0];
  
  if (command === 'MESSAGE') {
    const headers = {};
    let bodyStart = 1;
    
    // Parse headers
    for (let i = 1; i < lines.length; i++) {
      const line = lines[i];
      if (line === '') {
        bodyStart = i + 1;
        break;
      }
      const colonIndex = line.indexOf(':');
      if (colonIndex > 0) {
        const key = line.substring(0, colonIndex);
        const value = line.substring(colonIndex + 1);
        headers[key] = value;
      }
    }
    
    // Parse body
    const body = lines.slice(bodyStart).join('\n').replace(/\x00$/, '');
    
    return {
      command: command,
      headers: headers,
      body: body,
      parsedBody: parseJsonSafely(body)
    };
  }
  
  return {
    command: command,
    raw: message
  };
}

function parseJsonSafely(jsonString) {
  try {
    return JSON.parse(jsonString);
  } catch (e) {
    return jsonString;
  }
}

function waitForStompMessage(ws, timeoutMs) {
  const startTime = Date.now();
  
  while (Date.now() - startTime < timeoutMs) {
    try {
      const message = ws.receive();
      if (message) {
        const parsed = parseStompMessage(message);
        if (parsed && parsed.command === 'MESSAGE') {
          return parsed;
        }
      }
    } catch (e) {
      // Continue waiting
    }
    
    // Small delay to prevent busy waiting
    java.lang.Thread.sleep(100);
  }
  
  return null;
}

function setupWebSocketConnection(ws, businessId) {
  // Send CONNECT frame
  ws.send(createStompConnectFrame());
  
  // Wait for CONNECTED frame
  const connected = ws.receive();
  console.log('WebSocket connected:', connected);
  
  // Subscribe to invoice notifications
  ws.send(createStompSubscribeFrame('sub-0', '/topic/invoices/enterprise/' + businessId));
  
  return true;
}

function teardownWebSocketConnection(ws) {
  // Unsubscribe
  ws.send(createStompUnsubscribeFrame('sub-0'));
  
  // Disconnect
  ws.send(createStompDisconnectFrame());
  
  // Close connection
  ws.close();
}

function assertStompMessage(message, expectedType, expectedData) {
  if (!message) {
    throw new Error('Expected STOMP message but received null');
  }
  
  if (message.command !== 'MESSAGE') {
    throw new Error('Expected MESSAGE command but received: ' + message.command);
  }
  
  if (expectedType && message.parsedBody && message.parsedBody.type !== expectedType) {
    throw new Error('Expected message type ' + expectedType + ' but received: ' + message.parsedBody.type);
  }
  
  if (expectedData) {
    for (const key in expectedData) {
      if (message.parsedBody && message.parsedBody.data && message.parsedBody.data[key] !== expectedData[key]) {
        throw new Error('Expected data.' + key + ' to be ' + expectedData[key] + ' but received: ' + message.parsedBody.data[key]);
      }
    }
  }
  
  return true;
}

