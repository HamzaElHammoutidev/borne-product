package com.bizsecure.portal.module.invoice.application.dto;

import com.fasterxml.jackson.annotation.JsonFormat;
import com.fasterxml.jackson.annotation.JsonInclude;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

/**
 * Enhanced search and filter options for invoices
 */
@JsonInclude(JsonInclude.Include.NON_NULL)
public class InvoiceSearchFilters {
    
    // Text Search
    private String globalSearch;
    
    // Specific Field Filters
    private String invoiceNumber;
    private String clientName;
    private String clientEmail;
    
    // Date Range Filters
    @JsonFormat(pattern = "yyyy-MM-dd")
    private LocalDate issueDateFrom;
    
    @JsonFormat(pattern = "yyyy-MM-dd")
    private LocalDate issueDateTo;
    
    @JsonFormat(pattern = "yyyy-MM-dd")
    private LocalDate dueDateFrom;
    
    @JsonFormat(pattern = "yyyy-MM-dd")
    private LocalDate dueDateTo;
    
    @JsonFormat(pattern = "yyyy-MM-dd")
    private LocalDate createdDateFrom;
    
    @JsonFormat(pattern = "yyyy-MM-dd")
    private LocalDate createdDateTo;
    
    // Status & Workflow Filters
    private List<String> status;
    private List<String> priority;
    
    // Financial Filters
    private BigDecimal amountFrom;
    private BigDecimal amountTo;
    private BigDecimal paidAmountFrom;
    private BigDecimal paidAmountTo;
    private BigDecimal remainingAmountFrom;
    private BigDecimal remainingAmountTo;
    
    // Client Filters
    private List<UUID> clientId;
    private List<String> clientTags;
    
    // Business Filters
    private UUID businessId;
    private UUID enterpriseId;
    private List<UUID> createdBy;
    
    // Advanced Filters
    private Boolean hasPayments;
    private Boolean isOverdue;
    private Boolean hasNotes;
    private Boolean hasQuote;
    private List<String> currency;
    
    // Sorting & Pagination
    private String sortBy = "createdAt";
    private String sortOrder = "desc";
    private Integer page = 1;
    private Integer limit = 20;
    
    // Constructors
    public InvoiceSearchFilters() {}
    
    // Getters and setters
    public String getGlobalSearch() { return globalSearch; }
    public void setGlobalSearch(String globalSearch) { this.globalSearch = globalSearch; }
    
    public String getInvoiceNumber() { return invoiceNumber; }
    public void setInvoiceNumber(String invoiceNumber) { this.invoiceNumber = invoiceNumber; }
    
    public String getClientName() { return clientName; }
    public void setClientName(String clientName) { this.clientName = clientName; }
    
    public String getClientEmail() { return clientEmail; }
    public void setClientEmail(String clientEmail) { this.clientEmail = clientEmail; }
    
    public LocalDate getIssueDateFrom() { return issueDateFrom; }
    public void setIssueDateFrom(LocalDate issueDateFrom) { this.issueDateFrom = issueDateFrom; }
    
    public LocalDate getIssueDateTo() { return issueDateTo; }
    public void setIssueDateTo(LocalDate issueDateTo) { this.issueDateTo = issueDateTo; }
    
    public LocalDate getDueDateFrom() { return dueDateFrom; }
    public void setDueDateFrom(LocalDate dueDateFrom) { this.dueDateFrom = dueDateFrom; }
    
    public LocalDate getDueDateTo() { return dueDateTo; }
    public void setDueDateTo(LocalDate dueDateTo) { this.dueDateTo = dueDateTo; }
    
    public LocalDate getCreatedDateFrom() { return createdDateFrom; }
    public void setCreatedDateFrom(LocalDate createdDateFrom) { this.createdDateFrom = createdDateFrom; }
    
    public LocalDate getCreatedDateTo() { return createdDateTo; }
    public void setCreatedDateTo(LocalDate createdDateTo) { this.createdDateTo = createdDateTo; }
    
    public List<String> getStatus() { return status; }
    public void setStatus(List<String> status) { this.status = status; }
    
    public List<String> getPriority() { return priority; }
    public void setPriority(List<String> priority) { this.priority = priority; }
    
    public BigDecimal getAmountFrom() { return amountFrom; }
    public void setAmountFrom(BigDecimal amountFrom) { this.amountFrom = amountFrom; }
    
    public BigDecimal getAmountTo() { return amountTo; }
    public void setAmountTo(BigDecimal amountTo) { this.amountTo = amountTo; }
    
    public BigDecimal getPaidAmountFrom() { return paidAmountFrom; }
    public void setPaidAmountFrom(BigDecimal paidAmountFrom) { this.paidAmountFrom = paidAmountFrom; }
    
    public BigDecimal getPaidAmountTo() { return paidAmountTo; }
    public void setPaidAmountTo(BigDecimal paidAmountTo) { this.paidAmountTo = paidAmountTo; }
    
    public BigDecimal getRemainingAmountFrom() { return remainingAmountFrom; }
    public void setRemainingAmountFrom(BigDecimal remainingAmountFrom) { this.remainingAmountFrom = remainingAmountFrom; }
    
    public BigDecimal getRemainingAmountTo() { return remainingAmountTo; }
    public void setRemainingAmountTo(BigDecimal remainingAmountTo) { this.remainingAmountTo = remainingAmountTo; }
    
    public List<UUID> getClientId() { return clientId; }
    public void setClientId(List<UUID> clientId) { this.clientId = clientId; }
    
    public List<String> getClientTags() { return clientTags; }
    public void setClientTags(List<String> clientTags) { this.clientTags = clientTags; }
    
    public UUID getBusinessId() { return businessId; }
    public void setBusinessId(UUID businessId) { this.businessId = businessId; }
    
    public UUID getEnterpriseId() { return enterpriseId; }
    public void setEnterpriseId(UUID enterpriseId) { this.enterpriseId = enterpriseId; }
    
    public List<UUID> getCreatedBy() { return createdBy; }
    public void setCreatedBy(List<UUID> createdBy) { this.createdBy = createdBy; }
    
    public Boolean getHasPayments() { return hasPayments; }
    public void setHasPayments(Boolean hasPayments) { this.hasPayments = hasPayments; }
    
    public Boolean getIsOverdue() { return isOverdue; }
    public void setIsOverdue(Boolean isOverdue) { this.isOverdue = isOverdue; }
    
    public Boolean getHasNotes() { return hasNotes; }
    public void setHasNotes(Boolean hasNotes) { this.hasNotes = hasNotes; }
    
    public Boolean getHasQuote() { return hasQuote; }
    public void setHasQuote(Boolean hasQuote) { this.hasQuote = hasQuote; }
    
    public List<String> getCurrency() { return currency; }
    public void setCurrency(List<String> currency) { this.currency = currency; }
    
    public String getSortBy() { return sortBy; }
    public void setSortBy(String sortBy) { this.sortBy = sortBy; }
    
    public String getSortOrder() { return sortOrder; }
    public void setSortOrder(String sortOrder) { this.sortOrder = sortOrder; }
    
    public Integer getPage() { return page; }
    public void setPage(Integer page) { this.page = page; }
    
    public Integer getLimit() { return limit; }
    public void setLimit(Integer limit) { this.limit = limit; }
}
