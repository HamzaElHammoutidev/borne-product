package com.bizsecure.portal.module.invoice.domain.valueobject;

import com.fasterxml.jackson.annotation.JsonCreator;
import com.fasterxml.jackson.annotation.JsonProperty;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.HashMap;
import java.util.Map;
import java.util.Objects;

/**
 * VAT Breakdown Value Object
 * 
 * Handles Morocco-specific VAT rates and calculations.
 * Morocco VAT rates: 0% (exempt), 7%, 10%, 14%, 20% (standard)
 * 
 * Immutable value object following DDD principles.
 * 
 * @author BizSecure Engineering Team
 */
public class VatBreakdown {
    
    // Morocco standard VAT rates
    public static final BigDecimal RATE_STANDARD = new BigDecimal("20.00");
    public static final BigDecimal RATE_REDUCED_14 = new BigDecimal("14.00");
    public static final BigDecimal RATE_REDUCED_10 = new BigDecimal("10.00");
    public static final BigDecimal RATE_REDUCED_7 = new BigDecimal("7.00");
    public static final BigDecimal RATE_EXEMPT = BigDecimal.ZERO;
    
    private final Map<BigDecimal, BigDecimal> breakdown; // rate -> amount
    
    private VatBreakdown(Map<BigDecimal, BigDecimal> breakdown) {
        this.breakdown = new HashMap<>(breakdown);
    }
    
    /**
     * Create empty VAT breakdown
     */
    public static VatBreakdown empty() {
        return new VatBreakdown(new HashMap<>());
    }
    
    /**
     * Create VAT breakdown from line items
     */
    public static VatBreakdown fromLineItems(Map<BigDecimal, BigDecimal> vatByRate) {
        Map<BigDecimal, BigDecimal> normalized = new HashMap<>();
        for (Map.Entry<BigDecimal, BigDecimal> entry : vatByRate.entrySet()) {
            BigDecimal rate = entry.getKey().setScale(2, RoundingMode.HALF_UP);
            BigDecimal amount = entry.getValue().setScale(2, RoundingMode.HALF_UP);
            normalized.merge(rate, amount, BigDecimal::add);
        }
        return new VatBreakdown(normalized);
    }
    
    /**
     * JSON deserialization constructor
     */
    @JsonCreator
    public static VatBreakdown fromJson(@JsonProperty("breakdown") Map<String, BigDecimal> jsonBreakdown) {
        Map<BigDecimal, BigDecimal> breakdown = new HashMap<>();
        if (jsonBreakdown != null) {
            for (Map.Entry<String, BigDecimal> entry : jsonBreakdown.entrySet()) {
                BigDecimal rate = new BigDecimal(entry.getKey());
                breakdown.put(rate, entry.getValue());
            }
        }
        return new VatBreakdown(breakdown);
    }
    
    /**
     * Add VAT amount for a specific rate
     */
    public VatBreakdown addAmount(BigDecimal rate, BigDecimal amount) {
        validateRate(rate);
        Map<BigDecimal, BigDecimal> newBreakdown = new HashMap<>(this.breakdown);
        newBreakdown.merge(rate, amount, BigDecimal::add);
        return new VatBreakdown(newBreakdown);
    }
    
    /**
     * Get VAT amount for a specific rate
     */
    public BigDecimal getAmountForRate(BigDecimal rate) {
        return breakdown.getOrDefault(rate, BigDecimal.ZERO);
    }
    
    /**
     * Get total VAT amount across all rates
     */
    public BigDecimal getTotalVat() {
        return breakdown.values().stream()
                .reduce(BigDecimal.ZERO, BigDecimal::add)
                .setScale(2, RoundingMode.HALF_UP);
    }
    
    /**
     * Get breakdown map (rate -> amount)
     */
    @JsonProperty("breakdown")
    public Map<String, BigDecimal> getBreakdownAsJson() {
        Map<String, BigDecimal> jsonBreakdown = new HashMap<>();
        for (Map.Entry<BigDecimal, BigDecimal> entry : breakdown.entrySet()) {
            jsonBreakdown.put(entry.getKey().toString(), entry.getValue());
        }
        return jsonBreakdown;
    }
    
    /**
     * Get breakdown map with BigDecimal keys
     */
    public Map<BigDecimal, BigDecimal> getBreakdown() {
        return new HashMap<>(breakdown);
    }
    
    /**
     * Check if breakdown is empty
     */
    public boolean isEmpty() {
        return breakdown.isEmpty() || getTotalVat().compareTo(BigDecimal.ZERO) == 0;
    }
    
    /**
     * Validate Morocco VAT rate
     */
    private void validateRate(BigDecimal rate) {
        if (rate == null) {
            throw new IllegalArgumentException("VAT rate cannot be null");
        }
        
        BigDecimal normalizedRate = rate.setScale(2, RoundingMode.HALF_UP);
        if (normalizedRate.compareTo(BigDecimal.ZERO) < 0 || normalizedRate.compareTo(new BigDecimal("100")) > 0) {
            throw new IllegalArgumentException("VAT rate must be between 0 and 100");
        }
        
        // Morocco standard rates validation
        if (!isValidMoroccoRate(normalizedRate)) {
            throw new IllegalArgumentException(
                String.format("Invalid Morocco VAT rate: %s. Valid rates are: 0%%, 7%%, 10%%, 14%%, 20%%", rate)
            );
        }
    }
    
    /**
     * Check if rate is valid Morocco VAT rate
     */
    private boolean isValidMoroccoRate(BigDecimal rate) {
        return rate.compareTo(RATE_EXEMPT) == 0 ||
               rate.compareTo(RATE_REDUCED_7) == 0 ||
               rate.compareTo(RATE_REDUCED_10) == 0 ||
               rate.compareTo(RATE_REDUCED_14) == 0 ||
               rate.compareTo(RATE_STANDARD) == 0;
    }
    
    /**
     * Get Morocco standard rate (20%)
     */
    public static BigDecimal getStandardRate() {
        return RATE_STANDARD;
    }
    
    /**
     * Convert to JSON string for database storage
     */
    public String toJsonString() {
        if (breakdown.isEmpty()) {
            return "{}";
        }
        
        StringBuilder json = new StringBuilder("{");
        boolean first = true;
        for (Map.Entry<BigDecimal, BigDecimal> entry : breakdown.entrySet()) {
            if (!first) {
                json.append(",");
            }
            json.append("\"rate_").append(entry.getKey().stripTrailingZeros().toPlainString()).append("\":")
                .append(entry.getValue().toPlainString());
            first = false;
        }
        json.append("}");
        return json.toString();
    }
    
    @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (o == null || getClass() != o.getClass()) return false;
        VatBreakdown that = (VatBreakdown) o;
        return Objects.equals(breakdown, that.breakdown);
    }
    
    @Override
    public int hashCode() {
        return Objects.hash(breakdown);
    }
    
    @Override
    public String toString() {
        return "VatBreakdown{" +
                "totalVat=" + getTotalVat() +
                ", breakdown=" + breakdown +
                '}';
    }
}

