package com.bizsecure.portal.module.invoice.application.dto;

import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.util.UUID;

public class CreateInvoiceItemRequest {
    
    private UUID productId;
    
    @NotBlank(message = "Item description is required")
    @Size(max = 500, message = "Item description cannot exceed 500 characters")
    private String description;
    
    @NotNull(message = "Quantity is required")
    @DecimalMin(value = "0.001", message = "Quantity must be greater than 0")
    @Digits(integer = 10, fraction = 3, message = "Quantity cannot have more than 3 decimal places")
    private BigDecimal quantity;
    
    @NotNull(message = "Unit price is required")
    @DecimalMin(value = "0.0", message = "Unit price cannot be negative")
    @Digits(integer = 10, fraction = 2, message = "Unit price cannot have more than 2 decimal places")
    private BigDecimal unitPrice;
    
    @Min(value = 0, message = "VAT rate cannot be negative")
    @Max(value = 100, message = "VAT rate cannot exceed 100%")
    private int vatRate = 20;
    
    private int sortOrder = 0;
    
    // Constructors
    public CreateInvoiceItemRequest() {}
    
    public CreateInvoiceItemRequest(String description, BigDecimal quantity, BigDecimal unitPrice, int vatRate) {
        this.description = description;
        this.quantity = quantity;
        this.unitPrice = unitPrice;
        this.vatRate = vatRate;
    }
    
    public CreateInvoiceItemRequest(UUID productId, String description, BigDecimal quantity, 
                                   BigDecimal unitPrice, int vatRate) {
        this.productId = productId;
        this.description = description;
        this.quantity = quantity;
        this.unitPrice = unitPrice;
        this.vatRate = vatRate;
    }
    
    // Getters and Setters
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
    
    public int getVatRate() {
        return vatRate;
    }
    
    public void setVatRate(int vatRate) {
        this.vatRate = vatRate;
    }
    
    public int getSortOrder() {
        return sortOrder;
    }
    
    public void setSortOrder(int sortOrder) {
        this.sortOrder = sortOrder;
    }
}
