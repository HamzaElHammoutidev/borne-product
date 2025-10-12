package com.bizsecure.portal.module.stock.application.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;

/**
 * Response DTO for current stock information
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CurrentStockResponse {
    
    private UUID productId;
    
    private String productName;
    
    private String productCode;
    
    private BigDecimal currentQuantity;
    
    private Integer stockAlertThreshold;
    
    private Boolean isLowStock;
    
    private BigDecimal averageCost;
    
    private BigDecimal totalValue;
    
    private LocalDateTime lastMovementDate;
    
    private String lastMovementType;
    
    private Integer totalMovements;
}

