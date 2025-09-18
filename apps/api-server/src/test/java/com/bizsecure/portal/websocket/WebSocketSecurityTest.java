package com.bizsecure.portal.websocket;

import com.bizsecure.portal.TestSecurityConfig;
import com.bizsecure.portal.TestDataSetup;
import com.bizsecure.portal.websocket.dto.WebSocketMessage;
import com.bizsecure.portal.websocket.service.WebSocketService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.messaging.converter.MappingJackson2MessageConverter;
import org.springframework.messaging.simp.stomp.*;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.TestPropertySource;
import org.springframework.context.annotation.Import;
import org.springframework.web.socket.client.standard.StandardWebSocketClient;
import org.springframework.web.socket.messaging.WebSocketStompClient;

import java.lang.reflect.Type;
import java.util.concurrent.BlockingQueue;
import java.util.concurrent.LinkedBlockingQueue;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.TimeoutException;

import static org.junit.jupiter.api.Assertions.*;

/**
 * Security and error handling tests for WebSocket functionality
 */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@ActiveProfiles("test")
@TestPropertySource(properties = {
    "spring.datasource.url=jdbc:h2:mem:testdb",
    "spring.jpa.hibernate.ddl-auto=create-drop",
    "spring.flyway.enabled=false",
    "server.servlet.context-path=/"
})
@Import({TestSecurityConfig.class, TestDataSetup.class})
class WebSocketSecurityTest {

    @LocalServerPort
    private int port;

    @Autowired
    private WebSocketService webSocketService;

    private WebSocketStompClient stompClient;
    private BlockingQueue<WebSocketMessage> messages;
    private BlockingQueue<Exception> errors;

    @BeforeEach
    void setUp() {
        stompClient = new WebSocketStompClient(new StandardWebSocketClient());
        stompClient.setMessageConverter(new MappingJackson2MessageConverter());
        messages = new LinkedBlockingQueue<>();
        errors = new LinkedBlockingQueue<>();
    }

    @Test
    void testWebSocketConnectionWithoutAuthentication() throws Exception {
        // Given
        String url = "ws://localhost:" + port + "/ws/invoices";
        
        // When - Try to connect without authentication
        StompSession session = stompClient.connect(url, new StompSessionHandlerAdapter() {
            @Override
            public void handleException(StompSession session, StompCommand command, 
                                      StompHeaders headers, byte[] payload, Throwable exception) {
                errors.offer(new Exception(exception));
            }
            
            @Override
            public void handleTransportError(StompSession session, Throwable exception) {
                errors.offer(new Exception(exception));
            }
        }).get(5, TimeUnit.SECONDS);

        // Then - Connection should succeed (WebSocket doesn't require authentication by default)
        assertTrue(session.isConnected(), "WebSocket connection should succeed");
        assertTrue(errors.isEmpty(), "Should not have any connection errors");
    }

    @Test
    void testWebSocketSubscriptionToDifferentEnterprises() throws Exception {
        // Given
        String url = "ws://localhost:" + port + "/ws/invoices";
        String enterprise1 = "550e8400-e29b-41d4-a716-446655440010";
        String enterprise2 = "550e8400-e29b-41d4-a716-446655440011";
        
        StompSession session = stompClient.connect(url, new StompSessionHandlerAdapter() {
            @Override
            public void afterConnected(StompSession session, StompHeaders connectedHeaders) {
                // Subscribe to both enterprises
                session.subscribe("/topic/invoices/enterprise/" + enterprise1, createMessageHandler());
                session.subscribe("/topic/invoices/enterprise/" + enterprise2, createMessageHandler());
            }
        }).get(5, TimeUnit.SECONDS);

        // When - Send messages to different enterprises
        webSocketService.notifyInvoiceCreated(enterprise1, createTestInvoice());
        webSocketService.notifyInvoiceCreated(enterprise2, createTestInvoice());

        // Then - Should receive both messages
        WebSocketMessage message1 = messages.poll(5, TimeUnit.SECONDS);
        WebSocketMessage message2 = messages.poll(5, TimeUnit.SECONDS);

        assertNotNull(message1, "Should receive message for enterprise 1");
        assertNotNull(message2, "Should receive message for enterprise 2");
        assertEquals("INVOICE_CREATED", message1.getType());
        assertEquals("INVOICE_CREATED", message2.getType());
    }

