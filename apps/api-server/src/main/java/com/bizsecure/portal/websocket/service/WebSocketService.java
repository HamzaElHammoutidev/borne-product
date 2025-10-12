package com.bizsecure.portal.websocket.service;

import com.bizsecure.portal.websocket.dto.WebSocketMessage;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;

/**
 * Service for sending WebSocket messages to clients
 */
@Service
public class WebSocketService {
    
    private static final Logger logger = LoggerFactory.getLogger(WebSocketService.class);
    
    @Autowired
    private SimpMessagingTemplate messagingTemplate;
    
    /**
     * Send a message to all clients subscribed to a specific enterprise
     */
    public void sendToEnterprise(String enterpriseId, WebSocketMessage message) {
        try {
            String destination = "/topic/clients/enterprise/" + enterpriseId;
            messagingTemplate.convertAndSend(destination, message);
            logger.debug("Sent WebSocket message to enterprise {}: {}", enterpriseId, message.getType());
        } catch (Exception e) {
            logger.error("Failed to send WebSocket message to enterprise {}: {}", enterpriseId, e.getMessage());
        }
    }
    
    /**
     * Send a message to all clients subscribed to invoice updates for a specific enterprise
     */
    public void sendToInvoiceEnterprise(String enterpriseId, WebSocketMessage message) {
        try {
            String destination = "/topic/invoices/enterprise/" + enterpriseId;
            messagingTemplate.convertAndSend(destination, message);
            logger.debug("Sent WebSocket message to invoice enterprise {}: {}", enterpriseId, message.getType());
        } catch (Exception e) {
            logger.error("Failed to send WebSocket message to invoice enterprise {}: {}", enterpriseId, e.getMessage());
        }
    }
    
    /**
     * Send a message to all clients
     */
    public void sendToAll(WebSocketMessage message) {
        try {
            messagingTemplate.convertAndSend("/topic/clients", message);
            logger.debug("Sent WebSocket message to all clients: {}", message.getType());
        } catch (Exception e) {
            logger.error("Failed to send WebSocket message to all clients: {}", e.getMessage());
        }
    }
    
    /**
     * Send client created notification
     */
    public void notifyClientCreated(String enterpriseId, Object client) {
        WebSocketMessage message = new WebSocketMessage(
            "CLIENT_CREATED", 
            client, 
            "New client has been created"
        );
        sendToInvoiceEnterprise(enterpriseId, message);
    }
    
    /**
     * Send client updated notification
     */
    public void notifyClientUpdated(String enterpriseId, Object client) {
        WebSocketMessage message = new WebSocketMessage(
            "CLIENT_UPDATED", 
            client, 
            "Client has been updated"
        );
        sendToInvoiceEnterprise(enterpriseId, message);
    }
    
    /**
     * Send client deleted notification
     */
    public void notifyClientDeleted(String enterpriseId, String clientId) {
        WebSocketMessage message = new WebSocketMessage(
            "CLIENT_DELETED", 
            clientId, 
            "Client has been deleted"
        );
        sendToInvoiceEnterprise(enterpriseId, message);
    }
    
    /**
     * Send bulk operation notification
     */
    public void notifyBulkOperation(String enterpriseId, String operation, int count) {
        WebSocketMessage message = new WebSocketMessage(
            "CLIENT_BULK_UPDATED", 
            new BulkOperationData(operation, count), 
            String.format("Bulk %s operation completed on %d clients", operation, count)
        );
        sendToInvoiceEnterprise(enterpriseId, message);
    }
    
    // ========== INVOICE NOTIFICATIONS ==========
    
    /**
     * Send invoice created notification
     */
    public void notifyInvoiceCreated(String enterpriseId, Object invoice) {
        WebSocketMessage message = new WebSocketMessage(
            "INVOICE_CREATED", 
            invoice, 
            "New invoice has been created"
        );
        sendToInvoiceEnterprise(enterpriseId, message);
    }
    
    /**
     * Send invoice updated notification
     */
    public void notifyInvoiceUpdated(String enterpriseId, Object invoice) {
        WebSocketMessage message = new WebSocketMessage(
            "INVOICE_UPDATED", 
            invoice, 
            "Invoice has been updated"
        );
        sendToInvoiceEnterprise(enterpriseId, message);
    }
    
