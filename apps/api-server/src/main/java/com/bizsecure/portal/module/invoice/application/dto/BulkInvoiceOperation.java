package com.bizsecure.portal.module.invoice.application.dto;

import java.util.List;
import java.util.Map;
import java.util.UUID;

/**
 * DTO for bulk invoice operations
 */
public class BulkInvoiceOperation {
    
    private String operation; // mark_as_sent, mark_as_paid, archive, delete, send_reminders, update_status, update_priority, add_tags, remove_tags
    private List<UUID> invoiceIds;
    private Map<String, Object> parameters;
    
    // Constructors
    public BulkInvoiceOperation() {}
    
    public BulkInvoiceOperation(String operation, List<UUID> invoiceIds) {
        this.operation = operation;
        this.invoiceIds = invoiceIds;
    }
    
    public BulkInvoiceOperation(String operation, List<UUID> invoiceIds, Map<String, Object> parameters) {
        this.operation = operation;
        this.invoiceIds = invoiceIds;
        this.parameters = parameters;
    }
    
    // Getters and setters
    public String getOperation() {
        return operation;
    }
    
    public void setOperation(String operation) {
        this.operation = operation;
    }
    
    public List<UUID> getInvoiceIds() {
        return invoiceIds;
    }
    
    public void setInvoiceIds(List<UUID> invoiceIds) {
        this.invoiceIds = invoiceIds;
    }
    
    public Map<String, Object> getParameters() {
        return parameters;
    }
    
    public void setParameters(Map<String, Object> parameters) {
        this.parameters = parameters;
    }
}


