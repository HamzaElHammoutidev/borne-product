package com.bizsecure.portal.module.invoice.application.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;

public class CreateInvoiceFromQuoteRequest {
    
    @NotNull(message = "Quote ID is required")
    private String quoteId;
    
    private LocalDate dueDate;
    
    @Size(max = 500, message = "Payment terms cannot exceed 500 characters")
    private String paymentTerms;
    
    @Size(max = 1000, message = "Notes cannot exceed 1000 characters")
    private String notes;
    
    // Constructors
    public CreateInvoiceFromQuoteRequest() {}
    
    public CreateInvoiceFromQuoteRequest(String quoteId, LocalDate dueDate) {
        this.quoteId = quoteId;
        this.dueDate = dueDate;
    }
    
    // Getters and Setters
    public String getQuoteId() {
        return quoteId;
    }
    
    public void setQuoteId(String quoteId) {
        this.quoteId = quoteId;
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
}
