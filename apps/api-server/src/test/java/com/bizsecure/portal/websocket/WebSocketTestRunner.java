package com.bizsecure.portal.websocket;

/**
 * Test suite for all WebSocket-related tests
 * 
 * This test runner executes all WebSocket tests including:
 * - Basic WebSocket functionality tests
 * - Security and authentication tests  
 * - Performance and stress tests
 * - Error handling and connection management tests
 * 
 * Note: These tests use Spring Test with STOMP client instead of Karate
 * because WebSocket functionality uses STOMP protocol which is incompatible with Karate.
 * 
 * To run all WebSocket tests, use:
 * mvn test -Dtest=WebSocketIntegrationTest,WebSocketSecurityTest,WebSocketPerformanceTest
 */
public class WebSocketTestRunner {
    // This class serves as documentation for WebSocket tests
    // Individual test classes can be run separately or together using Maven test patterns
}
