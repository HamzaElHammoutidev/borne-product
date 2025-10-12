package com.bizsecure.portal.module.quote.domain.entity;

import com.bizsecure.portal.entity.BaseEntity;
import jakarta.persistence.*;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Data;
import lombok.EqualsAndHashCode;

import java.math.BigDecimal;
import java.util.UUID;

/**
 * QuoteItem entity representing a line item in a quote
 * Follows Clean Architecture principles with domain-driven design
 */
@Entity
@Table(name = "quote_items")
@Data
@EqualsAndHashCode(callSuper = true)
public class QuoteItem extends BaseEntity {

    @Column(name = "quote_id", nullable = false)
    private UUID quoteId;

    @Column(name = "product_id")
    private UUID productId;

    @NotBlank(message = "Description is required")
    @Size(max = 500, message = "Description cannot exceed 500 characters")
    @Column(name = "description", nullable = false, length = 500)
    private String description;

    @NotNull(message = "Quantity is required")
    @DecimalMin(value = "0.001", message = "Quantity must be greater than 0")
    @Column(name = "quantity", nullable = false, precision = 10, scale = 3)
    private BigDecimal quantity = BigDecimal.ONE;

    @NotNull(message = "Unit price is required")
    @DecimalMin(value = "0.0", message = "Unit price must be at least 0")
    @Column(name = "unit_price", nullable = false, precision = 10, scale = 2)
    private BigDecimal unitPrice = BigDecimal.ZERO;

    @Min(value = 0, message = "VAT rate must be at least 0")
    @Column(name = "vat_rate", nullable = false)
    private Integer vatRate = 20;

    @NotNull(message = "Line total is required")
    @Column(name = "line_total", nullable = false, precision = 15, scale = 2)
    private BigDecimal lineTotal = BigDecimal.ZERO;

    // Discount fields
    @Column(name = "discount_amount", precision = 10, scale = 2)
    private BigDecimal discountAmount = BigDecimal.ZERO;

    @Column(name = "discount_percentage", precision = 5, scale = 2)
    private BigDecimal discountPercentage = BigDecimal.ZERO;

    @Min(value = 0, message = "Sort order must be at least 0")
    @Column(name = "sort_order", nullable = false)
    private Integer sortOrder = 0;

    @Size(max = 200, message = "Unit cannot exceed 200 characters")
    @Column(name = "unit", length = 200)
    private String unit;

    @Size(max = 1000, message = "Notes cannot exceed 1000 characters")
    @Column(name = "notes", length = 1000)
    private String notes;