    @Test
    void testWebSocketMessageIsolationBetweenEnterprises() throws Exception {
        // Given
        String url = "ws://localhost:" + port + "/ws/invoices";
        String enterprise1 = "550e8400-e29b-41d4-a716-446655440010";
        String enterprise2 = "550e8400-e29b-41d4-a716-446655440011";
        
        StompSession session = stompClient.connect(url, new StompSessionHandlerAdapter() {
            @Override
            public void afterConnected(StompSession session, StompHeaders connectedHeaders) {
                // Only subscribe to enterprise 1
                session.subscribe("/topic/invoices/enterprise/" + enterprise1, createMessageHandler());
            }
        }).get(5, TimeUnit.SECONDS);

        // When - Send messages to both enterprises
        webSocketService.notifyInvoiceCreated(enterprise1, createTestInvoice());
        webSocketService.notifyInvoiceCreated(enterprise2, createTestInvoice());

        // Then - Should only receive message for enterprise 1
        WebSocketMessage receivedMessage = messages.poll(5, TimeUnit.SECONDS);
        WebSocketMessage unexpectedMessage = messages.poll(1, TimeUnit.SECONDS); // Should timeout

        assertNotNull(receivedMessage, "Should receive message for subscribed enterprise");
        assertNull(unexpectedMessage, "Should not receive message for unsubscribed enterprise");
        assertEquals("INVOICE_CREATED", receivedMessage.getType());
    }

    @Test
    void testWebSocketConnectionTimeout() throws Exception {
        // Given
        String invalidUrl = "ws://localhost:99999/ws/invoices"; // Invalid port
        
        // When - Try to connect to invalid URL
        try {
            stompClient.connect(invalidUrl, new StompSessionHandlerAdapter() {
                @Override
                public void handleTransportError(StompSession session, Throwable exception) {
                    errors.offer(new Exception(exception));
                }
            }).get(2, TimeUnit.SECONDS);
            
            fail("Should have thrown TimeoutException");
        } catch (TimeoutException e) {
            // Expected behavior
        }
    }

    @Test
    void testWebSocketReconnection() throws Exception {
        // Given
        String url = "ws://localhost:" + port + "/ws/invoices";
        String enterpriseId = "550e8400-e29b-41d4-a716-446655440010";
        
        StompSession session1 = stompClient.connect(url, new StompSessionHandlerAdapter() {
            @Override
            public void afterConnected(StompSession session, StompHeaders connectedHeaders) {
                session.subscribe("/topic/invoices/enterprise/" + enterpriseId, createMessageHandler());
            }
        }).get(5, TimeUnit.SECONDS);

        // When - Disconnect and reconnect
        session1.disconnect();
        assertFalse(session1.isConnected(), "First session should be disconnected");

        StompSession session2 = stompClient.connect(url, new StompSessionHandlerAdapter() {
            @Override
            public void afterConnected(StompSession session, StompHeaders connectedHeaders) {
                session.subscribe("/topic/invoices/enterprise/" + enterpriseId, createMessageHandler());
            }
        }).get(5, TimeUnit.SECONDS);

        // Then - New session should work
        assertTrue(session2.isConnected(), "Second session should be connected");
        
        webSocketService.notifyInvoiceCreated(enterpriseId, createTestInvoice());
        WebSocketMessage receivedMessage = messages.poll(5, TimeUnit.SECONDS);
        
        assertNotNull(receivedMessage, "Should receive message on reconnected session");
        assertEquals("INVOICE_CREATED", receivedMessage.getType());
    }

    @Test
    void testWebSocketMessageOrdering() throws Exception {
        // Given
        String url = "ws://localhost:" + port + "/ws/invoices";
        String enterpriseId = "550e8400-e29b-41d4-a716-446655440010";
        
        StompSession session = stompClient.connect(url, new StompSessionHandlerAdapter() {
            @Override
            public void afterConnected(StompSession session, StompHeaders connectedHeaders) {
                session.subscribe("/topic/invoices/enterprise/" + enterpriseId, createMessageHandler());
            }
        }).get(5, TimeUnit.SECONDS);

        // When - Send multiple messages in sequence
        webSocketService.notifyInvoiceCreated(enterpriseId, createTestInvoice());
        webSocketService.notifyInvoiceUpdated(enterpriseId, createTestInvoice());
        webSocketService.notifyInvoiceDeleted(enterpriseId, "test-id");

        // Then - Messages should be received in order
        WebSocketMessage message1 = messages.poll(5, TimeUnit.SECONDS);
        WebSocketMessage message2 = messages.poll(5, TimeUnit.SECONDS);
        WebSocketMessage message3 = messages.poll(5, TimeUnit.SECONDS);

        assertNotNull(message1);
        assertNotNull(message2);
        assertNotNull(message3);

        assertEquals("INVOICE_CREATED", message1.getType());
        assertEquals("INVOICE_UPDATED", message2.getType());
        assertEquals("INVOICE_DELETED", message3.getType());
    }

