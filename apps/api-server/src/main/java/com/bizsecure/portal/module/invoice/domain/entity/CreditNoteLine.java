package com.bizsecure.portal.module.invoice.domain.entity;

import com.bizsecure.portal.module.invoice.domain.valueobject.Money;

import java.math.BigDecimal;
import java.util.Objects;
import java.util.UUID;

/**
 * Domain entity representing a line item in a credit note
 */
public class CreditNoteLine {
    
    private UUID id;
    private UUID creditNoteId;
    private UUID originalInvoiceItemId;
    private UUID productId;
    private String description;
    private BigDecimal quantity;
    private Money unitPrice;
    private Integer vatRate;
    private Money lineTotal;
    private Money vatAmount;
    private Money totalAmount;
    private Integer sortOrder;
    private String notes;
    private java.time.LocalDateTime createdAt;
    private java.time.LocalDateTime updatedAt;
    
    // Constructors
    public CreditNoteLine() {}
    
    public CreditNoteLine(UUID creditNoteId, UUID originalInvoiceItemId, String description, 
                         BigDecimal quantity, Money unitPrice, Integer vatRate) {
        this.creditNoteId = creditNoteId;
        this.originalInvoiceItemId = originalInvoiceItemId;
        this.description = description;
        this.quantity = quantity;
        this.unitPrice = unitPrice;
        this.vatRate = vatRate;
        this.sortOrder = 0;
        calculateTotals();
    }
    
    /**
     * Calculate line totals based on quantity, unit price, and VAT rate
     */
    public void calculateTotals() {
        if (quantity == null || unitPrice == null) {
            this.lineTotal = Money.zero();
            this.vatAmount = Money.zero();
            this.totalAmount = Money.zero();
            return;
        }
        
        // Calculate line total (quantity * unit price)
        this.lineTotal = unitPrice.multiply(quantity);
        
        // Calculate VAT amount
        if (vatRate != null && vatRate > 0) {
            this.vatAmount = lineTotal.multiply(BigDecimal.valueOf(vatRate)).divide(BigDecimal.valueOf(100));
        } else {
            this.vatAmount = Money.zero();
        }
        
        // Calculate total amount (line total + VAT)
        this.totalAmount = lineTotal.add(vatAmount);
    }
    
    /**
     * Update quantity and recalculate totals
     */
    public void updateQuantity(BigDecimal newQuantity) {
        if (newQuantity == null || newQuantity.compareTo(BigDecimal.ZERO) <= 0) {
            throw new IllegalArgumentException("Quantity must be greater than zero");
        }
        this.quantity = newQuantity;
        calculateTotals();
    }
    
    /**
     * Update unit price and recalculate totals
     */
    public void updateUnitPrice(Money newUnitPrice) {
        if (newUnitPrice == null) {
            throw new IllegalArgumentException("Unit price cannot be null");
        }
        this.unitPrice = newUnitPrice;
        calculateTotals();
    }
    
    /**
     * Update VAT rate and recalculate totals
     */
    public void updateVatRate(Integer newVatRate) {
        if (newVatRate == null || newVatRate < 0) {
            throw new IllegalArgumentException("VAT rate must be non-negative");
        }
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
               unitPrice != null && unitPrice.getAmount().compareTo(BigDecimal.ZERO) >= 0 &&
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
        return unitPrice.getAmount().setScale(2, java.math.RoundingMode.HALF_UP).toString();
    }
    
    /**
     * Get formatted line total string
     */
    public String getFormattedLineTotal() {
        if (lineTotal == null) return "0.00";
        return lineTotal.getAmount().setScale(2, java.math.RoundingMode.HALF_UP).toString();
    }
    
    /**
     * Get formatted VAT amount string
     */
    public String getFormattedVatAmount() {
        if (vatAmount == null) return "0.00";
        return vatAmount.getAmount().setScale(2, java.math.RoundingMode.HALF_UP).toString();
    }
    
    /**
     * Get formatted total amount string
     */
    public String getFormattedTotalAmount() {
        if (totalAmount == null) return "0.00";
        return totalAmount.getAmount().setScale(2, java.math.RoundingMode.HALF_UP).toString();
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
    
    // Getters and Setters
    public UUID getId() {
        return id;
    }
    
    public void setId(UUID id) {
        this.id = id;
    }
    
    public UUID getCreditNoteId() {
        return creditNoteId;
    }
    
    public void setCreditNoteId(UUID creditNoteId) {
        this.creditNoteId = creditNoteId;
    }
    
    public UUID getOriginalInvoiceItemId() {
        return originalInvoiceItemId;
    }
    
    public void setOriginalInvoiceItemId(UUID originalInvoiceItemId) {
        this.originalInvoiceItemId = originalInvoiceItemId;
    }
    
    public UUID getProductId() {
        return productId;
    }
    
    public void setProductId(UUID productId) {
        this.productId = productId;
    }
    
    public String getDescription() {
        return description;
    }
    
    public void setDescription(String description) {
        this.description = description;
    }
    
    public BigDecimal getQuantity() {
        return quantity;
    }
    
    public void setQuantity(BigDecimal quantity) {
        this.quantity = quantity;
    }
    
    public Money getUnitPrice() {
        return unitPrice;
    }
    
    public void setUnitPrice(Money unitPrice) {
        this.unitPrice = unitPrice;
    }
    
    public Integer getVatRate() {
        return vatRate;
    }
    
    public void setVatRate(Integer vatRate) {
        this.vatRate = vatRate;
    }
    
    public Money getLineTotal() {
        return lineTotal;
    }
    
    public void setLineTotal(Money lineTotal) {
        this.lineTotal = lineTotal;
    }
    
    public Money getVatAmount() {
        return vatAmount;
    }
    
    public void setVatAmount(Money vatAmount) {
        this.vatAmount = vatAmount;
    }
    
    public Money getTotalAmount() {
        return totalAmount;
    }
    
    public void setTotalAmount(Money totalAmount) {
        this.totalAmount = totalAmount;
    }
    
    public Integer getSortOrder() {
        return sortOrder;
    }
    
    public void setSortOrder(Integer sortOrder) {
        this.sortOrder = sortOrder;
    }
    
    public String getNotes() {
        return notes;
    }
    
    public void setNotes(String notes) {
        this.notes = notes;
    }
    
    public java.time.LocalDateTime getCreatedAt() {
        return createdAt;
    }
    
    public void setCreatedAt(java.time.LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }
    
    public java.time.LocalDateTime getUpdatedAt() {
        return updatedAt;
    }
    
    public void setUpdatedAt(java.time.LocalDateTime updatedAt) {
        this.updatedAt = updatedAt;
    }
    
    @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (o == null || getClass() != o.getClass()) return false;
        CreditNoteLine that = (CreditNoteLine) o;
        return Objects.equals(id, that.id);
    }
    
    @Override
    public int hashCode() {
        return Objects.hash(id);
    }
    
    @Override
    public String toString() {
        return "CreditNoteLine{" +
                "id=" + id +
                ", description='" + description + '\'' +
                ", quantity=" + quantity +
                ", unitPrice=" + unitPrice +
                ", totalAmount=" + totalAmount +
                '}';
    }
}
