package com.bizsecure.portal.module.invoice.infrastructure.persistence.entity;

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

@Entity
@Table(name = "credit_note_lines")
@Data
@EqualsAndHashCode(callSuper = true)
public class CreditNoteLineEntity extends BaseEntity {

    @Column(name = "credit_note_id", nullable = false)
    private UUID creditNoteId;

    @Column(name = "original_invoice_item_id", nullable = false)
    private UUID originalInvoiceItemId;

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

    @NotNull(message = "VAT amount is required")
    @Column(name = "vat_amount", nullable = false, precision = 15, scale = 2)
    private BigDecimal vatAmount = BigDecimal.ZERO;

    @NotNull(message = "Total amount is required")
    @Column(name = "total_amount", nullable = false, precision = 15, scale = 2)
    private BigDecimal totalAmount = BigDecimal.ZERO;

    @Min(value = 0, message = "Sort order must be at least 0")
    @Column(name = "sort_order", nullable = false)
    private Integer sortOrder = 0;

    @Size(max = 1000, message = "Notes cannot exceed 1000 characters")
    @Column(name = "notes", length = 1000)
    private String notes;

    // Relationships
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "credit_note_id", insertable = false, updatable = false)
    private CreditNoteEntity creditNote;

    // Constructors
    public CreditNoteLineEntity() {}

    public CreditNoteLineEntity(UUID creditNoteId, UUID originalInvoiceItemId, String description, 
                               BigDecimal quantity, BigDecimal unitPrice, Integer vatRate) {
        this.creditNoteId = creditNoteId;
        this.originalInvoiceItemId = originalInvoiceItemId;
        this.description = description;
        this.quantity = quantity;
        this.unitPrice = unitPrice;
        this.vatRate = vatRate;
        calculateTotals();
    }

    // Business methods
    /**
     * Calculate line totals based on quantity, unit price, and VAT rate
     */
    public void calculateTotals() {
        if (quantity != null && unitPrice != null) {
            lineTotal = quantity.multiply(unitPrice);
            
            if (vatRate != null && vatRate > 0) {
                vatAmount = lineTotal.multiply(BigDecimal.valueOf(vatRate)).divide(BigDecimal.valueOf(100));
            } else {
                vatAmount = BigDecimal.ZERO;
            }
            
            totalAmount = lineTotal.add(vatAmount);
        }
    }

    /**
     * Update quantity and recalculate totals
     */
    public void updateQuantity(BigDecimal newQuantity) {
        this.quantity = newQuantity;
        calculateTotals();
    }

    /**
     * Update unit price and recalculate totals
     */
    public void updateUnitPrice(BigDecimal newUnitPrice) {
        this.unitPrice = newUnitPrice;
        calculateTotals();
    }

    /**
     * Update VAT rate and recalculate totals
     */
    public void updateVatRate(Integer newVatRate) {
        this.vatRate = newVatRate;
        calculateTotals();
    }

    /**
     * Check if this line item has a product reference
     */
    public boolean hasProduct() {
        return productId != null;
    }

    /**
     * Check if this line item is valid
     */
    public boolean isValid() {
        return description != null && !description.trim().isEmpty() &&
               quantity != null && quantity.compareTo(BigDecimal.ZERO) > 0 &&
               unitPrice != null && unitPrice.compareTo(BigDecimal.ZERO) >= 0 &&
               vatRate != null && vatRate >= 0;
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
        if (vatAmount == null) return "0.00";
        return vatAmount.setScale(2, java.math.RoundingMode.HALF_UP).toString();
    }

    /**
     * Get formatted total amount string
     */
    public String getFormattedTotalAmount() {
        if (totalAmount == null) return "0.00";
        return totalAmount.setScale(2, java.math.RoundingMode.HALF_UP).toString();
    }

    /**
     * Get item summary for display
     */
    public String getItemSummary() {
        return String.format("%s - %s @ %s", 
            description, 
            getFormattedQuantity(), 
            getFormattedUnitPrice());
    }
}