    /**
     * Send invoice deleted notification
     */
    public void notifyInvoiceDeleted(String enterpriseId, String invoiceId) {
        WebSocketMessage message = new WebSocketMessage(
            "INVOICE_DELETED", 
            invoiceId, 
            "Invoice has been deleted"
        );
        sendToInvoiceEnterprise(enterpriseId, message);
    }
    
    /**
     * Send invoice status changed notification
     */
    public void notifyInvoiceStatusChanged(String enterpriseId, Object invoice, String oldStatus, String newStatus) {
        WebSocketMessage message = new WebSocketMessage(
            "INVOICE_STATUS_CHANGED", 
            new InvoiceStatusChangeData(invoice, oldStatus, newStatus), 
            String.format("Invoice status changed from %s to %s", oldStatus, newStatus)
        );
        sendToInvoiceEnterprise(enterpriseId, message);
    }
    
    /**
     * Send payment added notification
     */
    public void notifyPaymentAdded(String enterpriseId, Object invoice, Object payment) {
        WebSocketMessage message = new WebSocketMessage(
            "INVOICE_PAYMENT_ADDED", 
            new PaymentData(invoice, payment), 
            "Payment has been added to invoice"
        );
        sendToInvoiceEnterprise(enterpriseId, message);
    }
    
    /**
     * Send payment updated notification
     */
    public void notifyPaymentUpdated(String enterpriseId, Object invoice, Object payment) {
        WebSocketMessage message = new WebSocketMessage(
            "INVOICE_PAYMENT_UPDATED", 
            new PaymentData(invoice, payment), 
            "Payment has been updated"
        );
        sendToInvoiceEnterprise(enterpriseId, message);
    }
    
    /**
     * Send payment removed notification
     */
    public void notifyPaymentRemoved(String enterpriseId, Object invoice, String paymentId) {
        WebSocketMessage message = new WebSocketMessage(
            "INVOICE_PAYMENT_REMOVED", 
            new PaymentRemovalData(invoice, paymentId), 
            "Payment has been removed from invoice"
        );
        sendToInvoiceEnterprise(enterpriseId, message);
    }
    
    /**
     * Send invoice item added notification
     */
    public void notifyInvoiceItemAdded(String enterpriseId, Object invoice, Object item) {
        WebSocketMessage message = new WebSocketMessage(
            "INVOICE_ITEM_ADDED", 
            new InvoiceItemData(invoice, item), 
            "Item has been added to invoice"
        );
        sendToInvoiceEnterprise(enterpriseId, message);
    }
    
    /**
     * Send invoice item updated notification
     */
    public void notifyInvoiceItemUpdated(String enterpriseId, Object invoice, Object item) {
        WebSocketMessage message = new WebSocketMessage(
            "INVOICE_ITEM_UPDATED", 
            new InvoiceItemData(invoice, item), 
            "Invoice item has been updated"
        );
        sendToInvoiceEnterprise(enterpriseId, message);
    }
    
    /**
     * Send invoice item removed notification
     */
    public void notifyInvoiceItemRemoved(String enterpriseId, Object invoice, String itemId) {
        WebSocketMessage message = new WebSocketMessage(
            "INVOICE_ITEM_REMOVED", 
            new InvoiceItemRemovalData(invoice, itemId), 
            "Item has been removed from invoice"
        );
        sendToInvoiceEnterprise(enterpriseId, message);
    }
    
    // ========== QUOTE NOTIFICATIONS ==========
    
    /**
     * Send quote created notification
     */
    public void notifyQuoteCreated(String enterpriseId, Object quote) {
        WebSocketMessage message = new WebSocketMessage(
            "QUOTE_CREATED", 
            quote, 
            "New quote has been created"
        );
        sendToInvoiceEnterprise(enterpriseId, message);
    }
    
    /**
     * Send quote updated notification
     */
    public void notifyQuoteUpdated(String enterpriseId, Object quote) {
        WebSocketMessage message = new WebSocketMessage(
            "QUOTE_UPDATED", 
            quote, 
            "Quote has been updated"
        );
        sendToInvoiceEnterprise(enterpriseId, message);
    }
    
