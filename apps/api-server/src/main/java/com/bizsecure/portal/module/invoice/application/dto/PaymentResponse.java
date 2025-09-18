package com.bizsecure.portal.module.invoice.application.dto;

import com.bizsecure.portal.module.invoice.domain.entity.Payment;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;

public class PaymentResponse {
    
    private UUID id;
    private BigDecimal amount;
    private LocalDate paymentDate;
    private Payment.PaymentMethod paymentMethod;
    private String reference;
    private String notes;
    
    // Additional computed fields
    private boolean isRecent;
    private boolean isOverdue;
    
    // Constructors
    public PaymentResponse() {}
    
    public PaymentResponse(UUID id, BigDecimal amount, LocalDate paymentDate, 
                          Payment.PaymentMethod paymentMethod) {
        this.id = id;
        this.amount = amount;
        this.paymentDate = paymentDate;
        this.paymentMethod = paymentMethod;
    }
    
    public PaymentResponse(UUID id, BigDecimal amount, LocalDate paymentDate,
                          Payment.PaymentMethod paymentMethod, String reference, String notes) {
        this.id = id;
        this.amount = amount;
        this.paymentDate = paymentDate;
        this.paymentMethod = paymentMethod;
        this.reference = reference;
        this.notes = notes;
    }
    
    // Getters and Setters
    public UUID getId() {
        return id;
    }
    
    public void setId(UUID id) {
        this.id = id;
    }
    
    public BigDecimal getAmount() {
        return amount;
    }
    
    public void setAmount(BigDecimal amount) {
        this.amount = amount;
    }
    
    public LocalDate getPaymentDate() {
        return paymentDate;
    }
    
    public void setPaymentDate(LocalDate paymentDate) {
        this.paymentDate = paymentDate;
    }
    
    public Payment.PaymentMethod getPaymentMethod() {
        return paymentMethod;
    }
    
    public void setPaymentMethod(Payment.PaymentMethod paymentMethod) {
        this.paymentMethod = paymentMethod;
    }
    
    public String getReference() {
        return reference;
    }
    
    public void setReference(String reference) {
        this.reference = reference;
    }
    
    public String getNotes() {
        return notes;
    }
    
    public void setNotes(String notes) {
        this.notes = notes;
    }
    
    public boolean isRecent() {
        return isRecent;
    }
    
    public void setRecent(boolean recent) {
        isRecent = recent;
    }
    
    public boolean isOverdue() {
        return isOverdue;
    }
    
    public void setOverdue(boolean overdue) {
        isOverdue = overdue;
    }
}
