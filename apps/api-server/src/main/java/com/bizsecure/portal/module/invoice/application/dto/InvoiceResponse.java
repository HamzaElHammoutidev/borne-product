package com.bizsecure.portal.module.invoice.application.dto;

import com.bizsecure.portal.module.invoice.domain.valueobject.InvoiceStatus;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

public class InvoiceResponse {
    
    private UUID id;
    private UUID businessId;
    private UUID clientId;
    private UUID quoteId;
    private String invoiceNumber;
    private LocalDate issueDate;
    private LocalDate dueDate;
    private InvoiceStatus status;
    private BigDecimal subtotal;
    private BigDecimal totalVat;
    private BigDecimal totalAmount;
    private BigDecimal paidAmount;
    private BigDecimal remainingAmount;
    private String paymentTerms;
    private String notes;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    
    private List<InvoiceItemResponse> items;
    private List<PaymentResponse> payments;
    
    // Additional computed fields
    private boolean isFullyPaid;
    private boolean isOverdue;
    private boolean isPartiallyPaid;
    private int daysOverdue;
    
    // Constructors
    public InvoiceResponse() {}
    
    public InvoiceResponse(UUID id, UUID businessId, UUID clientId, String invoiceNumber,
                          LocalDate issueDate, LocalDate dueDate, InvoiceStatus status,
                          BigDecimal totalAmount) {
        this.id = id;
        this.businessId = businessId;
        this.clientId = clientId;
        this.invoiceNumber = invoiceNumber;
        this.issueDate = issueDate;
        this.dueDate = dueDate;
        this.status = status;
        this.totalAmount = totalAmount;
    }
    
    // Getters and Setters
    public UUID getId() {
        return id;
    }
    
    public void setId(UUID id) {
        this.id = id;
    }
    
    public UUID getBusinessId() {
        return businessId;
    }
    
    public void setBusinessId(UUID businessId) {
        this.businessId = businessId;
    }
    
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
    
    public InvoiceStatus getStatus() {
        return status;
    }
    
    public void setStatus(InvoiceStatus status) {
        this.status = status;
    }
    
    public BigDecimal getSubtotal() {
        return subtotal;
    }
    
    public void setSubtotal(BigDecimal subtotal) {
        this.subtotal = subtotal;
    }
    
    public BigDecimal getTotalVat() {
        return totalVat;
    }
    
    public void setTotalVat(BigDecimal totalVat) {
        this.totalVat = totalVat;
    }
    
    public BigDecimal getTotalAmount() {
        return totalAmount;
    }
    
    public void setTotalAmount(BigDecimal totalAmount) {
        this.totalAmount = totalAmount;
    }
    
    public BigDecimal getPaidAmount() {
        return paidAmount;
    }
    
    public void setPaidAmount(BigDecimal paidAmount) {
        this.paidAmount = paidAmount;
    }
    
    public BigDecimal getRemainingAmount() {
        return remainingAmount;
    }
    
    public void setRemainingAmount(BigDecimal remainingAmount) {
        this.remainingAmount = remainingAmount;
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
    
    public LocalDateTime getCreatedAt() {
        return createdAt;
    }
    
    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }
    
    public LocalDateTime getUpdatedAt() {
        return updatedAt;
    }
    
    public void setUpdatedAt(LocalDateTime updatedAt) {
        this.updatedAt = updatedAt;
    }
    
    public List<InvoiceItemResponse> getItems() {
        return items;
    }
    
    public void setItems(List<InvoiceItemResponse> items) {
        this.items = items;
    }
    
    public List<PaymentResponse> getPayments() {
        return payments;
    }
    
    public void setPayments(List<PaymentResponse> payments) {
        this.payments = payments;
    }
    
    public boolean isFullyPaid() {
        return isFullyPaid;
    }
    
    public void setFullyPaid(boolean fullyPaid) {
        isFullyPaid = fullyPaid;
    }
    
    public boolean isOverdue() {
        return isOverdue;
    }
    
    public void setOverdue(boolean overdue) {
        isOverdue = overdue;
    }
    
    public boolean isPartiallyPaid() {
        return isPartiallyPaid;
    }
    
    public void setPartiallyPaid(boolean partiallyPaid) {
        isPartiallyPaid = partiallyPaid;
    }
    
    public int getDaysOverdue() {
        return daysOverdue;
    }
    
    public void setDaysOverdue(int daysOverdue) {
        this.daysOverdue = daysOverdue;
    }
}
