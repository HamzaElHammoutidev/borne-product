package com.bizsecure.portal.module.invoice.application.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;

/**
 * DTO for credit note line response data.
 */
public class CreditNoteLineResponse {

    private UUID id;
    private UUID creditNoteId;
    private UUID originalInvoiceItemId;
    private UUID productId;
    private String description;
    private BigDecimal quantity;
    private BigDecimal unitPrice;
    private Integer vatRate;
    private BigDecimal lineTotal;
    private BigDecimal vatAmount;
    private BigDecimal totalAmount;
    private Integer sortOrder;
    private String notes;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    // Constructors
    public CreditNoteLineResponse() {}

    public CreditNoteLineResponse(UUID id, UUID creditNoteId, String description, BigDecimal quantity,
                                BigDecimal unitPrice, Integer vatRate, BigDecimal lineTotal) {
        this.id = id;
        this.creditNoteId = creditNoteId;
        this.description = description;
        this.quantity = quantity;
        this.unitPrice = unitPrice;
        this.vatRate = vatRate;
        this.lineTotal = lineTotal;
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

    public BigDecimal getUnitPrice() {
        return unitPrice;
    }

    public void setUnitPrice(BigDecimal unitPrice) {
        this.unitPrice = unitPrice;
    }

    public Integer getVatRate() {
        return vatRate;
    }

    public void setVatRate(Integer vatRate) {
        this.vatRate = vatRate;
    }

    public BigDecimal getLineTotal() {
        return lineTotal;
    }

    public void setLineTotal(BigDecimal lineTotal) {
        this.lineTotal = lineTotal;
    }

    public BigDecimal getVatAmount() {
        return vatAmount;
    }

    public void setVatAmount(BigDecimal vatAmount) {
        this.vatAmount = vatAmount;
    }

    public BigDecimal getTotalAmount() {
        return totalAmount;
    }

    public void setTotalAmount(BigDecimal totalAmount) {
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

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }

    public LocalDateTime getUpdatedAt() {
        return updatedAt;
    }

    public void setUpdatedAt(LocalDateTime updatedAt) {
        this.updatedAt = updatedAt;
    }

    // Helper methods
    public double getQuantityAsDouble() {
        return quantity != null ? quantity.doubleValue() : 0.0;
    }

    public double getUnitPriceAsDouble() {
        return unitPrice != null ? unitPrice.doubleValue() : 0.0;
    }

    public double getLineTotalAsDouble() {
        return lineTotal != null ? lineTotal.doubleValue() : 0.0;
    }

    public double getVatAmountAsDouble() {
        return vatAmount != null ? vatAmount.doubleValue() : 0.0;
    }

    public double getTotalAmountAsDouble() {
        return totalAmount != null ? totalAmount.doubleValue() : 0.0;
    }

    public String getFormattedQuantity() {
        return quantity != null ? quantity.stripTrailingZeros().toPlainString() : "0";
    }

    public String getFormattedUnitPrice() {
        return unitPrice != null ? unitPrice.setScale(2, java.math.RoundingMode.HALF_UP).toString() : "0.00";
    }

    public String getFormattedLineTotal() {
        return lineTotal != null ? lineTotal.setScale(2, java.math.RoundingMode.HALF_UP).toString() : "0.00";
    }

    public String getFormattedVatAmount() {
        return vatAmount != null ? vatAmount.setScale(2, java.math.RoundingMode.HALF_UP).toString() : "0.00";
    }

    public String getFormattedTotalAmount() {
        return totalAmount != null ? totalAmount.setScale(2, java.math.RoundingMode.HALF_UP).toString() : "0.00";
    }

    public String getFormattedVatRate() {
        return vatRate != null ? vatRate + "%" : "0%";
    }

    public String getItemSummary() {
        return String.format("%s - %s @ %s", 
            description != null ? description : "N/A", 
            getFormattedQuantity(), 
            getFormattedUnitPrice());
    }

    public boolean hasProduct() {
        return productId != null;
    }

    public boolean hasOriginalInvoiceItem() {
        return originalInvoiceItemId != null;
    }

    public boolean hasNotes() {
        return notes != null && !notes.trim().isEmpty();
    }
}
