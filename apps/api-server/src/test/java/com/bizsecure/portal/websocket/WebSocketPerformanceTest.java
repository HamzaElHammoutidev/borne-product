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
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicInteger;

import static org.junit.jupiter.api.Assertions.*;

/**
 * Performance tests for WebSocket functionality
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
class WebSocketPerformanceTest {

    @LocalServerPort
    private int port;

    @Autowired
    private WebSocketService webSocketService;

    private WebSocketStompClient stompClient;
    private ExecutorService executorService;

    @BeforeEach
    void setUp() {
        stompClient = new WebSocketStompClient(new StandardWebSocketClient());
        stompClient.setMessageConverter(new MappingJackson2MessageConverter());
        executorService = Executors.newFixedThreadPool(10);
    }

    @Test
    void testConcurrentWebSocketConnections() throws Exception {
        // Given
        int numberOfConnections = 10;
        String enterpriseId = "550e8400-e29b-41d4-a716-446655440010";
        List<CompletableFuture<StompSession>> connectionFutures = new ArrayList<>();

        // When - Create multiple concurrent connections
        for (int i = 0; i < numberOfConnections; i++) {
            CompletableFuture<StompSession> future = CompletableFuture.supplyAsync(() -> {
                try {
                    String url = "ws://localhost:" + port + "/ws/invoices";
                    return stompClient.connect(url, new StompSessionHandlerAdapter() {
                        @Override
                        public void afterConnected(StompSession session, StompHeaders connectedHeaders) {
                            session.subscribe("/topic/invoices/enterprise/" + enterpriseId, 
                                new StompFrameHandler() {
                                    @Override
                                    public Type getPayloadType(StompHeaders headers) {
                                        return WebSocketMessage.class;
                                    }

                                    @Override
                                    public void handleFrame(StompHeaders headers, Object payload) {
                                        // Just consume the message
                                    }
                                });
                        }
                    }).get(5, TimeUnit.SECONDS);
                } catch (Exception e) {
                    throw new RuntimeException(e);
                }
            }, executorService);
            connectionFutures.add(future);
        }

        // Then - All connections should succeed
        CompletableFuture<Void> allConnections = CompletableFuture.allOf(
            connectionFutures.toArray(new CompletableFuture[0])
        );
        
        allConnections.get(10, TimeUnit.SECONDS);
        
        for (CompletableFuture<StompSession> future : connectionFutures) {
            StompSession session = future.get();
            assertTrue(session.isConnected(), "All connections should be successful");
        }
    }

    @Test
    void testHighVolumeMessageThroughput() throws Exception {
        // Given
        int messageCount = 100;
        String enterpriseId = "550e8400-e29b-41d4-a716-446655440010";
        AtomicInteger receivedCount = new AtomicInteger(0);
        
        String url = "ws://localhost:" + port + "/ws/invoices";
        StompSession session = stompClient.connect(url, new StompSessionHandlerAdapter() {
            @Override
            public void afterConnected(StompSession session, StompHeaders connectedHeaders) {
                session.subscribe("/topic/invoices/enterprise/" + enterpriseId, 
                    new StompFrameHandler() {
                        @Override
                        public Type getPayloadType(StompHeaders headers) {
                            return WebSocketMessage.class;
                        }

                        @Override
                        public void handleFrame(StompHeaders headers, Object payload) {
                            receivedCount.incrementAndGet();
                        }
                    });
            }
        }).get(5, TimeUnit.SECONDS);

        // When - Send high volume of messages
        long startTime = System.currentTimeMillis();
        
        for (int i = 0; i < messageCount; i++) {
            webSocketService.notifyInvoiceCreated(enterpriseId, createTestInvoice(i));
        }
        
        long endTime = System.currentTimeMillis();
        long sendDuration = endTime - startTime;

        // Then - Wait for all messages to be received
        long receiveStartTime = System.currentTimeMillis();
        while (receivedCount.get() < messageCount && 
               (System.currentTimeMillis() - receiveStartTime) < 10000) {
            Thread.sleep(10);
        }
        long receiveEndTime = System.currentTimeMillis();
        long receiveDuration = receiveEndTime - receiveStartTime;

        // Verify all messages were received
        assertEquals(messageCount, receivedCount.get(), 
            "Should receive all " + messageCount + " messages");
        
        // Performance assertions
        assertTrue(sendDuration < 5000, 
            "Sending " + messageCount + " messages should take less than 5 seconds");
        assertTrue(receiveDuration < 5000, 
            "Receiving " + messageCount + " messages should take less than 5 seconds");
        
        System.out.println("Performance Results:");
        System.out.println("Messages sent: " + messageCount);
        System.out.println("Send duration: " + sendDuration + "ms");
        System.out.println("Receive duration: " + receiveDuration + "ms");
        System.out.println("Send rate: " + (messageCount * 1000.0 / sendDuration) + " messages/sec");
        System.out.println("Receive rate: " + (messageCount * 1000.0 / receiveDuration) + " messages/sec");
    }

    @Test
    void testConcurrentMessageSending() throws Exception {
        // Given
        int numberOfSenders = 5;
        int messagesPerSender = 20;
        String enterpriseId = "550e8400-e29b-41d4-a716-446655440010";
        AtomicInteger receivedCount = new AtomicInteger(0);
        
        String url = "ws://localhost:" + port + "/ws/invoices";
        StompSession session = stompClient.connect(url, new StompSessionHandlerAdapter() {
            @Override
            public void afterConnected(StompSession session, StompHeaders connectedHeaders) {
                session.subscribe("/topic/invoices/enterprise/" + enterpriseId, 
                    new StompFrameHandler() {
                        @Override
                        public Type getPayloadType(StompHeaders headers) {
                            return WebSocketMessage.class;
                        }

                        @Override
                        public void handleFrame(StompHeaders headers, Object payload) {
                            receivedCount.incrementAndGet();
                        }
                    });
            }
        }).get(5, TimeUnit.SECONDS);

        // When - Send messages concurrently from multiple threads
        List<CompletableFuture<Void>> senderFutures = new ArrayList<>();
        
        for (int sender = 0; sender < numberOfSenders; sender++) {
            final int senderId = sender;
            CompletableFuture<Void> future = CompletableFuture.runAsync(() -> {
                for (int i = 0; i < messagesPerSender; i++) {
                    webSocketService.notifyInvoiceCreated(enterpriseId, 
                        createTestInvoice(senderId * messagesPerSender + i));
                }
            }, executorService);
            senderFutures.add(future);
        }

        // Wait for all senders to complete
        CompletableFuture.allOf(senderFutures.toArray(new CompletableFuture[0]))
            .get(10, TimeUnit.SECONDS);

        // Then - Wait for all messages to be received
        long startTime = System.currentTimeMillis();
        int totalExpectedMessages = numberOfSenders * messagesPerSender;
        
        while (receivedCount.get() < totalExpectedMessages && 
               (System.currentTimeMillis() - startTime) < 10000) {
            Thread.sleep(10);
        }

        assertEquals(totalExpectedMessages, receivedCount.get(), 
            "Should receive all messages from concurrent senders");
    }

    @Test
    void testWebSocketConnectionStress() throws Exception {
        // Given
        int numberOfConnections = 50;
        String enterpriseId = "550e8400-e29b-41d4-a716-446655440010";
        List<CompletableFuture<Boolean>> connectionFutures = new ArrayList<>();

        // When - Create many connections rapidly
        for (int i = 0; i < numberOfConnections; i++) {
            CompletableFuture<Boolean> future = CompletableFuture.supplyAsync(() -> {
                try {
                    String url = "ws://localhost:" + port + "/ws/invoices";
                    StompSession session = stompClient.connect(url, new StompSessionHandlerAdapter() {
                        @Override
                        public void afterConnected(StompSession session, StompHeaders connectedHeaders) {
                            session.subscribe("/topic/invoices/enterprise/" + enterpriseId, 
                                new StompFrameHandler() {
                                    @Override
                                    public Type getPayloadType(StompHeaders headers) {
                                        return WebSocketMessage.class;
                                    }

                                    @Override
                                    public void handleFrame(StompHeaders headers, Object payload) {
                                        // Just consume the message
                                    }
                                });
                        }
                    }).get(3, TimeUnit.SECONDS);
                    
                    return session.isConnected();
                } catch (Exception e) {
                    return false;
                }
            }, executorService);
            connectionFutures.add(future);
        }

        // Then - Most connections should succeed (allowing for some failures under stress)
        CompletableFuture<Void> allConnections = CompletableFuture.allOf(
            connectionFutures.toArray(new CompletableFuture[0])
        );
        
        allConnections.get(15, TimeUnit.SECONDS);
        
        int successfulConnections = 0;
        for (CompletableFuture<Boolean> future : connectionFutures) {
            if (future.get()) {
                successfulConnections++;
            }
        }
        
        assertTrue(successfulConnections >= numberOfConnections * 0.8, 
            "At least 80% of connections should succeed under stress");
        
        System.out.println("Stress Test Results:");
        System.out.println("Total connections attempted: " + numberOfConnections);
        System.out.println("Successful connections: " + successfulConnections);
        System.out.println("Success rate: " + (successfulConnections * 100.0 / numberOfConnections) + "%");
    }

    @Test
    void testWebSocketMessageLatency() throws Exception {
        // Given
        String enterpriseId = "550e8400-e29b-41d4-a716-446655440010";
        List<Long> latencies = new ArrayList<>();
        
        String url = "ws://localhost:" + port + "/ws/invoices";
        StompSession session = stompClient.connect(url, new StompSessionHandlerAdapter() {
            @Override
            public void afterConnected(StompSession session, StompHeaders connectedHeaders) {
                session.subscribe("/topic/invoices/enterprise/" + enterpriseId, 
                    new StompFrameHandler() {
                        @Override
                        public Type getPayloadType(StompHeaders headers) {
                            return WebSocketMessage.class;
                        }

                        @Override
                        public void handleFrame(StompHeaders headers, Object payload) {
                            WebSocketMessage message = (WebSocketMessage) payload;
                            long latency = System.currentTimeMillis() - message.getTimestamp();
                            latencies.add(latency);
                        }
                    });
            }
        }).get(5, TimeUnit.SECONDS);

        // When - Send messages and measure latency
        int messageCount = 50;
        for (int i = 0; i < messageCount; i++) {
            webSocketService.notifyInvoiceCreated(enterpriseId, createTestInvoice(i));
            Thread.sleep(10); // Small delay between messages
        }

        // Then - Wait for all messages to be received
        long startTime = System.currentTimeMillis();
        while (latencies.size() < messageCount && 
               (System.currentTimeMillis() - startTime) < 10000) {
            Thread.sleep(10);
        }

        assertEquals(messageCount, latencies.size(), 
            "Should receive all messages for latency measurement");

        // Calculate latency statistics
        long totalLatency = latencies.stream().mapToLong(Long::longValue).sum();
        double averageLatency = totalLatency / (double) latencies.size();
        long maxLatency = latencies.stream().mapToLong(Long::longValue).max().orElse(0);
        long minLatency = latencies.stream().mapToLong(Long::longValue).min().orElse(0);

        System.out.println("Latency Test Results:");
        System.out.println("Messages sent: " + messageCount);
        System.out.println("Average latency: " + averageLatency + "ms");
        System.out.println("Min latency: " + minLatency + "ms");
        System.out.println("Max latency: " + maxLatency + "ms");

        // Performance assertions
        assertTrue(averageLatency < 100, 
            "Average latency should be less than 100ms");
        assertTrue(maxLatency < 500, 
            "Maximum latency should be less than 500ms");
    }

    // Helper methods
    private Object createTestInvoice(int index) {
        return new TestInvoice(
            "TEST-INV-" + String.format("%03d", index),
            "11111111-1111-1111-1111-111111111111",
            "DRAFT",
            100.00 + index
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
