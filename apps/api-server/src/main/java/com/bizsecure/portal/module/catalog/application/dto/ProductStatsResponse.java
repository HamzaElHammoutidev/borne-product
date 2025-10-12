package com.bizsecure.portal.module.catalog.application.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ProductStatsResponse {
    
    private Long totalProducts;
    private Long totalServices;
    private Long activeProducts;
    private Long inactiveProducts;
    private Long lowStockProducts;
    private Long outOfStockProducts;
    private BigDecimal totalInventoryValue;
    private BigDecimal averageProductPrice;
}

