package com.bizsecure.portal.websocket;

import com.bizsecure.portal.TestSecurityConfig;
import com.bizsecure.portal.TestDataSetup;
import com.bizsecure.portal.websocket.dto.WebSocketMessage;
import com.bizsecure.portal.websocket.service.WebSocketService;
import com.fasterxml.jackson.databind.ObjectMapper;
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

import static org.junit.jupiter.api.Assertions.*;

/**
 * Integration tests for WebSocket functionality using Spring Test with STOMP client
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
class WebSocketIntegrationTest {

    @LocalServerPort
    private int port;

    @Autowired
    private WebSocketService webSocketService;

    @Autowired
    private ObjectMapper objectMapper;

    private WebSocketStompClient stompClient;
    private BlockingQueue<WebSocketMessage> messages;
    private StompSession stompSession;

    @BeforeEach
    void setUp() throws Exception {
        stompClient = new WebSocketStompClient(new StandardWebSocketClient());
        stompClient.setMessageConverter(new MappingJackson2MessageConverter());
        messages = new LinkedBlockingQueue<>();
        
        String url = "ws://localhost:" + port + "/ws/invoices";
        stompSession = stompClient.connect(url, new StompSessionHandlerAdapter() {
            @Override
            public void afterConnected(StompSession session, StompHeaders connectedHeaders) {
                // Subscribe to invoice notifications for test enterprise
                session.subscribe("/topic/invoices/enterprise/550e8400-e29b-41d4-a716-446655440010", 
                    new StompFrameHandler() {
                        @Override
                        public Type getPayloadType(StompHeaders headers) {
                            return WebSocketMessage.class;
                        }

                        @Override
                        public void handleFrame(StompHeaders headers, Object payload) {
                            messages.offer((WebSocketMessage) payload);
                        }
                    });
            }
        }).get(5, TimeUnit.SECONDS);
    }

    @Test
    void testInvoiceCreatedNotification() throws Exception {
        // Given
        String enterpriseId = "550e8400-e29b-41d4-a716-446655440010";
        Object testInvoice = createTestInvoice();

        // When
        webSocketService.notifyInvoiceCreated(enterpriseId, testInvoice);

        // Then
        WebSocketMessage receivedMessage = messages.poll(5, TimeUnit.SECONDS);
        assertNotNull(receivedMessage, "Should receive WebSocket message");
        assertEquals("INVOICE_CREATED", receivedMessage.getType());
        assertEquals("New invoice has been created", receivedMessage.getMessage());
        assertNotNull(receivedMessage.getData());
        assertNotNull(receivedMessage.getTimestamp());
    }

    @Test
    void testInvoiceUpdatedNotification() throws Exception {
        // Given
        String enterpriseId = "550e8400-e29b-41d4-a716-446655440010";
        Object testInvoice = createTestInvoice();

        // When
        webSocketService.notifyInvoiceUpdated(enterpriseId, testInvoice);

        // Then
        WebSocketMessage receivedMessage = messages.poll(5, TimeUnit.SECONDS);
        assertNotNull(receivedMessage, "Should receive WebSocket message");
        assertEquals("INVOICE_UPDATED", receivedMessage.getType());
        assertEquals("Invoice has been updated", receivedMessage.getMessage());
        assertNotNull(receivedMessage.getData());
    }

    @Test
    void testInvoiceDeletedNotification() throws Exception {
        // Given
        String enterpriseId = "550e8400-e29b-41d4-a716-446655440010";
        String invoiceId = "test-invoice-id-123";

        // When
        webSocketService.notifyInvoiceDeleted(enterpriseId, invoiceId);

        // Then
        WebSocketMessage receivedMessage = messages.poll(5, TimeUnit.SECONDS);
        assertNotNull(receivedMessage, "Should receive WebSocket message");
        assertEquals("INVOICE_DELETED", receivedMessage.getType());
        assertEquals("Invoice has been deleted", receivedMessage.getMessage());
        assertEquals(invoiceId, receivedMessage.getData());
    }

    @Test
    void testInvoiceStatusChangedNotification() throws Exception {
        // Given
        String enterpriseId = "550e8400-e29b-41d4-a716-446655440010";
        Object testInvoice = createTestInvoice();
        String oldStatus = "DRAFT";
        String newStatus = "SENT";

        // When
        webSocketService.notifyInvoiceStatusChanged(enterpriseId, testInvoice, oldStatus, newStatus);

        // Then
        WebSocketMessage receivedMessage = messages.poll(5, TimeUnit.SECONDS);
        assertNotNull(receivedMessage, "Should receive WebSocket message");
        assertEquals("INVOICE_STATUS_CHANGED", receivedMessage.getType());
        assertTrue(receivedMessage.getMessage().contains("status changed from DRAFT to SENT"));
        
        // Verify the data contains status change information
        assertNotNull(receivedMessage.getData());
        assertTrue(receivedMessage.getData() instanceof WebSocketService.InvoiceStatusChangeData);
    }

    @Test
    void testPaymentAddedNotification() throws Exception {
        // Given
        String enterpriseId = "550e8400-e29b-41d4-a716-446655440010";
        Object testInvoice = createTestInvoice();
        Object testPayment = createTestPayment();

        // When
        webSocketService.notifyPaymentAdded(enterpriseId, testInvoice, testPayment);

        // Then
        WebSocketMessage receivedMessage = messages.poll(5, TimeUnit.SECONDS);
        assertNotNull(receivedMessage, "Should receive WebSocket message");
        assertEquals("INVOICE_PAYMENT_ADDED", receivedMessage.getType());
        assertEquals("Payment has been added to invoice", receivedMessage.getMessage());
        assertNotNull(receivedMessage.getData());
    }

    @Test
    void testPaymentUpdatedNotification() throws Exception {
        // Given
        String enterpriseId = "550e8400-e29b-41d4-a716-446655440010";
        Object testInvoice = createTestInvoice();
        Object testPayment = createTestPayment();

        // When
        webSocketService.notifyPaymentUpdated(enterpriseId, testInvoice, testPayment);

        // Then
        WebSocketMessage receivedMessage = messages.poll(5, TimeUnit.SECONDS);
        assertNotNull(receivedMessage, "Should receive WebSocket message");
        assertEquals("INVOICE_PAYMENT_UPDATED", receivedMessage.getType());
        assertEquals("Payment has been updated", receivedMessage.getMessage());
        assertNotNull(receivedMessage.getData());
    }

    @Test
    void testPaymentRemovedNotification() throws Exception {
        // Given
        String enterpriseId = "550e8400-e29b-41d4-a716-446655440010";
        Object testInvoice = createTestInvoice();
        String paymentId = "test-payment-id-123";

        // When
        webSocketService.notifyPaymentRemoved(enterpriseId, testInvoice, paymentId);

        // Then
        WebSocketMessage receivedMessage = messages.poll(5, TimeUnit.SECONDS);
        assertNotNull(receivedMessage, "Should receive WebSocket message");
        assertEquals("INVOICE_PAYMENT_REMOVED", receivedMessage.getType());
        assertEquals("Payment has been removed from invoice", receivedMessage.getMessage());
        assertNotNull(receivedMessage.getData());
    }

    @Test
    void testInvoiceItemAddedNotification() throws Exception {
        // Given
        String enterpriseId = "550e8400-e29b-41d4-a716-446655440010";
        Object testInvoice = createTestInvoice();
        Object testItem = createTestItem();

        // When
        webSocketService.notifyInvoiceItemAdded(enterpriseId, testInvoice, testItem);

        // Then
        WebSocketMessage receivedMessage = messages.poll(5, TimeUnit.SECONDS);
        assertNotNull(receivedMessage, "Should receive WebSocket message");
        assertEquals("INVOICE_ITEM_ADDED", receivedMessage.getType());
        assertEquals("Item has been added to invoice", receivedMessage.getMessage());
        assertNotNull(receivedMessage.getData());
    }

    @Test
    void testInvoiceItemUpdatedNotification() throws Exception {
        // Given
        String enterpriseId = "550e8400-e29b-41d4-a716-446655440010";
        Object testInvoice = createTestInvoice();
        Object testItem = createTestItem();

        // When
        webSocketService.notifyInvoiceItemUpdated(enterpriseId, testInvoice, testItem);

        // Then
        WebSocketMessage receivedMessage = messages.poll(5, TimeUnit.SECONDS);
        assertNotNull(receivedMessage, "Should receive WebSocket message");
        assertEquals("INVOICE_ITEM_UPDATED", receivedMessage.getType());
        assertEquals("Invoice item has been updated", receivedMessage.getMessage());
        assertNotNull(receivedMessage.getData());
    }

    @Test
    void testInvoiceItemRemovedNotification() throws Exception {
        // Given
        String enterpriseId = "550e8400-e29b-41d4-a716-446655440010";
        Object testInvoice = createTestInvoice();
        String itemId = "test-item-id-123";

        // When
        webSocketService.notifyInvoiceItemRemoved(enterpriseId, testInvoice, itemId);

        // Then
        WebSocketMessage receivedMessage = messages.poll(5, TimeUnit.SECONDS);
        assertNotNull(receivedMessage, "Should receive WebSocket message");
        assertEquals("INVOICE_ITEM_REMOVED", receivedMessage.getType());
        assertEquals("Item has been removed from invoice", receivedMessage.getMessage());
        assertNotNull(receivedMessage.getData());
    }

    @Test
    void testMultipleNotifications() throws Exception {
        // Given
        String enterpriseId = "550e8400-e29b-41d4-a716-446655440010";
        Object testInvoice = createTestInvoice();

        // When - Send multiple notifications
        webSocketService.notifyInvoiceCreated(enterpriseId, testInvoice);
        webSocketService.notifyInvoiceUpdated(enterpriseId, testInvoice);
        webSocketService.notifyInvoiceStatusChanged(enterpriseId, testInvoice, "DRAFT", "SENT");

        // Then - Should receive all three messages
        WebSocketMessage message1 = messages.poll(5, TimeUnit.SECONDS);
        WebSocketMessage message2 = messages.poll(5, TimeUnit.SECONDS);
        WebSocketMessage message3 = messages.poll(5, TimeUnit.SECONDS);

        assertNotNull(message1);
        assertNotNull(message2);
        assertNotNull(message3);

        assertEquals("INVOICE_CREATED", message1.getType());
        assertEquals("INVOICE_UPDATED", message2.getType());
        assertEquals("INVOICE_STATUS_CHANGED", message3.getType());
    }

    @Test
    void testWebSocketConnectionAndDisconnection() throws Exception {
        // Given - Connection is established in setUp()
        assertTrue(stompSession.isConnected(), "WebSocket should be connected");

        // When - Disconnect
        stompSession.disconnect();

        // Then
        assertFalse(stompSession.isConnected(), "WebSocket should be disconnected");
    }

    @Test
    void testWebSocketMessageTimestamp() throws Exception {
        // Given
        String enterpriseId = "550e8400-e29b-41d4-a716-446655440010";
        Object testInvoice = createTestInvoice();
        long beforeSend = System.currentTimeMillis();

        // When
        webSocketService.notifyInvoiceCreated(enterpriseId, testInvoice);

        // Then
        WebSocketMessage receivedMessage = messages.poll(5, TimeUnit.SECONDS);
        assertNotNull(receivedMessage);
        assertNotNull(receivedMessage.getTimestamp());
        assertTrue(receivedMessage.getTimestamp() >= beforeSend);
        assertTrue(receivedMessage.getTimestamp() <= System.currentTimeMillis());
    }

    // Helper methods to create test data
    private Object createTestInvoice() {
        return new TestInvoice(
            "TEST-INV-001",
            "11111111-1111-1111-1111-111111111111",
            "DRAFT",
            100.00
        );
    }

    private Object createTestPayment() {
        return new TestPayment(
            "PAY-001",
            100.00,
            "BANK_TRANSFER",
            "2024-01-20"
        );
    }

    private Object createTestItem() {
        return new TestItem(
            "ITEM-001",
            "Test Service",
            1,
            100.00,
            20
        );
    }

    // Test data classes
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

    private static class TestPayment {
        private String paymentId;
        private Double amount;
        private String method;
        private String date;

        public TestPayment(String paymentId, Double amount, String method, String date) {
            this.paymentId = paymentId;
            this.amount = amount;
            this.method = method;
            this.date = date;
        }

        // Getters and setters
        public String getPaymentId() { return paymentId; }
        public void setPaymentId(String paymentId) { this.paymentId = paymentId; }
        public Double getAmount() { return amount; }
        public void setAmount(Double amount) { this.amount = amount; }
        public String getMethod() { return method; }
        public void setMethod(String method) { this.method = method; }
        public String getDate() { return date; }
        public void setDate(String date) { this.date = date; }
    }

    private static class TestItem {
        private String itemId;
        private String description;
        private Integer quantity;
        private Double unitPrice;
        private Integer vatRate;

        public TestItem(String itemId, String description, Integer quantity, Double unitPrice, Integer vatRate) {
            this.itemId = itemId;
            this.description = description;
            this.quantity = quantity;
            this.unitPrice = unitPrice;
            this.vatRate = vatRate;
        }

        // Getters and setters
        public String getItemId() { return itemId; }
        public void setItemId(String itemId) { this.itemId = itemId; }
        public String getDescription() { return description; }
        public void setDescription(String description) { this.description = description; }
        public Integer getQuantity() { return quantity; }
        public void setQuantity(Integer quantity) { this.quantity = quantity; }
        public Double getUnitPrice() { return unitPrice; }
        public void setUnitPrice(Double unitPrice) { this.unitPrice = unitPrice; }
        public Integer getVatRate() { return vatRate; }
        public void setVatRate(Integer vatRate) { this.vatRate = vatRate; }
    }
}
