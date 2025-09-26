package com.bizsecure.portal.module.product.application.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.util.List;

/**
 * DTO for product statistics responses
 */
@Data
@AllArgsConstructor
@NoArgsConstructor
public class ProductStatsResponse {
    
    private long totalProducts;
    private long totalServices;
    private long totalActive;
    private long productsBelowThreshold;
    private long outOfStockProducts;
    private BigDecimal totalInventoryValue;
    private BigDecimal totalCostValue;
    private List<ProductResponse> topSellingProducts;
}