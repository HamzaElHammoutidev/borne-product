package com.bizsecure.portal.module.catalog.application.service;

import com.bizsecure.portal.common.error.ResourceNotFoundException;
import com.bizsecure.portal.module.catalog.application.dto.PriceBreakdownResponse;
import com.bizsecure.portal.module.catalog.application.dto.PriceResolutionRequest;
import com.bizsecure.portal.module.catalog.application.port.secondary.ProductRepositoryPort;
import com.bizsecure.portal.module.catalog.domain.entity.Product;
import com.bizsecure.portal.module.catalog.domain.valueobject.Price;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

/**
 * Price Resolution Service
 * Calculates final product price with promotions, pricing rules, and tax
 * 
 * Calculation Order:
 * 1. Base price
 * 2. Pricing rules (segment-based, volume, etc.)
 * 3. Promotions (by priority)
 * 4. Tax calculation
 * 
 * Supports:
 * - Stackable vs exclusive promotions
 * - Priority-based rule evaluation
 * - Detailed breakdown with explain mode
 */
@Service
@Transactional(readOnly = true)
@RequiredArgsConstructor
@Slf4j
public class PriceResolutionService {
    
    private final ProductRepositoryPort productRepository;
    // In full implementation, would inject PromotionRepository and PricingRuleRepository
    
    /**
     * Resolve final price for a product given context
     */
    public PriceBreakdownResponse resolvePrice(PriceResolutionRequest request) {
        log.debug("Resolving price for product: {} with context: {}", 
                request.getProductId(), request);
        
        // Fetch product
        Product product = productRepository.findByIdAndBusinessId(
            request.getProductId(), 
            request.getBusinessId()
        ).orElseThrow(() -> new ResourceNotFoundException("Product", request.getProductId().toString()));
        
        // Start with base price
        BigDecimal basePrice = product.getUnitPrice();
        BigDecimal quantity = request.getQuantity() != null ? request.getQuantity() : BigDecimal.ONE;
        BigDecimal subtotal = basePrice.multiply(quantity);
        
        List<PriceBreakdownResponse.AppliedDiscount> discounts = new ArrayList<>();
        List<String> appliedPromotions = new ArrayList<>();
        List<String> appliedRules = new ArrayList<>();
        StringBuilder explanation = new StringBuilder();
        
        // Step 1: Base price
        explanation.append(String.format("Base Price: %s × %s = %s\n", 
            basePrice, quantity, subtotal));
        
        // Step 2: Apply pricing rules (segment-based, volume discounts)
        BigDecimal priceAfterRules = applyPricingRules(
            product, subtotal, request, discounts, appliedRules, explanation);
        
        // Step 3: Apply promotions (by priority)
        BigDecimal priceAfterPromotions = applyPromotions(
            product, priceAfterRules, request, discounts, appliedPromotions, explanation);
        
        // Step 4: Calculate tax
        Integer vatRate = product.getVatRate() != null ? product.getVatRate() : 20;
        BigDecimal taxAmount = BigDecimal.ZERO;
        BigDecimal finalPrice = priceAfterPromotions;
        
        if (request.getIncludeTax() == null || request.getIncludeTax()) {
            taxAmount = priceAfterPromotions.multiply(BigDecimal.valueOf(vatRate))
                .divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP);
            finalPrice = priceAfterPromotions.add(taxAmount);
            
            explanation.append(String.format("Tax (%d%%): %s\n", vatRate, taxAmount));
        }
        
        explanation.append(String.format("Final Price: %s", finalPrice));
        