    /**
     * Send quote deleted notification
     */
    public void notifyQuoteDeleted(String enterpriseId, String quoteId) {
        WebSocketMessage message = new WebSocketMessage(
            "QUOTE_DELETED", 
            quoteId, 
            "Quote has been deleted"
        );
        sendToInvoiceEnterprise(enterpriseId, message);
    }
    
    /**
     * Send quote status changed notification
     */
    public void notifyQuoteStatusChanged(String enterpriseId, Object quote, String oldStatus, String newStatus) {
        WebSocketMessage message = new WebSocketMessage(
            "QUOTE_STATUS_CHANGED", 
            new QuoteStatusChangeData(quote, oldStatus, newStatus), 
            String.format("Quote status changed from %s to %s", oldStatus, newStatus)
        );
        sendToInvoiceEnterprise(enterpriseId, message);
    }
    
    /**
     * Send quote item added notification
     */
    public void notifyQuoteItemAdded(String enterpriseId, Object quote, Object item) {
        WebSocketMessage message = new WebSocketMessage(
            "QUOTE_ITEM_ADDED", 
            new QuoteItemData(quote, item), 
            "Item has been added to quote"
        );
        sendToInvoiceEnterprise(enterpriseId, message);
    }
    
    /**
     * Send quote item updated notification
     */
    public void notifyQuoteItemUpdated(String enterpriseId, Object quote, Object item) {
        WebSocketMessage message = new WebSocketMessage(
            "QUOTE_ITEM_UPDATED", 
            new QuoteItemData(quote, item), 
            "Quote item has been updated"
        );
        sendToInvoiceEnterprise(enterpriseId, message);
    }
    
    /**
     * Send quote item removed notification
     */
    public void notifyQuoteItemRemoved(String enterpriseId, Object quote, String itemId) {
        WebSocketMessage message = new WebSocketMessage(
            "QUOTE_ITEM_REMOVED", 
            new QuoteItemRemovalData(quote, itemId), 
            "Item has been removed from quote"
        );
        sendToInvoiceEnterprise(enterpriseId, message);
    }
    
    /**
     * Send quote to invoice conversion notification
     */
    public void notifyQuoteConvertedToInvoice(String enterpriseId, Object quote, Object invoice) {
        WebSocketMessage message = new WebSocketMessage(
            "QUOTE_CONVERTED_TO_INVOICE", 
            new QuoteConversionData(quote, invoice), 
            "Quote has been converted to invoice"
        );
        sendToInvoiceEnterprise(enterpriseId, message);
    }
    
    /**
     * Data class for bulk operations
     */
    public static class BulkOperationData {
        private String operation;
        private int count;
        
        public BulkOperationData(String operation, int count) {
            this.operation = operation;
            this.count = count;
        }
        
        public String getOperation() {
            return operation;
        }
        
        public void setOperation(String operation) {
            this.operation = operation;
        }
        
        public int getCount() {
            return count;
        }
        
        public void setCount(int count) {
            this.count = count;
        }
    }
    
    /**
     * Data class for invoice status changes
     */
    public static class InvoiceStatusChangeData {
        private Object invoice;
        private String oldStatus;
        private String newStatus;
        
        public InvoiceStatusChangeData(Object invoice, String oldStatus, String newStatus) {
            this.invoice = invoice;
            this.oldStatus = oldStatus;
            this.newStatus = newStatus;
        }
        
        public Object getInvoice() {
            return invoice;
        }
        
        public void setInvoice(Object invoice) {
            this.invoice = invoice;
        }
        
        public String getOldStatus() {
            return oldStatus;
        }
        
        public void setOldStatus(String oldStatus) {
            this.oldStatus = oldStatus;
        }
        
        public String getNewStatus() {
            return newStatus;
        }
        
        public void setNewStatus(String newStatus) {
            this.newStatus = newStatus;
        }
    }
    
    /**
     * Data class for payment operations
     */
    public static class PaymentData {
        private Object invoice;
        private Object payment;
        
        public PaymentData(Object invoice, Object payment) {
            this.invoice = invoice;
            this.payment = payment;
        }
        
        public Object getInvoice() {
            return invoice;
        }
        
        public void setInvoice(Object invoice) {
            this.invoice = invoice;
        }
        
