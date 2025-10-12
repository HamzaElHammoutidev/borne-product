package com.bizsecure.portal.module.invoice.application.service;

import com.bizsecure.portal.module.invoice.application.dto.InvoiceSearchFilters;
import com.bizsecure.portal.module.invoice.application.dto.PaginatedInvoiceResponse;
import com.bizsecure.portal.module.invoice.application.dto.EnhancedInvoiceResponse;
import com.bizsecure.portal.module.invoice.application.port.secondary.InvoiceRepositoryPort;
import com.bizsecure.portal.module.invoice.domain.entity.Invoice;
import com.bizsecure.portal.module.invoice.domain.valueobject.InvoiceStatus;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

/**
 * Advanced search service for invoices with comprehensive filtering and pagination
 */
@Service
@Transactional(readOnly = true)
public class InvoiceSearchService {
    
    private static final Logger logger = LoggerFactory.getLogger(InvoiceSearchService.class);
    
    private final InvoiceRepositoryPort invoiceRepository;
    
    public InvoiceSearchService(InvoiceRepositoryPort invoiceRepository) {
        this.invoiceRepository = invoiceRepository;
    }
    
    /**
     * Perform advanced search with comprehensive filtering
     */
    public PaginatedInvoiceResponse searchInvoices(UUID businessId, InvoiceSearchFilters filters) {
        logger.debug("Performing advanced search for business {} with filters: {}", businessId, filters);
        
        // Build dynamic query based on filters
        InvoiceSearchQuery query = buildSearchQuery(businessId, filters);
        
        // Create pagination and sorting
        Pageable pageable = createPageable(filters);
        
        // Execute search
        Page<Invoice> invoicePage = executeSearch(query, pageable);
        
        // Convert to response DTOs
        List<EnhancedInvoiceResponse> invoiceResponses = invoicePage.getContent().stream()
            .map(this::mapToEnhancedInvoiceResponse)
            .collect(Collectors.toList());
        
        // Create pagination info
        PaginatedInvoiceResponse.PaginationInfo paginationInfo = new PaginatedInvoiceResponse.PaginationInfo(
            filters.getPage() != null ? filters.getPage() : 1,
            filters.getLimit() != null ? filters.getLimit() : 20,
            invoicePage.getTotalElements()
        );
        
        // Calculate statistics
        PaginatedInvoiceResponse.InvoiceStats stats = calculateStatistics(businessId, filters);
        
        return new PaginatedInvoiceResponse(invoiceResponses, paginationInfo, stats);
    }
    
    /**
     * Build dynamic search query based on filters
     */
    private InvoiceSearchQuery buildSearchQuery(UUID businessId, InvoiceSearchFilters filters) {
        InvoiceSearchQuery query = new InvoiceSearchQuery();
        query.setBusinessId(businessId);
        
        // Text search filters
        if (filters.getGlobalSearch() != null && !filters.getGlobalSearch().trim().isEmpty()) {
            query.setGlobalSearch(filters.getGlobalSearch().trim());
        }
        
        if (filters.getInvoiceNumber() != null && !filters.getInvoiceNumber().trim().isEmpty()) {
            query.setInvoiceNumber(filters.getInvoiceNumber().trim());
        }
        
        if (filters.getClientName() != null && !filters.getClientName().trim().isEmpty()) {
            query.setClientName(filters.getClientName().trim());
        }
        
        if (filters.getClientEmail() != null && !filters.getClientEmail().trim().isEmpty()) {
            query.setClientEmail(filters.getClientEmail().trim());
        }
        
        // Date range filters
        if (filters.getIssueDateFrom() != null) {
            query.setIssueDateFrom(filters.getIssueDateFrom());
        }
        
        if (filters.getIssueDateTo() != null) {
            query.setIssueDateTo(filters.getIssueDateTo());
        }
        
        if (filters.getDueDateFrom() != null) {
            query.setDueDateFrom(filters.getDueDateFrom());
        }
        
        if (filters.getDueDateTo() != null) {
            query.setDueDateTo(filters.getDueDateTo());
        }
        
        if (filters.getCreatedDateFrom() != null) {
            query.setCreatedDateFrom(filters.getCreatedDateFrom());
        }
        
        if (filters.getCreatedDateTo() != null) {
            query.setCreatedDateTo(filters.getCreatedDateTo());
        }
        
        // Status and priority filters
        if (filters.getStatus() != null && !filters.getStatus().isEmpty()) {
            query.setStatuses(filters.getStatus().stream()
                .map(InvoiceStatus::fromCode)
                .collect(Collectors.toList()));
        }
        
        if (filters.getPriority() != null && !filters.getPriority().isEmpty()) {
            query.setPriorities(filters.getPriority());
        }
        
        // Financial filters
        if (filters.getAmountFrom() != null) {
            query.setAmountFrom(filters.getAmountFrom());
        }
        
        if (filters.getAmountTo() != null) {
            query.setAmountTo(filters.getAmountTo());
        }
        
        if (filters.getPaidAmountFrom() != null) {
            query.setPaidAmountFrom(filters.getPaidAmountFrom());
        }
        
        if (filters.getPaidAmountTo() != null) {
            query.setPaidAmountTo(filters.getPaidAmountTo());
        }
        
        if (filters.getRemainingAmountFrom() != null) {
            query.setRemainingAmountFrom(filters.getRemainingAmountFrom());
        }
        
        if (filters.getRemainingAmountTo() != null) {
            query.setRemainingAmountTo(filters.getRemainingAmountTo());
        }
        
        // Client filters
        if (filters.getClientId() != null && !filters.getClientId().isEmpty()) {
            query.setClientIds(filters.getClientId());
        }
        
        if (filters.getClientTags() != null && !filters.getClientTags().isEmpty()) {
            query.setClientTags(filters.getClientTags());
        }
        
        // Business filters
        if (filters.getCreatedBy() != null && !filters.getCreatedBy().isEmpty()) {
            query.setCreatedBy(filters.getCreatedBy());
        }
        
        // Advanced filters
        if (filters.getHasPayments() != null) {
            query.setHasPayments(filters.getHasPayments());
        }
        
        if (filters.getIsOverdue() != null) {
            query.setIsOverdue(filters.getIsOverdue());
        }
        
        if (filters.getHasNotes() != null) {
            query.setHasNotes(filters.getHasNotes());
        }
        
        if (filters.getHasQuote() != null) {
            query.setHasQuote(filters.getHasQuote());
        }
        
        if (filters.getCurrency() != null && !filters.getCurrency().isEmpty()) {
            query.setCurrencies(filters.getCurrency());
        }
        
        return query;
    }
    
