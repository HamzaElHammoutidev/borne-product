package com.bizsecure.portal.module.quote.application.service;

import com.bizsecure.portal.module.catalog.application.port.secondary.ProductRepositoryPort;
import com.bizsecure.portal.module.catalog.domain.entity.Product;
import com.bizsecure.portal.module.business.application.service.BusinessSettingsLookupService;
import com.bizsecure.portal.module.quote.domain.entity.Quote;
import com.bizsecure.portal.module.quote.domain.entity.QuoteItem;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.UUID;

/**
 * Quote Pricing Service
 * Enterprise-grade deterministic pricing calculation engine
 * 
 * Calculation Order:
 * 1. Base price from product catalog
 * 2. Apply line-item discounts
 * 3. Calculate subtotal
 * 4. Apply quote-level discount
 * 5. Calculate VAT per line (respecting product vatRate)
 * 6. Sum totals
 * 
 * All calculations are deterministic and auditable for compliance
 * 
 * @author BizSecure Engineering Team
 * @version 1.0
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class QuotePricingService {
    
    private final ProductRepositoryPort productRepository;
    private final BusinessSettingsLookupService businessSettingsLookup;
    
    private static final int SCALE = 2;
    private static final RoundingMode ROUNDING_MODE = RoundingMode.HALF_UP;
    
    /**
     * Calculate complete quote pricing with all line items
     * Deterministic calculation following enterprise business rules
     * 
     * @param quote The quote to calculate pricing for
     * @return The quote with updated totals
     */
    public Quote calculateQuotePricing(Quote quote) {
        log.debug("Calculating pricing for quote: {}", quote.getId());
        
        if (quote.getItems() == null || quote.getItems().isEmpty()) {
            log.warn("Quote {} has no items, setting totals to zero", quote.getId());
            quote.setSubtotal(BigDecimal.ZERO);
            quote.setTotalVat(BigDecimal.ZERO);
            quote.setTotalAmount(BigDecimal.ZERO);
            return quote;
        }
        
        // Step 1 & 2: Calculate line totals (base price + line discounts)
        for (QuoteItem item : quote.getItems()) {
            item.calculateLineTotal();
        }
        
        // Step 3: Calculate subtotal (sum of all line totals)
        BigDecimal subtotal = quote.getItems().stream()
            .map(QuoteItem::getLineTotal)
            .reduce(BigDecimal.ZERO, BigDecimal::add)
            .setScale(SCALE, ROUNDING_MODE);
        
        // Step 4: Apply quote-level discount
        BigDecimal discountedSubtotal = applyQuoteLevelDiscount(
            subtotal, 
            quote.getDiscountPercentage(), 
            quote.getDiscountAmount()
        );
        
        // Step 5: Calculate VAT per line
        BigDecimal totalVat = quote.getItems().stream()
            .map(item -> calculateItemVat(item, discountedSubtotal, subtotal))
            .reduce(BigDecimal.ZERO, BigDecimal::add)
            .setScale(SCALE, ROUNDING_MODE);
        
        // Step 6: Calculate final total
        BigDecimal totalAmount = discountedSubtotal.add(totalVat)
            .setScale(SCALE, ROUNDING_MODE);
        
        // Update quote totals
        quote.setSubtotal(discountedSubtotal);
        quote.setTotalVat(totalVat);
        quote.setTotalAmount(totalAmount);
        
        log.debug("Quote pricing calculated - Subtotal: {}, VAT: {}, Total: {}", 
            discountedSubtotal, totalVat, totalAmount);
        
        return quote;
    }
    
    /**
     * Calculate pricing for a single quote item with product lookup
     * 
     * @param item The quote item
     * @param businessId The business ID for product lookup
     * @return The item with calculated totals
     */
    public QuoteItem calculateItemPricing(QuoteItem item, UUID businessId) {
        log.debug("Calculating pricing for quote item: {}", item.getId());
        
        // If product is linked, fetch current pricing
        if (item.getProductId() != null) {
            Product product = productRepository.findByIdAndBusinessId(item.getProductId(), businessId)
                .orElse(null);
            
            if (product != null) {
                log.debug("Loaded product {} for pricing", product.getId());
                
                // Use product price if item price not set or zero
                if (item.getUnitPrice() == null || item.getUnitPrice().compareTo(BigDecimal.ZERO) == 0) {
                    item.setUnitPrice(product.getUnitPrice());
                    log.debug("Applied product price: {}", product.getUnitPrice());
                }
                
                // Use product VAT rate if not set
                if (item.getVatRate() == null || item.getVatRate() == 0) {
                    item.setVatRate(product.getVatRate() != null ? product.getVatRate() : 20);
                    log.debug("Applied product VAT rate: {}", item.getVatRate());
                }
            }
        }
        
        // Use default VAT rate from business settings if still not set
        if (item.getVatRate() == null || item.getVatRate() == 0) {
            int defaultVatRate = businessSettingsLookup.getDefaultVatRate(businessId, 20);
            log.debug("Applied default VAT rate: {}%", defaultVatRate);
            item.setVatRate(defaultVatRate);
        }
        
        // Calculate line total with discounts
        item.calculateLineTotal();
        
        log.debug("Item pricing calculated - Line total: {}, VAT: {}", 
            item.getLineTotal(), item.getVatAmount());
        
        return item;
    }
    
    /**
     * Apply quote-level discount to subtotal
     * Supports both percentage and fixed amount discounts
     */
    private BigDecimal applyQuoteLevelDiscount(
            BigDecimal subtotal, 
            BigDecimal discountPercentage, 
            BigDecimal discountAmount) {
        
        if (subtotal == null || subtotal.compareTo(BigDecimal.ZERO) == 0) {
            return BigDecimal.ZERO;
        }
        
        BigDecimal totalDiscount = BigDecimal.ZERO;
        
        // Apply percentage discount
        if (discountPercentage != null && discountPercentage.compareTo(BigDecimal.ZERO) > 0) {
            BigDecimal percentageDiscount = subtotal
                .multiply(discountPercentage)
                .divide(BigDecimal.valueOf(100), SCALE, ROUNDING_MODE);
            totalDiscount = totalDiscount.add(percentageDiscount);
            log.debug("Applied percentage discount: {}% = {}", discountPercentage, percentageDiscount);
        }
        
        // Apply fixed amount discount
        if (discountAmount != null && discountAmount.compareTo(BigDecimal.ZERO) > 0) {
            totalDiscount = totalDiscount.add(discountAmount);
            log.debug("Applied fixed discount: {}", discountAmount);
        }
        
        // Ensure discount doesn't exceed subtotal
        BigDecimal result = subtotal.subtract(totalDiscount).max(BigDecimal.ZERO);
        
        log.debug("Quote-level discount applied: subtotal {} -> {}", subtotal, result);
        
        return result;
    }
    
    /**
     * Calculate VAT for individual item
     * Proportionally adjusts VAT if quote-level discount is applied
     */
    private BigDecimal calculateItemVat(
            QuoteItem item, 
            BigDecimal discountedSubtotal, 
            BigDecimal originalSubtotal) {
        
        if (item.getLineTotal() == null || item.getLineTotal().compareTo(BigDecimal.ZERO) == 0) {
            return BigDecimal.ZERO;
        }
        
        // Calculate proportional line total after quote discount
        BigDecimal proportionalLineTotal = item.getLineTotal();
        
        if (originalSubtotal.compareTo(BigDecimal.ZERO) > 0 && 
            !discountedSubtotal.equals(originalSubtotal)) {
            // Proportionally adjust line total based on quote discount
            BigDecimal ratio = discountedSubtotal.divide(originalSubtotal, 4, ROUNDING_MODE);
            proportionalLineTotal = item.getLineTotal().multiply(ratio);
        }
        
        // Calculate VAT on proportional line total
        Integer vatRate = item.getVatRate() != null ? item.getVatRate() : 20;
        BigDecimal vat = proportionalLineTotal
            .multiply(BigDecimal.valueOf(vatRate))
            .divide(BigDecimal.valueOf(100), SCALE, ROUNDING_MODE);
        
        return vat;
    }
    
    /**
     * Validate pricing consistency
     * Ensures all calculations are correct and totals match
     * 
     * @param quote The quote to validate
     * @return true if pricing is consistent
     */
    public boolean validatePricingConsistency(Quote quote) {
        if (quote.getItems() == null || quote.getItems().isEmpty()) {
            return quote.getSubtotal().compareTo(BigDecimal.ZERO) == 0 &&
                   quote.getTotalVat().compareTo(BigDecimal.ZERO) == 0 &&
                   quote.getTotalAmount().compareTo(BigDecimal.ZERO) == 0;
        }
        
        // Recalculate and compare
        BigDecimal calculatedSubtotal = quote.getItems().stream()
            .map(QuoteItem::getLineTotal)
            .reduce(BigDecimal.ZERO, BigDecimal::add)
            .setScale(SCALE, ROUNDING_MODE);
        
        calculatedSubtotal = applyQuoteLevelDiscount(
            calculatedSubtotal,
            quote.getDiscountPercentage(),
            quote.getDiscountAmount()
        );
        
        BigDecimal calculatedVat = quote.getItems().stream()
            .map(QuoteItem::getVatAmount)
            .reduce(BigDecimal.ZERO, BigDecimal::add)
            .setScale(SCALE, ROUNDING_MODE);
        
        BigDecimal calculatedTotal = calculatedSubtotal.add(calculatedVat)
            .setScale(SCALE, ROUNDING_MODE);
        
        boolean isConsistent = 
            quote.getSubtotal().setScale(SCALE, ROUNDING_MODE).equals(calculatedSubtotal) &&
            quote.getTotalVat().setScale(SCALE, ROUNDING_MODE).equals(calculatedVat) &&
            quote.getTotalAmount().setScale(SCALE, ROUNDING_MODE).equals(calculatedTotal);
        
        if (!isConsistent) {
            log.warn("Pricing inconsistency detected for quote {}: " +
                    "stored(sub={}, vat={}, total={}) vs " +
                    "calculated(sub={}, vat={}, total={})",
                quote.getId(),
                quote.getSubtotal(), quote.getTotalVat(), quote.getTotalAmount(),
                calculatedSubtotal, calculatedVat, calculatedTotal);
        }
        
        return isConsistent;
    }
    
    /**
     * Get pricing breakdown for display/debugging
     */
    public String getPricingBreakdown(Quote quote) {
        StringBuilder breakdown = new StringBuilder();
        breakdown.append(String.format("Quote %s Pricing Breakdown:\n", quote.getQuoteNumber()));
        breakdown.append("----------------------------------------\n");
        
        if (quote.getItems() != null) {
            for (QuoteItem item : quote.getItems()) {
                breakdown.append(String.format("  %s: %s × %s = %s\n",
                    item.getDescription(),
                    item.getFormattedQuantity(),
                    item.getFormattedUnitPrice(),
                    item.getFormattedLineTotal()));
                
                if (item.getDiscountPercentage() != null && 
                    item.getDiscountPercentage().compareTo(BigDecimal.ZERO) > 0) {
                    breakdown.append(String.format("    Discount: %s%%\n", 
                        item.getDiscountPercentage()));
                }
            }
        }
        
        breakdown.append("----------------------------------------\n");
        breakdown.append(String.format("Subtotal: %s\n", quote.getSubtotal()));
        
        if (quote.getDiscountPercentage() != null && 
            quote.getDiscountPercentage().compareTo(BigDecimal.ZERO) > 0) {
            breakdown.append(String.format("Quote Discount: %s%%\n", 
                quote.getDiscountPercentage()));
        }
        if (quote.getDiscountAmount() != null && 
            quote.getDiscountAmount().compareTo(BigDecimal.ZERO) > 0) {
            breakdown.append(String.format("Quote Discount: %s\n", 
                quote.getDiscountAmount()));
        }
        
        breakdown.append(String.format("VAT: %s\n", quote.getTotalVat()));
        breakdown.append(String.format("Total: %s %s\n", 
            quote.getTotalAmount(), quote.getCurrency()));
        
        return breakdown.toString();
    }
}


