package com.bizsecure.portal.module.business.application.dto;

import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;
import lombok.Builder;

import java.math.BigDecimal;
import java.util.UUID;

/**
 * Response DTO for Business statistics
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class BusinessStatsResponse {
    
    private UUID businessId;
    private String businessName;
    
    // Invoice statistics
    private Long totalInvoices;
    private Long draftInvoices;
    private Long sentInvoices;
    private Long paidInvoices;
    private Long overdueInvoices;
    
    // Financial statistics
    private BigDecimal totalInvoiced;
    private BigDecimal totalPaid;
    private BigDecimal outstandingAmount;
    private BigDecimal overdueAmount;
    
    // Entity counts
    private Long activeClients;
    private Long activeProducts;
    private Long lowStockProducts;
    private Long totalQuotes;
    
    // Period comparisons (month-over-month)
    private BigDecimal currentMonthRevenue;
    private BigDecimal previousMonthRevenue;
    private Double revenueGrowthPercentage;
    
    // Additional metrics
    private Double averageInvoiceValue;
    private Integer averagePaymentDays;
    private Double clientRetentionRate;
}