    /**
     * Create pagination and sorting configuration
     */
    private Pageable createPageable(InvoiceSearchFilters filters) {
        int page = filters.getPage() != null ? filters.getPage() - 1 : 0; // Spring Data uses 0-based pagination
        int size = filters.getLimit() != null ? filters.getLimit() : 20;
        
        // Create sort configuration
        String sortBy = filters.getSortBy() != null ? filters.getSortBy() : "createdAt";
        Sort.Direction direction = "desc".equalsIgnoreCase(filters.getSortOrder()) ? 
            Sort.Direction.DESC : Sort.Direction.ASC;
        
        Sort sort = Sort.by(direction, mapSortField(sortBy));
        
        return PageRequest.of(page, size, sort);
    }
    
    /**
     * Map frontend sort field to database field
     */
    private String mapSortField(String sortBy) {
        return switch (sortBy) {
            case "invoiceNumber" -> "invoiceNumber";
            case "issueDate" -> "issueDate";
            case "dueDate" -> "dueDate";
            case "totalAmount" -> "totalAmount";
            case "status" -> "status";
            case "priority" -> "priority";
            case "createdAt" -> "createdAt";
            default -> "createdAt";
        };
    }
    
    /**
     * Execute the search query
     */
    private Page<Invoice> executeSearch(InvoiceSearchQuery query, Pageable pageable) {
        // TODO: Implement actual repository search method
        // For now, use basic repository method and apply filters in memory
        // In a real implementation, this would use a custom repository method with dynamic queries
        
        logger.debug("Executing search query: {}", query);
        
        // This is a placeholder implementation
        // The actual implementation would use a custom repository method
        return invoiceRepository.findByBusinessIdWithFilters(query, pageable);
    }
    
    /**
     * Calculate statistics for the search results
     */
    private PaginatedInvoiceResponse.InvoiceStats calculateStatistics(UUID businessId, InvoiceSearchFilters filters) {
        // TODO: Implement efficient statistics calculation
        // This could be done with a single query or multiple optimized queries
        
        PaginatedInvoiceResponse.InvoiceStats stats = new PaginatedInvoiceResponse.InvoiceStats();
        
        // For now, use basic counts
        // In a real implementation, this would be optimized with database aggregation
        stats.setTotal(invoiceRepository.countByBusinessId(businessId));
        stats.setDraft(invoiceRepository.countByBusinessIdAndStatus(businessId, InvoiceStatus.DRAFT));
        stats.setSent(invoiceRepository.countByBusinessIdAndStatus(businessId, InvoiceStatus.SENT));
        stats.setPaid(invoiceRepository.countByBusinessIdAndStatus(businessId, InvoiceStatus.PAID));
        stats.setOverdue(invoiceRepository.countByBusinessIdAndStatus(businessId, InvoiceStatus.OVERDUE));
        stats.setCancelled(invoiceRepository.countByBusinessIdAndStatus(businessId, InvoiceStatus.CANCELLED));
        stats.setArchived(invoiceRepository.countByBusinessIdAndStatus(businessId, InvoiceStatus.ARCHIVED));
        
        return stats;
    }
    