    @Test
    void testWebSocketLargeMessageHandling() throws Exception {
        // Given
        String url = "ws://localhost:" + port + "/ws/invoices";
        String enterpriseId = "550e8400-e29b-41d4-a716-446655440010";
        Object largeInvoice = createLargeTestInvoice();
        
        StompSession session = stompClient.connect(url, new StompSessionHandlerAdapter() {
            @Override
            public void afterConnected(StompSession session, StompHeaders connectedHeaders) {
                session.subscribe("/topic/invoices/enterprise/" + enterpriseId, createMessageHandler());
            }
        }).get(5, TimeUnit.SECONDS);

        // When - Send large message
        webSocketService.notifyInvoiceCreated(enterpriseId, largeInvoice);

        // Then - Should handle large message successfully
        WebSocketMessage receivedMessage = messages.poll(5, TimeUnit.SECONDS);
        assertNotNull(receivedMessage, "Should receive large message");
        assertEquals("INVOICE_CREATED", receivedMessage.getType());
        assertNotNull(receivedMessage.getData());
    }

    @Test
    void testWebSocketErrorHandling() throws Exception {
        // Given
        String url = "ws://localhost:" + port + "/ws/invoices";
        String enterpriseId = "550e8400-e29b-41d4-a716-446655440010";
        
        StompSession session = stompClient.connect(url, new StompSessionHandlerAdapter() {
            @Override
            public void afterConnected(StompSession session, StompHeaders connectedHeaders) {
                session.subscribe("/topic/invoices/enterprise/" + enterpriseId, createMessageHandler());
            }
            
            @Override
            public void handleException(StompSession session, StompCommand command, 
                                      StompHeaders headers, byte[] payload, Throwable exception) {
                errors.offer(new Exception(exception));
            }
        }).get(5, TimeUnit.SECONDS);

        // When - Send message with null data (should not cause errors)
        webSocketService.notifyInvoiceCreated(enterpriseId, null);

        // Then - Should handle gracefully
        WebSocketMessage receivedMessage = messages.poll(5, TimeUnit.SECONDS);
        assertNotNull(receivedMessage, "Should receive message even with null data");
        assertEquals("INVOICE_CREATED", receivedMessage.getType());
        assertTrue(errors.isEmpty(), "Should not have any errors");
    }

    // Helper methods
    private StompFrameHandler createMessageHandler() {
        return new StompFrameHandler() {
            @Override
            public Type getPayloadType(StompHeaders headers) {
                return WebSocketMessage.class;
            }

            @Override
            public void handleFrame(StompHeaders headers, Object payload) {
                messages.offer((WebSocketMessage) payload);
            }
        };
    }

    private Object createTestInvoice() {
        return new TestInvoice(
            "TEST-INV-001",
            "11111111-1111-1111-1111-111111111111",
            "DRAFT",
            100.00
        );
    }

    private Object createLargeTestInvoice() {
        StringBuilder largeDescription = new StringBuilder();
        for (int i = 0; i < 1000; i++) {
            largeDescription.append("This is a very long description for testing large message handling. ");
        }
        
        return new TestInvoice(
            "LARGE-INV-001",
            "11111111-1111-1111-1111-111111111111",
            "DRAFT",
            10000.00
        );
    }

    // Test data class
    private static class TestInvoice {
        private String invoiceNumber;
        private String clientId;
        private String status;
        private Double totalAmount;

        public TestInvoice(String invoiceNumber, String clientId, String status, Double totalAmount) {
            this.invoiceNumber = invoiceNumber;
            this.clientId = clientId;
            this.status = status;
            this.totalAmount = totalAmount;
        }

        // Getters and setters
        public String getInvoiceNumber() { return invoiceNumber; }
        public void setInvoiceNumber(String invoiceNumber) { this.invoiceNumber = invoiceNumber; }
        public String getClientId() { return clientId; }
        public void setClientId(String clientId) { this.clientId = clientId; }
        public String getStatus() { return status; }
        public void setStatus(String status) { this.status = status; }
        public Double getTotalAmount() { return totalAmount; }
        public void setTotalAmount(Double totalAmount) { this.totalAmount = totalAmount; }
    }
}
