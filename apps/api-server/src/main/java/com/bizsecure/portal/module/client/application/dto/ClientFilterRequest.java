package com.bizsecure.portal.module.client.application.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;
import java.util.List;

/**
 * DTO for advanced client filtering with pagination support
 */
@Data
@Builder
@Schema(description = "Client filtering and pagination parameters")
public class ClientFilterRequest {
    
    @Schema(description = "Page number (0-based)", example = "0", defaultValue = "0")
    private Integer page;
    
    @Schema(description = "Page size", example = "20", defaultValue = "20")
    private Integer size;
    
    @Schema(description = "Sort field", example = "name", 
            allowableValues = {"name", "createdAt", "updatedAt", "totalInvoiced", "outstandingBalance"})
    private String sortBy;
    
    @Schema(description = "Sort direction", example = "asc", allowableValues = {"asc", "desc"})
    private String sortDirection;
    
    @Schema(description = "Filter by client type", example = "INDIVIDUAL", 
            allowableValues = {"INDIVIDUAL", "COMPANY"})
    private String clientType;
    
    @Schema(description = "Filter by industry", example = "Technology")
    private String industry;
    
    @Schema(description = "Filter by tags (comma-separated)", example = "vip,enterprise")
    private List<String> tags;
    
    @Schema(description = "Minimum outstanding balance", example = "1000.00")
    private BigDecimal minBalance;
    
    @Schema(description = "Maximum outstanding balance", example = "50000.00")
    private BigDecimal maxBalance;
    
    @Schema(description = "Search query (searches name, email, ICE)", example = "acme")
    private String searchQuery;
    
    @Schema(description = "Include inactive clients", example = "false", defaultValue = "true")
    private Boolean includeInactive;
    
    // Default values
    public Integer getPage() {
        return page != null ? page : 0;
    }
    
    public Integer getSize() {
        return size != null ? size : 20;
    }
    
    public String getSortBy() {
        return sortBy != null ? sortBy : "createdAt";
    }
    
    public String getSortDirection() {
        return sortDirection != null ? sortDirection : "desc";
    }
    
    public Boolean getIncludeInactive() {
        return includeInactive != null ? includeInactive : false;
    }
}

