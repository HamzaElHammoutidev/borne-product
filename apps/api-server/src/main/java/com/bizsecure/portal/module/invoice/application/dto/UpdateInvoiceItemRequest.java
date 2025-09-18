package com.bizsecure.portal.module.invoice.application.dto;

import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.util.UUID;

public class UpdateInvoiceItemRequest {
    
    @NotNull(message = "Item ID is required")
    private UUID itemId;
    
    private UUID productId;
    
    @Size(max = 500, message = "Item description cannot exceed 500 characters")
    private String description;
    
    @DecimalMin(value = "0.001", message = "Quantity must be greater than 0")
    @Digits(integer = 10, fraction = 3, message = "Quantity cannot have more than 3 decimal places")
    private BigDecimal quantity;
    
    @DecimalMin(value = "0.0", message = "Unit price cannot be negative")
    @Digits(integer = 10, fraction = 2, message = "Unit price cannot have more than 2 decimal places")
    private BigDecimal unitPrice;
    
    @Min(value = 0, message = "VAT rate cannot be negative")
    @Max(value = 100, message = "VAT rate cannot exceed 100%")
    private Integer vatRate;
    
    private Integer sortOrder;
    
    // Constructors
    public UpdateInvoiceItemRequest() {}
    
    public UpdateInvoiceItemRequest(UUID itemId) {
        this.itemId = itemId;
    }
    
    // Getters and Setters
    public UUID getItemId() {
        return itemId;
    }
    
    public void setItemId(UUID itemId) {
        this.itemId = itemId;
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
    
    public Integer getSortOrder() {
        return sortOrder;
    }
    
    public void setSortOrder(Integer sortOrder) {
        this.sortOrder = sortOrder;
    }
}
