package com.bizsecure.portal.module.invoice.application.dto;

import jakarta.validation.constraints.*;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

public class UpdateInvoiceRequest {
    
    private UUID clientId;
    
    private UUID quoteId;
    
    @Size(max = 50, message = "Invoice number cannot exceed 50 characters")
    private String invoiceNumber;
    
    @PastOrPresent(message = "Issue date cannot be in the future")
    private LocalDate issueDate;
    
    private LocalDate dueDate;
    
    @Size(max = 500, message = "Payment terms cannot exceed 500 characters")
    private String paymentTerms;
    
    @Size(max = 1000, message = "Notes cannot exceed 1000 characters")
    private String notes;
    
    private List<UpdateInvoiceItemRequest> items;
    
    // Constructors
    public UpdateInvoiceRequest() {}
    
    // Getters and Setters
    public UUID getClientId() {
        return clientId;
    }
    
    public void setClientId(UUID clientId) {
        this.clientId = clientId;
    }
    
    public UUID getQuoteId() {
        return quoteId;
    }
    
    public void setQuoteId(UUID quoteId) {
        this.quoteId = quoteId;
    }
    
    public String getInvoiceNumber() {
        return invoiceNumber;
    }
    
    public void setInvoiceNumber(String invoiceNumber) {
        this.invoiceNumber = invoiceNumber;
    }
    
    public LocalDate getIssueDate() {
        return issueDate;
    }
    
    public void setIssueDate(LocalDate issueDate) {
        this.issueDate = issueDate;
    }
    
    public LocalDate getDueDate() {
        return dueDate;
    }
    
    public void setDueDate(LocalDate dueDate) {
        this.dueDate = dueDate;
    }
    
    public String getPaymentTerms() {
        return paymentTerms;
    }
    
    public void setPaymentTerms(String paymentTerms) {
        this.paymentTerms = paymentTerms;
    }
    
    public String getNotes() {
        return notes;
    }
    
    public void setNotes(String notes) {
        this.notes = notes;
    }
    
    public List<UpdateInvoiceItemRequest> getItems() {
        return items;
    }
    
    public void setItems(List<UpdateInvoiceItemRequest> items) {
        this.items = items;
    }
}
