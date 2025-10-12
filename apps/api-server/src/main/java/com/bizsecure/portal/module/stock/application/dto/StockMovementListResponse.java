package com.bizsecure.portal.module.stock.application.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

/**
 * Response DTO for paginated list of stock movements
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class StockMovementListResponse {
    
    private List<StockMovementResponse> movements;
    
    private long totalElements;
    
    private int totalPages;
    
    private int currentPage;
    
    private int pageSize;
}

