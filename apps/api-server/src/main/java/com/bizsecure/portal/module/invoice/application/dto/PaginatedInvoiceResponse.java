package com.bizsecure.portal.module.invoice.application.dto;

import com.fasterxml.jackson.annotation.JsonInclude;

import java.util.List;

/**
 * Paginated response for invoice queries
 */
@JsonInclude(JsonInclude.Include.NON_NULL)
public class PaginatedInvoiceResponse {
    
    private List<EnhancedInvoiceResponse> data;
    private PaginationInfo pagination;
    private InvoiceStats stats;
    
    // Constructors
    public PaginatedInvoiceResponse() {}
    
    public PaginatedInvoiceResponse(List<EnhancedInvoiceResponse> data, PaginationInfo pagination) {
        this.data = data;
        this.pagination = pagination;
    }
    
    public PaginatedInvoiceResponse(List<EnhancedInvoiceResponse> data, PaginationInfo pagination, InvoiceStats stats) {
        this.data = data;
        this.pagination = pagination;
        this.stats = stats;
    }
    
    // Nested classes
    @JsonInclude(JsonInclude.Include.NON_NULL)
    public static class PaginationInfo {
        private Integer page;
        private Integer limit;
        private Long total;
        private Integer totalPages;
        private Boolean hasNext;
        private Boolean hasPrevious;
        
        // Constructors
        public PaginationInfo() {}
        
        public PaginationInfo(Integer page, Integer limit, Long total) {
            this.page = page;
            this.limit = limit;
            this.total = total;
            this.totalPages = (int) Math.ceil((double) total / limit);
            this.hasNext = page < totalPages;
            this.hasPrevious = page > 1;
        }
        
        // Getters and setters
        public Integer getPage() { return page; }
        public void setPage(Integer page) { this.page = page; }
        
        public Integer getLimit() { return limit; }
        public void setLimit(Integer limit) { this.limit = limit; }
        
        public Long getTotal() { return total; }
        public void setTotal(Long total) { this.total = total; }
        
        public Integer getTotalPages() { return totalPages; }
        public void setTotalPages(Integer totalPages) { this.totalPages = totalPages; }
        
        public Boolean getHasNext() { return hasNext; }
        public void setHasNext(Boolean hasNext) { this.hasNext = hasNext; }
        
        public Boolean getHasPrevious() { return hasPrevious; }
        public void setHasPrevious(Boolean hasPrevious) { this.hasPrevious = hasPrevious; }
    }
    
    @JsonInclude(JsonInclude.Include.NON_NULL)
    public static class InvoiceStats {
        private Long total;
        private Long draft;
        private Long sent;
        private Long paid;
        private Long overdue;
        private Long cancelled;
        private Long archived;
        
        // Constructors
        public InvoiceStats() {}
        
        public InvoiceStats(Long total, Long draft, Long sent, Long paid, Long overdue, Long cancelled, Long archived) {
            this.total = total;
            this.draft = draft;
            this.sent = sent;
            this.paid = paid;
            this.overdue = overdue;
            this.cancelled = cancelled;
            this.archived = archived;
        }
        
        // Getters and setters
        public Long getTotal() { return total; }
        public void setTotal(Long total) { this.total = total; }
        
        public Long getDraft() { return draft; }
        public void setDraft(Long draft) { this.draft = draft; }
        
        public Long getSent() { return sent; }
        public void setSent(Long sent) { this.sent = sent; }
        
        public Long getPaid() { return paid; }
        public void setPaid(Long paid) { this.paid = paid; }
        
        public Long getOverdue() { return overdue; }
        public void setOverdue(Long overdue) { this.overdue = overdue; }
        
        public Long getCancelled() { return cancelled; }
        public void setCancelled(Long cancelled) { this.cancelled = cancelled; }
        
        public Long getArchived() { return archived; }
        public void setArchived(Long archived) { this.archived = archived; }
    }
    
    // Getters and setters
    public List<EnhancedInvoiceResponse> getData() { return data; }
    public void setData(List<EnhancedInvoiceResponse> data) { this.data = data; }
    
    public PaginationInfo getPagination() { return pagination; }
    public void setPagination(PaginationInfo pagination) { this.pagination = pagination; }
    
    public InvoiceStats getStats() { return stats; }
    public void setStats(InvoiceStats stats) { this.stats = stats; }
}
