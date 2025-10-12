package com.bizsecure.portal.module.invoice.application.dto;

import com.bizsecure.portal.module.invoice.infrastructure.persistence.entity.InvoiceEntity;
import com.fasterxml.jackson.annotation.JsonFormat;
import com.fasterxml.jackson.annotation.JsonInclude;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

/**
 * Enhanced invoice response DTO with comprehensive fields
 */
@JsonInclude(JsonInclude.Include.NON_NULL)
public class EnhancedInvoiceResponse {
    
    private UUID id;
    private String invoiceNumber;
    private UUID clientId;
    private ClientInfo client;
    
    @JsonFormat(pattern = "yyyy-MM-dd")
    private LocalDate issueDate;
    
    @JsonFormat(pattern = "yyyy-MM-dd")
    private LocalDate dueDate;
    
    @JsonFormat(pattern = "yyyy-MM-dd'T'HH:mm:ss")
    private LocalDateTime createdAt;
    
    @JsonFormat(pattern = "yyyy-MM-dd'T'HH:mm:ss")
    private LocalDateTime updatedAt;
    
    @JsonFormat(pattern = "yyyy-MM-dd")
    private LocalDate lastPaymentDate;
    
    private String status;
    private String priority;
    private String currency;
    
    @JsonFormat(pattern = "yyyy-MM-dd'T'HH:mm:ss")
    private LocalDateTime statusChangedAt;
    
    private UUID statusChangedBy;
    private UUID lastModifiedBy;
    private Integer version;
    
    private BigDecimal subtotal;
    private BigDecimal totalVat;
    private BigDecimal totalAmount;
    private BigDecimal paidAmount;
    private BigDecimal remainingAmount;
    
    private String paymentTerms;
    private String notes;
    private String terms;
    private List<String> tags;
    
    private UUID quoteId;
    private String quoteRef;
    private UUID businessId;
    private UUID enterpriseId;
    private UUID createdBy;
    
    private List<InvoiceItemResponse> items;
    private List<PaymentResponse> payments;
    private Integer itemCount;
    
    // Constructors
    public EnhancedInvoiceResponse() {}
    
    public EnhancedInvoiceResponse(InvoiceEntity entity) {
        this.id = entity.getId();
        this.invoiceNumber = entity.getInvoiceNumber();
        this.clientId = entity.getClientId();
        this.issueDate = entity.getIssueDate();
        this.dueDate = entity.getDueDate();
        this.createdAt = entity.getCreatedAt();
        this.updatedAt = entity.getUpdatedAt();
        this.lastPaymentDate = entity.getLastPaymentDate();
        this.status = entity.getStatus().getCode();
        this.priority = entity.getPriority().getCode();
        this.currency = entity.getCurrency();
        this.statusChangedAt = entity.getStatusChangedAt();
        this.statusChangedBy = entity.getStatusChangedBy();
        this.lastModifiedBy = entity.getLastModifiedBy();
        this.version = entity.getVersion();
        this.subtotal = entity.getSubtotal();
        this.totalVat = entity.getTotalVat();
        this.totalAmount = entity.getTotalAmount();
        this.paidAmount = entity.getPaidAmount();
        this.remainingAmount = entity.getRemainingAmount();
        this.paymentTerms = entity.getPaymentTerms();
        this.notes = entity.getNotes();
        this.terms = entity.getTerms();
        this.tags = entity.getTags();
        this.quoteId = entity.getQuoteId();
        this.businessId = entity.getBusinessId();
        this.itemCount = entity.getItems().size();
    }
    
    // Nested DTOs
    @JsonInclude(JsonInclude.Include.NON_NULL)
    public static class ClientInfo {
        private UUID id;
        private String name;
        private String email;
        private String phone;
        private String address;
        
        // Constructors, getters, and setters
        public ClientInfo() {}
        
        public ClientInfo(UUID id, String name, String email, String phone, String address) {
            this.id = id;
            this.name = name;
            this.email = email;
            this.phone = phone;
            this.address = address;
        }
        
        // Getters and setters
        public UUID getId() { return id; }
        public void setId(UUID id) { this.id = id; }
        
        public String getName() { return name; }
        public void setName(String name) { this.name = name; }
        
        public String getEmail() { return email; }
        public void setEmail(String email) { this.email = email; }
        
        public String getPhone() { return phone; }
        public void setPhone(String phone) { this.phone = phone; }
        
        public String getAddress() { return address; }
        public void setAddress(String address) { this.address = address; }
    }
    