        return PriceBreakdownResponse.builder()
            .productId(product.getId())
            .productName(product.getName())
            .basePrice(basePrice)
            .quantity(quantity)
            .discounts(discounts)
            .subtotal(priceAfterPromotions)
            .vatRate(vatRate)
            .taxAmount(taxAmount)
            .finalPrice(finalPrice)
            .currency("MAD")
            .appliedPromotions(appliedPromotions)
            .appliedPricingRules(appliedRules)
            .explanation(request.getExplain() != null && request.getExplain() ? 
                explanation.toString() : null)
            .build();
    }
    
    /**
     * Apply pricing rules (segment, volume, demand-based)
     */
    private BigDecimal applyPricingRules(
            Product product,
            BigDecimal currentPrice,
            PriceResolutionRequest request,
            List<PriceBreakdownResponse.AppliedDiscount> discounts,
            List<String> appliedRules,
            StringBuilder explanation) {
        
        BigDecimal adjustedPrice = currentPrice;
        
        // VIP customer segment (example)
        if ("VIP".equalsIgnoreCase(request.getCustomerSegment())) {
            BigDecimal vipDiscount = currentPrice.multiply(BigDecimal.valueOf(0.15));
            adjustedPrice = adjustedPrice.subtract(vipDiscount);
            
            discounts.add(PriceBreakdownResponse.AppliedDiscount.builder()
                .source("Pricing Rule: VIP Customer")
                .type("PERCENTAGE")
                .value(BigDecimal.valueOf(15))
                .discountAmount(vipDiscount)
                .build());
            
            appliedRules.add("VIP_CUSTOMER_15PCT");
            explanation.append(String.format("VIP Discount (15%%): -%s → %s\n", 
                vipDiscount, adjustedPrice));
        }
        
        // Volume discount (example)
        if (request.getQuantity() != null && request.getQuantity().compareTo(BigDecimal.TEN) >= 0) {
            BigDecimal volumeDiscount = adjustedPrice.multiply(BigDecimal.valueOf(0.10));
            adjustedPrice = adjustedPrice.subtract(volumeDiscount);
            
            discounts.add(PriceBreakdownResponse.AppliedDiscount.builder()
                .source("Pricing Rule: Volume Discount (10+ units)")
                .type("PERCENTAGE")
                .value(BigDecimal.valueOf(10))
                .discountAmount(volumeDiscount)
                .build());
            
            appliedRules.add("VOLUME_10_UNITS");
            explanation.append(String.format("Volume Discount (10+ units, 10%%): -%s → %s\n", 
                volumeDiscount, adjustedPrice));
        }
        
        // In full implementation, fetch from pricing_rules table and evaluate
        
        return adjustedPrice;
    }
    
    /**
     * Apply promotions (by priority, handle stackability)
     */
    private BigDecimal applyPromotions(
            Product product,
            BigDecimal currentPrice,
            PriceResolutionRequest request,
            List<PriceBreakdownResponse.AppliedDiscount> discounts,
            List<String> appliedPromotions,
            StringBuilder explanation) {
        
        BigDecimal adjustedPrice = currentPrice;
        
        // Example: Apply promo code if provided
        if (request.getPromoCode() != null && !request.getPromoCode().trim().isEmpty()) {
            String promoCode = request.getPromoCode().trim().toUpperCase();
            
            // Example promo: SUMMER2025 = 20% off
            if ("SUMMER2025".equals(promoCode)) {
                BigDecimal promoDiscount = currentPrice.multiply(BigDecimal.valueOf(0.20));
                adjustedPrice = adjustedPrice.subtract(promoDiscount);
                
                discounts.add(PriceBreakdownResponse.AppliedDiscount.builder()
                    .source("Promotion: SUMMER2025")
                    .type("PERCENTAGE")
                    .value(BigDecimal.valueOf(20))
                    .discountAmount(promoDiscount)
                    .build());
                
                appliedPromotions.add(promoCode);
                explanation.append(String.format("Promo '%s' (20%% off): -%s → %s\n", 
                    promoCode, promoDiscount, adjustedPrice));
            }
        }
        
        // In full implementation:
        // 1. Fetch active promotions for this product
        // 2. Sort by priority
        // 3. Apply non-stackable promotions (highest priority wins)
        // 4. Apply stackable promotions
        
        return adjustedPrice;
    }
    
    /**
     * Simplified price resolution (just base price + tax)
     */
    public BigDecimal getSimplePrice(UUID productId, UUID businessId, BigDecimal quantity) {
        Product product = productRepository.findByIdAndBusinessId(productId, businessId)
            .orElseThrow(() -> new ResourceNotFoundException("Product", productId.toString()));
        
        BigDecimal qty = quantity != null ? quantity : BigDecimal.ONE;
        BigDecimal subtotal = product.getUnitPrice().multiply(qty);
        
        // Add tax
        Integer vatRate = product.getVatRate() != null ? product.getVatRate() : 20;
        BigDecimal taxAmount = subtotal.multiply(BigDecimal.valueOf(vatRate))
            .divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP);
        
        return subtotal.add(taxAmount);
    }
}

