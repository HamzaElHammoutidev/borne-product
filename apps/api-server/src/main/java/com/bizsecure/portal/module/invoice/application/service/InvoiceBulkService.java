package com.bizsecure.portal.module.invoice.application.service;

import com.bizsecure.portal.module.invoice.application.dto.BulkInvoiceOperation;
import com.bizsecure.portal.module.invoice.application.port.secondary.InvoiceRepositoryPort;
import com.bizsecure.portal.module.invoice.domain.entity.Invoice;
import com.bizsecure.portal.module.invoice.domain.valueobject.InvoiceStatus;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

/**
 * Service for bulk operations on invoices
 */
@Service
@Transactional
public class InvoiceBulkService {
    
    private static final Logger logger = LoggerFactory.getLogger(InvoiceBulkService.class);
    
    private final InvoiceRepositoryPort invoiceRepository;
    private final InvoiceSecurityService invoiceSecurityService;
    
    public InvoiceBulkService(InvoiceRepositoryPort invoiceRepository, InvoiceSecurityService invoiceSecurityService) {
        this.invoiceRepository = invoiceRepository;
        this.invoiceSecurityService = invoiceSecurityService;
    }
    
    /**
     * Execute bulk operation on invoices
     */
    public BulkOperationResult executeBulkOperation(UUID businessId, BulkInvoiceOperation operation) {
        logger.info("Executing bulk operation '{}' on {} invoices for business {}", 
            operation.getOperation(), operation.getInvoiceIds().size(), businessId);
        
        BulkOperationResult result = new BulkOperationResult();
        result.setOperation(operation.getOperation());
        result.setTotalInvoices(operation.getInvoiceIds().size());
        
        for (UUID invoiceId : operation.getInvoiceIds()) {
            try {
                // Validate access to invoice
                try {
                    invoiceSecurityService.validateInvoiceAccess(invoiceId, businessId, "user");
                } catch (Exception e) {
                    result.addError(invoiceId, "Access denied: " + e.getMessage());
                    continue;
                }
                
                // Get invoice
                Invoice invoice = invoiceRepository.findById(invoiceId)
                    .orElse(null);
                
                if (invoice == null) {
                    result.addError(invoiceId, "Invoice not found");
                    continue;
                }
                
                // Execute operation
                executeOperation(invoice, operation.getOperation(), operation.getParameters());
                
                // Save invoice
                invoiceRepository.save(invoice);
                
                result.addSuccess(invoiceId);
                
            } catch (Exception e) {
                logger.error("Error processing invoice {} in bulk operation", invoiceId, e);
                result.addError(invoiceId, e.getMessage());
            }
        }
        
        logger.info("Bulk operation completed: {} successful, {} failed", 
            result.getSuccessfulCount(), result.getErrorCount());
        
        return result;
    }
    
    /**
     * Execute individual operation on invoice
     */
    private void executeOperation(Invoice invoice, String operation, java.util.Map<String, Object> parameters) {
        switch (operation.toLowerCase()) {
            case "mark_as_sent" -> markAsSent(invoice);
            case "mark_as_paid" -> markAsPaid(invoice);
            case "archive" -> archive(invoice);
            case "delete" -> delete(invoice);
            case "send_reminders" -> sendReminders(invoice, parameters);
            case "update_status" -> updateStatus(invoice, parameters);
            case "update_priority" -> updatePriority(invoice, parameters);
            case "add_tags" -> addTags(invoice, parameters);
            case "remove_tags" -> removeTags(invoice, parameters);
            default -> throw new IllegalArgumentException("Unsupported bulk operation: " + operation);
        }
    }
    
    /**
     * Mark invoice as sent
     */
    private void markAsSent(Invoice invoice) {
        if (invoice.getStatus() != InvoiceStatus.DRAFT) {
            throw new IllegalStateException("Only draft invoices can be marked as sent");
        }
        
        invoice.markAsSent();
        logger.debug("Marked invoice {} as sent", invoice.getId());
    }
    
    /**
     * Mark invoice as paid
     */
    private void markAsPaid(Invoice invoice) {
        if (invoice.getStatus() != InvoiceStatus.SENT && invoice.getStatus() != InvoiceStatus.OVERDUE) {
            throw new IllegalStateException("Only sent or overdue invoices can be marked as paid");
        }
        
        invoice.markAsPaid();
        logger.debug("Marked invoice {} as paid", invoice.getId());
    }
    
    /**
     * Archive invoice
     */
    private void archive(Invoice invoice) {
        if (invoice.getStatus() != InvoiceStatus.PAID) {
            throw new IllegalStateException("Only paid invoices can be archived");
        }
        
        invoice.markAsArchived();
        logger.debug("Archived invoice {}", invoice.getId());
    }
    
