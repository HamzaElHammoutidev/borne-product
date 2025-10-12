package com.bizsecure.portal.module.invoice.application.dto;

import com.fasterxml.jackson.annotation.JsonFormat;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;

/**
 * Request DTO for converting a quote to an invoice
 * 
 * Allows optional overrides for payment terms and due date.
 * If not provided, defaults will be calculated from client settings and business rules.
 * 
 * @author BizSecure Engineering Team
 */
public class ConvertQuoteToInvoiceRequest {
    
    @JsonFormat(shape = JsonFormat.Shape.STRING, pattern = "yyyy-MM-dd")
    private LocalDate dueDate;
    
    @Size(max = 500, message = "Payment terms cannot exceed 500 characters")
    private String paymentTerms;
    
    @Min(value = 0, message = "Payment term days must be non-negative")
    private Integer paymentTermDays; // e.g., 30 for NET30, 60 for NET60
    
    @Size(max = 2000, message = "Notes cannot exceed 2000 characters")
    private String notes;
    
    @JsonFormat(shape = JsonFormat.Shape.STRING, pattern = "yyyy-MM-dd")
    private LocalDate issueDate; // Optional override, defaults to today
    
    // Constructors
    
    public ConvertQuoteToInvoiceRequest() {}
    
    public ConvertQuoteToInvoiceRequest(LocalDate dueDate, String paymentTerms, String notes) {
        this.dueDate = dueDate;
        this.paymentTerms = paymentTerms;
        this.notes = notes;
    }
    
    // Getters and Setters
    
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
    
    public Integer getPaymentTermDays() {
        return paymentTermDays;
    }
    
    public void setPaymentTermDays(Integer paymentTermDays) {
        this.paymentTermDays = paymentTermDays;
    }
    
    public String getNotes() {
        return notes;
    }
    
    public void setNotes(String notes) {
        this.notes = notes;
    }
    
    public LocalDate getIssueDate() {
        return issueDate;
    }
    
    public void setIssueDate(LocalDate issueDate) {
        this.issueDate = issueDate;
    }
    
    @Override
    public String toString() {
        return "ConvertQuoteToInvoiceRequest{" +
                "dueDate=" + dueDate +
                ", paymentTerms='" + paymentTerms + '\'' +
                ", paymentTermDays=" + paymentTermDays +
                ", issueDate=" + issueDate +
                '}';
    }
}

