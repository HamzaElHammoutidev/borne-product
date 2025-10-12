package com.bizsecure.portal.module.catalog.application.dto;

import lombok.Data;

import java.math.BigDecimal;
import java.util.UUID;

/**
 * Price Resolution Request
 * Context for calculating dynamic pricing
 */
@Data
public class PriceResolutionRequest {
    
    private UUID productId;
    private UUID businessId;
    private UUID customerId;
    private String customerSegment; // VIP, REGULAR, WHOLESALE, etc.
    private BigDecimal quantity;
    private String promoCode;
    private Boolean includeTax;
    private Boolean explain; // Return calculation breakdown
    private String location; // For location-based pricing
}

