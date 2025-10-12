package com.bizsecure.portal.module.catalog.domain.valueobject;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.Objects;

/**
 * Price Value Object
 * Immutable representation of a monetary amount with currency
 */
public class Price {
    private final BigDecimal amount;
    private final String currency;
    private final Integer vatRate;
    
    public Price(BigDecimal amount, String currency, Integer vatRate) {
        if (amount == null) {
            throw new IllegalArgumentException("Amount cannot be null");
        }
        if (amount.compareTo(BigDecimal.ZERO) < 0) {
            throw new IllegalArgumentException("Amount cannot be negative");
        }
        if (currency == null || currency.trim().isEmpty()) {
            throw new IllegalArgumentException("Currency cannot be null or empty");
        }
        if (vatRate != null && (vatRate < 0 || vatRate > 100)) {
            throw new IllegalArgumentException("VAT rate must be between 0 and 100");
        }
        
        this.amount = amount.setScale(2, RoundingMode.HALF_UP);
        this.currency = currency.trim().toUpperCase();
        this.vatRate = vatRate;
    }
    
    /**
     * Create a price with default currency (MAD) and VAT rate (20%)
     */
    public static Price of(BigDecimal amount) {
        return new Price(amount, "MAD", 20);
    }
    
    /**
     * Create a price with specified currency and default VAT rate (20%)
     */
    public static Price of(BigDecimal amount, String currency) {
        return new Price(amount, currency, 20);
    }
    
    /**
     * Calculate price with VAT included
     */
    public BigDecimal getAmountWithVat() {
        if (vatRate == null || vatRate == 0) {
            return amount;
        }
        BigDecimal vatMultiplier = BigDecimal.ONE.add(
            BigDecimal.valueOf(vatRate).divide(BigDecimal.valueOf(100), 4, RoundingMode.HALF_UP)
        );
        return amount.multiply(vatMultiplier).setScale(2, RoundingMode.HALF_UP);
    }
    
    /**
     * Calculate VAT amount
     */
    public BigDecimal getVatAmount() {
        if (vatRate == null || vatRate == 0) {
            return BigDecimal.ZERO;
        }
        return getAmountWithVat().subtract(amount);
    }
    
    /**
     * Add another price
     */
    public Price add(Price other) {
        if (!this.currency.equals(other.currency)) {
            throw new IllegalArgumentException("Cannot add prices with different currencies");
        }
        return new Price(
            this.amount.add(other.amount),
            this.currency,
            this.vatRate
        );
    }
    
    /**
     * Subtract another price
     */
    public Price subtract(Price other) {
        if (!this.currency.equals(other.currency)) {
            throw new IllegalArgumentException("Cannot subtract prices with different currencies");
        }
        BigDecimal result = this.amount.subtract(other.amount);
        if (result.compareTo(BigDecimal.ZERO) < 0) {
            throw new IllegalArgumentException("Subtraction would result in negative price");
        }
        return new Price(result, this.currency, this.vatRate);
    }
    
    /**
     * Multiply by quantity
     */
    public Price multiply(BigDecimal quantity) {
        if (quantity.compareTo(BigDecimal.ZERO) < 0) {
            throw new IllegalArgumentException("Quantity cannot be negative");
        }
        return new Price(
            this.amount.multiply(quantity),
            this.currency,
            this.vatRate
        );
    }
    
    /**
     * Apply percentage discount
     */
    public Price applyDiscount(BigDecimal discountPercentage) {
        if (discountPercentage.compareTo(BigDecimal.ZERO) < 0 || 
            discountPercentage.compareTo(BigDecimal.valueOf(100)) > 0) {
            throw new IllegalArgumentException("Discount percentage must be between 0 and 100");
        }
        
        BigDecimal discountMultiplier = BigDecimal.ONE.subtract(
            discountPercentage.divide(BigDecimal.valueOf(100), 4, RoundingMode.HALF_UP)
        );
        return new Price(
            this.amount.multiply(discountMultiplier).setScale(2, RoundingMode.HALF_UP),
            this.currency,
            this.vatRate
        );
    }
    
    /**
     * Apply fixed discount amount
     */
    public Price applyFixedDiscount(BigDecimal discountAmount) {
        if (discountAmount.compareTo(BigDecimal.ZERO) < 0) {
            throw new IllegalArgumentException("Discount amount cannot be negative");
        }
        if (discountAmount.compareTo(this.amount) > 0) {
            throw new IllegalArgumentException("Discount amount cannot exceed price");
        }
        return new Price(
            this.amount.subtract(discountAmount),
            this.currency,
            this.vatRate
        );
    }
    
    public BigDecimal getAmount() {
        return amount;
    }
    
    public String getCurrency() {
        return currency;
    }
    
    public Integer getVatRate() {
        return vatRate;
    }
    
    @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (o == null || getClass() != o.getClass()) return false;
        Price price = (Price) o;
        return Objects.equals(amount, price.amount) &&
                Objects.equals(currency, price.currency) &&
                Objects.equals(vatRate, price.vatRate);
    }
    
    @Override
    public int hashCode() {
        return Objects.hash(amount, currency, vatRate);
    }
    
    @Override
    public String toString() {
        return String.format("%s %s (VAT: %d%%)", amount, currency, vatRate != null ? vatRate : 0);
    }
}