    /**
     * Map domain entity to enhanced response DTO
     */
    private EnhancedInvoiceResponse mapToEnhancedInvoiceResponse(Invoice invoice) {
        EnhancedInvoiceResponse response = new EnhancedInvoiceResponse();
        response.setId(invoice.getId());
        response.setInvoiceNumber(invoice.getInvoiceNumber().getValue());
        response.setClientId(invoice.getClientId());
        response.setIssueDate(invoice.getIssueDate());
        response.setDueDate(invoice.getDueDate());
        response.setCreatedAt(invoice.getCreatedAt());
        response.setUpdatedAt(invoice.getUpdatedAt());
        response.setStatus(invoice.getStatus().getCode());
        response.setSubtotal(invoice.getSubtotal().getAmount());
        response.setTotalVat(invoice.getTotalVat().getAmount());
        response.setTotalAmount(invoice.getTotalAmount().getAmount());
        response.setPaidAmount(invoice.getPaidAmount().getAmount());
        response.setRemainingAmount(invoice.getRemainingAmount().getAmount());
        response.setPaymentTerms(invoice.getPaymentTerms());
        response.setNotes(invoice.getNotes());
        response.setQuoteId(invoice.getQuoteId());
        response.setBusinessId(invoice.getBusinessId());
        response.setItemCount(invoice.getItems().size());
        
        // Set default values for enhanced fields
        response.setPriority("medium"); // TODO: Get from enhanced entity
        response.setCurrency("EUR"); // TODO: Get from enhanced entity
        response.setVersion(1); // TODO: Get from enhanced entity
        
        return response;
    }
    
    /**
     * Internal query builder class
     */
    private static class InvoiceSearchQuery {
        private UUID businessId;
        private String globalSearch;
        private String invoiceNumber;
        private String clientName;
        private String clientEmail;
        private LocalDate issueDateFrom;
        private LocalDate issueDateTo;
        private LocalDate dueDateFrom;
        private LocalDate dueDateTo;
        private LocalDate createdDateFrom;
        private LocalDate createdDateTo;
        private List<InvoiceStatus> statuses;
        private List<String> priorities;
        private java.math.BigDecimal amountFrom;
        private java.math.BigDecimal amountTo;
        private java.math.BigDecimal paidAmountFrom;
        private java.math.BigDecimal paidAmountTo;
        private java.math.BigDecimal remainingAmountFrom;
        private java.math.BigDecimal remainingAmountTo;
        private List<UUID> clientIds;
        private List<String> clientTags;
        private List<UUID> createdBy;
        private Boolean hasPayments;
        private Boolean isOverdue;
        private Boolean hasNotes;
        private Boolean hasQuote;
        private List<String> currencies;
        
        // Getters and setters
        public UUID getBusinessId() { return businessId; }
        public void setBusinessId(UUID businessId) { this.businessId = businessId; }
        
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
        
        public List<InvoiceStatus> getStatuses() { return statuses; }
        public void setStatuses(List<InvoiceStatus> statuses) { this.statuses = statuses; }
        
        public List<String> getPriorities() { return priorities; }
        public void setPriorities(List<String> priorities) { this.priorities = priorities; }
        
        public java.math.BigDecimal getAmountFrom() { return amountFrom; }
        public void setAmountFrom(java.math.BigDecimal amountFrom) { this.amountFrom = amountFrom; }
        
        public java.math.BigDecimal getAmountTo() { return amountTo; }
        public void setAmountTo(java.math.BigDecimal amountTo) { this.amountTo = amountTo; }
        
        public java.math.BigDecimal getPaidAmountFrom() { return paidAmountFrom; }
        public void setPaidAmountFrom(java.math.BigDecimal paidAmountFrom) { this.paidAmountFrom = paidAmountFrom; }
        
        public java.math.BigDecimal getPaidAmountTo() { return paidAmountTo; }
        public void setPaidAmountTo(java.math.BigDecimal paidAmountTo) { this.paidAmountTo = paidAmountTo; }
        
        public java.math.BigDecimal getRemainingAmountFrom() { return remainingAmountFrom; }
        public void setRemainingAmountFrom(java.math.BigDecimal remainingAmountFrom) { this.remainingAmountFrom = remainingAmountFrom; }
        
        public java.math.BigDecimal getRemainingAmountTo() { return remainingAmountTo; }
        public void setRemainingAmountTo(java.math.BigDecimal remainingAmountTo) { this.remainingAmountTo = remainingAmountTo; }
        
        public List<UUID> getClientIds() { return clientIds; }
        public void setClientIds(List<UUID> clientIds) { this.clientIds = clientIds; }
        
        public List<String> getClientTags() { return clientTags; }
        public void setClientTags(List<String> clientTags) { this.clientTags = clientTags; }
        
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
        
        public List<String> getCurrencies() { return currencies; }
        public void setCurrencies(List<String> currencies) { this.currencies = currencies; }
    }
}


