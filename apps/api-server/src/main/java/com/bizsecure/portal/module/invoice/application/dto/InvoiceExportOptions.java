package com.bizsecure.portal.module.invoice.application.dto;

import java.util.List;
import java.util.UUID;

/**
 * DTO for invoice export options
 */
public class InvoiceExportOptions {
    
    private String format; // csv, excel, pdf
    private DateRange dateRange;
    private List<String> statusFilter;
    private List<String> clientFilter;
    private String currency;
    private boolean includeItems;
    private boolean includePayments;
    private boolean includeClientDetails;
    private String filename;
    
    // Constructors
    public InvoiceExportOptions() {}
    
    public InvoiceExportOptions(String format) {
        this.format = format;
    }
    
    // Getters and setters
    public String getFormat() {
        return format;
    }
    
    public void setFormat(String format) {
        this.format = format;
    }
    
    public DateRange getDateRange() {
        return dateRange;
    }
    
    public void setDateRange(DateRange dateRange) {
        this.dateRange = dateRange;
    }
    
    public List<String> getStatusFilter() {
        return statusFilter;
    }
    
    public void setStatusFilter(List<String> statusFilter) {
        this.statusFilter = statusFilter;
    }
    
    public List<String> getClientFilter() {
        return clientFilter;
    }
    
    public void setClientFilter(List<String> clientFilter) {
        this.clientFilter = clientFilter;
    }
    
    public String getCurrency() {
        return currency;
    }
    
    public void setCurrency(String currency) {
        this.currency = currency;
    }
    
    public boolean isIncludeItems() {
        return includeItems;
    }
    
    public void setIncludeItems(boolean includeItems) {
        this.includeItems = includeItems;
    }
    
    public boolean isIncludePayments() {
        return includePayments;
    }
    
    public void setIncludePayments(boolean includePayments) {
        this.includePayments = includePayments;
    }
    
    public boolean isIncludeClientDetails() {
        return includeClientDetails;
    }
    
    public void setIncludeClientDetails(boolean includeClientDetails) {
        this.includeClientDetails = includeClientDetails;
    }
    
    public String getFilename() {
        return filename;
    }
    
    public void setFilename(String filename) {
        this.filename = filename;
    }
    
    /**
     * Inner class for date range
     */
    public static class DateRange {
        private String from;
        private String to;
        
        public DateRange() {}
        
        public DateRange(String from, String to) {
            this.from = from;
            this.to = to;
        }
        
        public String getFrom() {
            return from;
        }
        
        public void setFrom(String from) {
            this.from = from;
        }
        
        public String getTo() {
            return to;
        }
        
        public void setTo(String to) {
            this.to = to;
        }
    }
}


