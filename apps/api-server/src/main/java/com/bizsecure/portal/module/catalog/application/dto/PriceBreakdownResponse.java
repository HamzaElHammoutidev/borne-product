package com.bizsecure.portal.module.catalog.application.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

/**
 * Price Breakdown Response
 * Detailed breakdown of price calculation with applied rules
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PriceBreakdownResponse {
    
    private UUID productId;
    private String productName;
    private BigDecimal basePrice;
    private BigDecimal quantity;
    
    @Builder.Default
    private List<AppliedDiscount> discounts = new ArrayList<>();
    
    private BigDecimal subtotal; // After discounts, before tax
    private Integer vatRate;
    private BigDecimal taxAmount;
    private BigDecimal finalPrice; // After tax
    private String currency;
    
    @Builder.Default
    private List<String> appliedPromotions = new ArrayList<>();
    
    @Builder.Default
    private List<String> appliedPricingRules = new ArrayList<>();
    
    private String explanation; // Human-readable calculation steps
    
    /**
     * Applied Discount details
     */
    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class AppliedDiscount {
        private String source; // "Promotion: SUMMER2025" or "Rule: VIP Discount"
        private String type; // PERCENTAGE or FIXED_AMOUNT
        private BigDecimal value; // Percentage (20) or amount (10.00)
        private BigDecimal discountAmount; // Actual discount in currency
    }
}