        public Object getPayment() {
            return payment;
        }
        
        public void setPayment(Object payment) {
            this.payment = payment;
        }
    }
    
    /**
     * Data class for payment removal
     */
    public static class PaymentRemovalData {
        private Object invoice;
        private String paymentId;
        
        public PaymentRemovalData(Object invoice, String paymentId) {
            this.invoice = invoice;
            this.paymentId = paymentId;
        }
        
        public Object getInvoice() {
            return invoice;
        }
        
        public void setInvoice(Object invoice) {
            this.invoice = invoice;
        }
        
        public String getPaymentId() {
            return paymentId;
        }
        
        public void setPaymentId(String paymentId) {
            this.paymentId = paymentId;
        }
    }
    
    /**
     * Data class for invoice item operations
     */
    public static class InvoiceItemData {
        private Object invoice;
        private Object item;
        
        public InvoiceItemData(Object invoice, Object item) {
            this.invoice = invoice;
            this.item = item;
        }
        
        public Object getInvoice() {
            return invoice;
        }
        
        public void setInvoice(Object invoice) {
            this.invoice = invoice;
        }
        
        public Object getItem() {
            return item;
        }
        
        public void setItem(Object item) {
            this.item = item;
        }
    }
    
    /**
     * Data class for invoice item removal
     */
    public static class InvoiceItemRemovalData {
        private Object invoice;
        private String itemId;
        
        public InvoiceItemRemovalData(Object invoice, String itemId) {
            this.invoice = invoice;
            this.itemId = itemId;
        }
        
        public Object getInvoice() {
            return invoice;
        }
        
        public void setInvoice(Object invoice) {
            this.invoice = invoice;
        }
        
        public String getItemId() {
            return itemId;
        }
        
        public void setItemId(String itemId) {
            this.itemId = itemId;
        }
    }
    
    /**
     * Data class for quote status changes
     */
    public static class QuoteStatusChangeData {
        private Object quote;
        private String oldStatus;
        private String newStatus;
        
        public QuoteStatusChangeData(Object quote, String oldStatus, String newStatus) {
            this.quote = quote;
            this.oldStatus = oldStatus;
            this.newStatus = newStatus;
        }
        
        public Object getQuote() {
            return quote;
        }
        
        public void setQuote(Object quote) {
            this.quote = quote;
        }
        
        public String getOldStatus() {
            return oldStatus;
        }
        
        public void setOldStatus(String oldStatus) {
            this.oldStatus = oldStatus;
        }
        
        public String getNewStatus() {
            return newStatus;
        }
        
        public void setNewStatus(String newStatus) {
            this.newStatus = newStatus;
        }
    }
    
    /**
     * Data class for quote item operations
     */
    public static class QuoteItemData {
        private Object quote;
        private Object item;
        
        public QuoteItemData(Object quote, Object item) {
            this.quote = quote;
            this.item = item;
        }
        
        public Object getQuote() {
            return quote;
        }
        
        public void setQuote(Object quote) {
            this.quote = quote;
        }
        
        public Object getItem() {
            return item;
        }
        
        public void setItem(Object item) {
            this.item = item;
        }
    }
    
    /**
     * Data class for quote item removal
     */
    public static class QuoteItemRemovalData {
        private Object quote;
        private String itemId;
        
        public QuoteItemRemovalData(Object quote, String itemId) {
            this.quote = quote;
            this.itemId = itemId;
        }
        
        public Object getQuote() {
            return quote;
        }
        
        public void setQuote(Object quote) {
            this.quote = quote;
        }
        
        public String getItemId() {
            return itemId;
        }
        
        public void setItemId(String itemId) {
            this.itemId = itemId;
        }
    }
    
    /**
     * Data class for quote to invoice conversion
     */
    public static class QuoteConversionData {
        private Object quote;
        private Object invoice;
        
        public QuoteConversionData(Object quote, Object invoice) {
            this.quote = quote;
            this.invoice = invoice;
        }
        
        public Object getQuote() {
            return quote;
        }
        
        public void setQuote(Object quote) {
            this.quote = quote;
        }
        
        public Object getInvoice() {
            return invoice;
        }
        
        public void setInvoice(Object invoice) {
            this.invoice = invoice;
        }
    }
}
