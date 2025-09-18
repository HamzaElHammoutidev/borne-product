package com.bizsecure.portal.module.invoice.domain.entity;

import com.bizsecure.portal.module.invoice.domain.valueobject.Money;
import java.math.BigDecimal;
import java.util.UUID;

public class InvoiceItem {
    private UUID id;
    private UUID productId;
    private String description;
    private BigDecimal quantity;
    private Money unitPrice;
    private int vatRate;
    private Money lineTotal;
    private int sortOrder;

    public InvoiceItem() {}

    public InvoiceItem(UUID productId, String description, BigDecimal quantity, 
                      Money unitPrice, int vatRate) {
        this.productId = productId;
        this.description = validateDescription(description);
        this.quantity = validateQuantity(quantity);
        this.unitPrice = validateUnitPrice(unitPrice);
        this.vatRate = validateVatRate(vatRate);
        this.lineTotal = calculateLineTotal();
        this.sortOrder = 0;
    }

    public InvoiceItem(UUID id, UUID productId, String description, BigDecimal quantity,
                      Money unitPrice, int vatRate, Money lineTotal, int sortOrder) {
        this.id = id;
        this.productId = productId;
        this.description = validateDescription(description);
        this.quantity = validateQuantity(quantity);
        this.unitPrice = validateUnitPrice(unitPrice);
        this.vatRate = validateVatRate(vatRate);
        this.lineTotal = lineTotal != null ? lineTotal : calculateLineTotal();
        this.sortOrder = sortOrder;
    }

    public void updateDetails(String description, BigDecimal quantity, Money unitPrice, int vatRate) {
        this.description = validateDescription(description);
        this.quantity = validateQuantity(quantity);
        this.unitPrice = validateUnitPrice(unitPrice);
        this.vatRate = validateVatRate(vatRate);
        this.lineTotal = calculateLineTotal();
    }

    public void updateQuantity(BigDecimal newQuantity) {
        this.quantity = validateQuantity(newQuantity);
        this.lineTotal = calculateLineTotal();
    }

    public void updateUnitPrice(Money newUnitPrice) {
        this.unitPrice = validateUnitPrice(newUnitPrice);
        this.lineTotal = calculateLineTotal();
    }

    public void updateVatRate(int newVatRate) {
        this.vatRate = validateVatRate(newVatRate);
        this.lineTotal = calculateLineTotal();
    }

    public Money getVatAmount() {
        Money subtotal = getSubtotal();
        return subtotal.percentage(vatRate);
    }

    public Money getSubtotal() {
        return unitPrice.multiply(quantity);
    }

    public Money getTotalWithVat() {
        return getSubtotal().add(getVatAmount());
    }

    private Money calculateLineTotal() {
        return getTotalWithVat();
    }

    private String validateDescription(String description) {
        if (description == null || description.trim().isEmpty()) {
            throw new IllegalArgumentException("Item description cannot be null or empty");
        }
        if (description.length() > 500) {
            throw new IllegalArgumentException("Item description cannot exceed 500 characters");
        }
        return description.trim();
    }

    private BigDecimal validateQuantity(BigDecimal quantity) {
        if (quantity == null) {
            throw new IllegalArgumentException("Quantity cannot be null");
        }
        if (quantity.compareTo(BigDecimal.ZERO) <= 0) {
            throw new IllegalArgumentException("Quantity must be greater than zero");
        }
        if (quantity.scale() > 3) {
            throw new IllegalArgumentException("Quantity cannot have more than 3 decimal places");
        }
        return quantity;
    }

    private Money validateUnitPrice(Money unitPrice) {
        if (unitPrice == null) {
            throw new IllegalArgumentException("Unit price cannot be null");
        }
        if (unitPrice.isNegative()) {
            throw new IllegalArgumentException("Unit price cannot be negative");
        }
        return unitPrice;
    }

    private int validateVatRate(int vatRate) {
        if (vatRate < 0 || vatRate > 100) {
            throw new IllegalArgumentException("VAT rate must be between 0 and 100");
        }
        return vatRate;
    }

    // Getters and Setters
    public UUID getId() {
        return id;
    }

    public void setId(UUID id) {
        this.id = id;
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
        this.description = validateDescription(description);
        this.lineTotal = calculateLineTotal();
    }

    public BigDecimal getQuantity() {
        return quantity;
    }

    public void setQuantity(BigDecimal quantity) {
        this.quantity = validateQuantity(quantity);
        this.lineTotal = calculateLineTotal();
    }

    public Money getUnitPrice() {
        return unitPrice;
    }

    public void setUnitPrice(Money unitPrice) {
        this.unitPrice = validateUnitPrice(unitPrice);
        this.lineTotal = calculateLineTotal();
    }

    public int getVatRate() {
        return vatRate;
    }

    public void setVatRate(int vatRate) {
        this.vatRate = validateVatRate(vatRate);
        this.lineTotal = calculateLineTotal();
    }

    public Money getLineTotal() {
        return lineTotal;
    }

    public void setLineTotal(Money lineTotal) {
        this.lineTotal = lineTotal;
    }

    public int getSortOrder() {
        return sortOrder;
    }

    public void setSortOrder(int sortOrder) {
        this.sortOrder = sortOrder;
    }
}