    // Relationships
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "quote_id", insertable = false, updatable = false)
    private Quote quote;

    // Constructors
    public QuoteItem() {}

    public QuoteItem(UUID quoteId, String description, BigDecimal quantity, BigDecimal unitPrice) {
        this.quoteId = quoteId;
        this.description = description;
        this.quantity = quantity;
        this.unitPrice = unitPrice;
        calculateLineTotal();
    }

    public QuoteItem(UUID quoteId, UUID productId, String description, BigDecimal quantity, BigDecimal unitPrice, Integer vatRate) {
        this.quoteId = quoteId;
        this.productId = productId;
        this.description = description;
        this.quantity = quantity;
        this.unitPrice = unitPrice;
        this.vatRate = vatRate;
        calculateLineTotal();
    }

    // Business methods
    /**
     * Calculate line total based on quantity, unit price, and discounts
     * Enterprise pricing calculation with discount support
     */
    public void calculateLineTotal() {
        if (quantity != null && unitPrice != null) {
            BigDecimal gross = quantity.multiply(unitPrice);
            
            // Apply discounts
            BigDecimal totalDiscount = BigDecimal.ZERO;
            
            // Apply percentage discount
            if (discountPercentage != null && discountPercentage.compareTo(BigDecimal.ZERO) > 0) {
                totalDiscount = totalDiscount.add(
                    gross.multiply(discountPercentage).divide(BigDecimal.valueOf(100), 2, java.math.RoundingMode.HALF_UP)
                );
            }
            
            // Apply fixed amount discount
            if (discountAmount != null && discountAmount.compareTo(BigDecimal.ZERO) > 0) {
                totalDiscount = totalDiscount.add(discountAmount);
            }
            
            // Calculate final line total
            lineTotal = gross.subtract(totalDiscount).max(BigDecimal.ZERO);
        }
    }

    /**
     * Apply discount to line item
     */
    public void applyDiscount(BigDecimal percentage, BigDecimal amount) {
        this.discountPercentage = percentage != null ? percentage : BigDecimal.ZERO;
        this.discountAmount = amount != null ? amount : BigDecimal.ZERO;
        calculateLineTotal();
    }

    /**
     * Get total discount amount
     */
    public BigDecimal getTotalDiscountAmount() {
        if (quantity == null || unitPrice == null) {
            return BigDecimal.ZERO;
        }
        
        BigDecimal gross = quantity.multiply(unitPrice);
        BigDecimal totalDiscount = BigDecimal.ZERO;
        
        if (discountPercentage != null && discountPercentage.compareTo(BigDecimal.ZERO) > 0) {
            totalDiscount = totalDiscount.add(
                gross.multiply(discountPercentage).divide(BigDecimal.valueOf(100), 2, java.math.RoundingMode.HALF_UP)
            );
        }
        
        if (discountAmount != null && discountAmount.compareTo(BigDecimal.ZERO) > 0) {
            totalDiscount = totalDiscount.add(discountAmount);
        }
        
        return totalDiscount;
    }

    /**
     * Calculate VAT amount for this line item
     */
    public BigDecimal getVatAmount() {
        if (lineTotal != null && vatRate != null) {
            return lineTotal.multiply(BigDecimal.valueOf(vatRate)).divide(BigDecimal.valueOf(100));
        }
        return BigDecimal.ZERO;
    }

    /**
     * Calculate total amount including VAT
     */
    public BigDecimal getTotalAmount() {
        return lineTotal.add(getVatAmount());
    }

    /**
     * Update quantity and recalculate totals
     */
    public void updateQuantity(BigDecimal newQuantity) {
        this.quantity = newQuantity;
        calculateLineTotal();
    }

    /**
     * Update unit price and recalculate totals
     */
    public void updateUnitPrice(BigDecimal newUnitPrice) {
        this.unitPrice = newUnitPrice;
        calculateLineTotal();
    }

    /**
     * Update VAT rate
     */
    public void updateVatRate(Integer newVatRate) {
        this.vatRate = newVatRate;
    }

    /**
     * Check if this item has a product reference
     */
    public boolean hasProduct() {
        return productId != null;
    }

    /**
     * Get formatted quantity string
     */
    public String getFormattedQuantity() {
        if (quantity == null) return "0";
        return quantity.stripTrailingZeros().toPlainString();
    }

    /**
     * Get formatted unit price string
     */
    public String getFormattedUnitPrice() {
        if (unitPrice == null) return "0.00";
        return unitPrice.setScale(2, java.math.RoundingMode.HALF_UP).toString();
    }

    /**
     * Get formatted line total string
     */
    public String getFormattedLineTotal() {
        if (lineTotal == null) return "0.00";
        return lineTotal.setScale(2, java.math.RoundingMode.HALF_UP).toString();
    }

    /**
     * Get formatted VAT amount string
     */
    public String getFormattedVatAmount() {
        BigDecimal vatAmount = getVatAmount();
        return vatAmount.setScale(2, java.math.RoundingMode.HALF_UP).toString();
    }

    /**
     * Get formatted total amount string
     */
    public String getFormattedTotalAmount() {
        BigDecimal totalAmount = getTotalAmount();
        return totalAmount.setScale(2, java.math.RoundingMode.HALF_UP).toString();
    }

    /**
     * Check if this item is valid
     */
    public boolean isValid() {
        return description != null && !description.trim().isEmpty() &&
               quantity != null && quantity.compareTo(BigDecimal.ZERO) > 0 &&
               unitPrice != null && unitPrice.compareTo(BigDecimal.ZERO) >= 0 &&
               vatRate != null && vatRate >= 0;
    }

    /**
     * Get item summary for display
     */
    public String getItemSummary() {
        return String.format("%s - %s %s @ %s", 
            description, 
            getFormattedQuantity(), 
            unit != null ? unit : "unit", 
            getFormattedUnitPrice());
    }
}
