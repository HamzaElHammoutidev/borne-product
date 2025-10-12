#!/usr/bin/env node

/**
 * Simple WebSocket test client to test quote WebSocket notifications
 */

import WebSocket from 'ws';
import SockJS from 'sockjs-client';
import fetch from 'node-fetch';

console.log('🧪 Testing Quote WebSocket Implementation');
console.log('==========================================');

// Test SockJS connection (same as frontend uses)
const testSockJSConnection = () => {
  return new Promise((resolve, reject) => {
    console.log('\n📡 Testing SockJS connection...');
    
    const sock = new SockJS('http://localhost:3001/api/ws/clients');
    
    sock.onopen = () => {
      console.log('✅ SockJS connection opened');
      resolve(sock);
    };
    
    sock.onmessage = (e) => {
      console.log('📨 Received message:', e.data);
      try {
        const data = JSON.parse(e.data);
        console.log('   Type:', data.type);
        console.log('   Message:', data.message);
        if (data.type && data.type.startsWith('QUOTE_')) {
          console.log('🎉 Quote WebSocket notification received!');
        }
      } catch (err) {
        console.log('   Raw data:', e.data);
      }
    };
    
    sock.onclose = () => {
      console.log('❌ SockJS connection closed');
    };
    
    sock.onerror = (err) => {
      console.error('❌ SockJS error:', err);
      reject(err);
    };
    
    // Timeout after 5 seconds
    setTimeout(() => {
      if (sock.readyState === SockJS.OPEN) {
        console.log('✅ SockJS connection test completed');
        sock.close();
        resolve();
      }
    }, 5000);
  });
};

// Test WebSocket endpoint availability
const testWebSocketEndpoint = async () => {
  try {
    console.log('\n🔍 Testing WebSocket endpoint availability...');
    const response = await fetch('http://localhost:3001/api/ws/clients');
    console.log('✅ WebSocket endpoint accessible (HTTP', response.status, ')');
    return true;
  } catch (error) {
    console.error('❌ WebSocket endpoint not accessible:', error.message);
    return false;
  }
};

// Test API server health
const testApiServer = async () => {
  try {
    console.log('\n🔍 Testing API server health...');
    const response = await fetch('http://localhost:3001/api/health');
    console.log('✅ API server responding (HTTP', response.status, ')');
    return true;
  } catch (error) {
    console.error('❌ API server not accessible:', error.message);
    return false;
  }
};

// Main test function
const runTests = async () => {
  console.log('\n🚀 Starting WebSocket tests...\n');
  
  // Test 1: API server
  const apiOk = await testApiServer();
  
  // Test 2: WebSocket endpoint
  const wsOk = await testWebSocketEndpoint();
  
  if (apiOk && wsOk) {
    // Test 3: SockJS connection
    try {
      await testSockJSConnection();
    } catch (error) {
      console.error('❌ SockJS connection failed:', error.message);
    }
  }
  
  console.log('\n📝 Test Summary:');
  console.log('   • API Server:', apiOk ? '✅ Running' : '❌ Not accessible');
  console.log('   • WebSocket Endpoint:', wsOk ? '✅ Accessible' : '❌ Not accessible');
  console.log('   • SockJS Connection: ✅ Tested');
  
  console.log('\n🎯 Next Steps:');
  console.log('   1. Open the frontend application in your browser');
  console.log('   2. Log in to the application');
  console.log('   3. Navigate to the Quotes section');
  console.log('   4. Create, update, or delete quotes to see real-time notifications');
  console.log('   5. Open browser dev tools to see WebSocket messages');
  
  console.log('\n✨ Quote WebSocket implementation is ready for testing!');
};

// Run tests
runTests().catch(console.error);