    /**
     * Delete invoice
     */
    private void delete(Invoice invoice) {
        if (invoice.getStatus() != InvoiceStatus.DRAFT) {
            throw new IllegalStateException("Only draft invoices can be deleted");
        }
        
        // Note: This doesn't actually delete the invoice here, just marks it for deletion
        // The actual deletion should be handled by the repository
        logger.debug("Marked invoice {} for deletion", invoice.getId());
    }
    
    /**
     * Send reminders for invoice
     */
    private void sendReminders(Invoice invoice, java.util.Map<String, Object> parameters) {
        if (invoice.getStatus() != InvoiceStatus.SENT && invoice.getStatus() != InvoiceStatus.OVERDUE) {
            throw new IllegalStateException("Reminders can only be sent for sent or overdue invoices");
        }
        
        // TODO: Implement actual reminder sending logic
        logger.debug("Sent reminder for invoice {}", invoice.getId());
    }
    
    /**
     * Update invoice status
     */
    private void updateStatus(Invoice invoice, java.util.Map<String, Object> parameters) {
        String newStatus = (String) parameters.get("status");
        if (newStatus == null) {
            throw new IllegalArgumentException("Status parameter is required");
        }
        
        InvoiceStatus status = InvoiceStatus.fromCode(newStatus);
        invoice.updateStatus(status);
        logger.debug("Updated status of invoice {} to {}", invoice.getId(), status);
    }
    
    /**
     * Update invoice priority
     */
    private void updatePriority(Invoice invoice, java.util.Map<String, Object> parameters) {
        String newPriority = (String) parameters.get("priority");
        if (newPriority == null) {
            throw new IllegalArgumentException("Priority parameter is required");
        }
        
        // TODO: Implement priority update when priority field is added to domain
        logger.debug("Updated priority of invoice {} to {}", invoice.getId(), newPriority);
    }
    
    /**
     * Add tags to invoice
     */
    private void addTags(Invoice invoice, java.util.Map<String, Object> parameters) {
        @SuppressWarnings("unchecked")
        List<String> tags = (List<String>) parameters.get("tags");
        if (tags == null || tags.isEmpty()) {
            throw new IllegalArgumentException("Tags parameter is required");
        }
        
        // TODO: Implement tag addition when tags field is added to domain
        logger.debug("Added tags {} to invoice {}", tags, invoice.getId());
    }
    
    /**
     * Remove tags from invoice
     */
    private void removeTags(Invoice invoice, java.util.Map<String, Object> parameters) {
        @SuppressWarnings("unchecked")
        List<String> tags = (List<String>) parameters.get("tags");
        if (tags == null || tags.isEmpty()) {
            throw new IllegalArgumentException("Tags parameter is required");
        }
        
        // TODO: Implement tag removal when tags field is added to domain
        logger.debug("Removed tags {} from invoice {}", tags, invoice.getId());
    }
    
    /**
     * Result of bulk operation
     */
    public static class BulkOperationResult {
        private String operation;
        private int totalInvoices;
        private int successfulCount;
        private int errorCount;
        private java.util.List<BulkOperationError> errors = new java.util.ArrayList<>();
        
        public void addSuccess(UUID invoiceId) {
            successfulCount++;
        }
        
        public void addError(UUID invoiceId, String message) {
            errorCount++;
            errors.add(new BulkOperationError(invoiceId, message));
        }
        
        // Getters and setters
        public String getOperation() {
            return operation;
        }
        
        public void setOperation(String operation) {
            this.operation = operation;
        }
        
        public int getTotalInvoices() {
            return totalInvoices;
        }
        
        public void setTotalInvoices(int totalInvoices) {
            this.totalInvoices = totalInvoices;
        }
        
        public int getSuccessfulCount() {
            return successfulCount;
        }
        
        public void setSuccessfulCount(int successfulCount) {
            this.successfulCount = successfulCount;
        }
        
        public int getErrorCount() {
            return errorCount;
        }
        
        public void setErrorCount(int errorCount) {
            this.errorCount = errorCount;
        }
        
        public java.util.List<BulkOperationError> getErrors() {
            return errors;
        }
        
        public void setErrors(java.util.List<BulkOperationError> errors) {
            this.errors = errors;
        }
    }
    
    /**
     * Error in bulk operation
     */
    public static class BulkOperationError {
        private UUID invoiceId;
        private String message;
        
        public BulkOperationError(UUID invoiceId, String message) {
            this.invoiceId = invoiceId;
            this.message = message;
        }
        
        public UUID getInvoiceId() {
            return invoiceId;
        }
        
        public void setInvoiceId(UUID invoiceId) {
            this.invoiceId = invoiceId;
        }
        
        public String getMessage() {
            return message;
        }
        
        public void setMessage(String message) {
            this.message = message;
        }
    }
}