    // Getters and setters
    public UUID getId() { return id; }
    public void setId(UUID id) { this.id = id; }
    
    public String getInvoiceNumber() { return invoiceNumber; }
    public void setInvoiceNumber(String invoiceNumber) { this.invoiceNumber = invoiceNumber; }
    
    public UUID getClientId() { return clientId; }
    public void setClientId(UUID clientId) { this.clientId = clientId; }
    
    public ClientInfo getClient() { return client; }
    public void setClient(ClientInfo client) { this.client = client; }
    
    public LocalDate getIssueDate() { return issueDate; }
    public void setIssueDate(LocalDate issueDate) { this.issueDate = issueDate; }
    
    public LocalDate getDueDate() { return dueDate; }
    public void setDueDate(LocalDate dueDate) { this.dueDate = dueDate; }
    
    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
    
    public LocalDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(LocalDateTime updatedAt) { this.updatedAt = updatedAt; }
    
    public LocalDate getLastPaymentDate() { return lastPaymentDate; }
    public void setLastPaymentDate(LocalDate lastPaymentDate) { this.lastPaymentDate = lastPaymentDate; }
    
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    
    public String getPriority() { return priority; }
    public void setPriority(String priority) { this.priority = priority; }
    
    public String getCurrency() { return currency; }
    public void setCurrency(String currency) { this.currency = currency; }
    
    public LocalDateTime getStatusChangedAt() { return statusChangedAt; }
    public void setStatusChangedAt(LocalDateTime statusChangedAt) { this.statusChangedAt = statusChangedAt; }
    
    public UUID getStatusChangedBy() { return statusChangedBy; }
    public void setStatusChangedBy(UUID statusChangedBy) { this.statusChangedBy = statusChangedBy; }
    
    public UUID getLastModifiedBy() { return lastModifiedBy; }
    public void setLastModifiedBy(UUID lastModifiedBy) { this.lastModifiedBy = lastModifiedBy; }
    
    public Integer getVersion() { return version; }
    public void setVersion(Integer version) { this.version = version; }
    
    public BigDecimal getSubtotal() { return subtotal; }
    public void setSubtotal(BigDecimal subtotal) { this.subtotal = subtotal; }
    
    public BigDecimal getTotalVat() { return totalVat; }
    public void setTotalVat(BigDecimal totalVat) { this.totalVat = totalVat; }
    
    public BigDecimal getTotalAmount() { return totalAmount; }
    public void setTotalAmount(BigDecimal totalAmount) { this.totalAmount = totalAmount; }
    
    public BigDecimal getPaidAmount() { return paidAmount; }
    public void setPaidAmount(BigDecimal paidAmount) { this.paidAmount = paidAmount; }
    
    public BigDecimal getRemainingAmount() { return remainingAmount; }
    public void setRemainingAmount(BigDecimal remainingAmount) { this.remainingAmount = remainingAmount; }
    
    public String getPaymentTerms() { return paymentTerms; }
    public void setPaymentTerms(String paymentTerms) { this.paymentTerms = paymentTerms; }
    
    public String getNotes() { return notes; }
    public void setNotes(String notes) { this.notes = notes; }
    
    public String getTerms() { return terms; }
    public void setTerms(String terms) { this.terms = terms; }
    
    public List<String> getTags() { return tags; }
    public void setTags(List<String> tags) { this.tags = tags; }
    
    public UUID getQuoteId() { return quoteId; }
    public void setQuoteId(UUID quoteId) { this.quoteId = quoteId; }
    
    public String getQuoteRef() { return quoteRef; }
    public void setQuoteRef(String quoteRef) { this.quoteRef = quoteRef; }
    
    public UUID getBusinessId() { return businessId; }
    public void setBusinessId(UUID businessId) { this.businessId = businessId; }
    
    public UUID getEnterpriseId() { return enterpriseId; }
    public void setEnterpriseId(UUID enterpriseId) { this.enterpriseId = enterpriseId; }
    
    public UUID getCreatedBy() { return createdBy; }
    public void setCreatedBy(UUID createdBy) { this.createdBy = createdBy; }
    
    public List<InvoiceItemResponse> getItems() { return items; }
    public void setItems(List<InvoiceItemResponse> items) { this.items = items; }
    
    public List<PaymentResponse> getPayments() { return payments; }
    public void setPayments(List<PaymentResponse> payments) { this.payments = payments; }
    
    public Integer getItemCount() { return itemCount; }
    public void setItemCount(Integer itemCount) { this.itemCount = itemCount; }
}
