package com.bizsecure.portal.module.inventory.application.dto;

import jakarta.validation.constraints.*;
import java.math.BigDecimal;

/**
 * DTO for updating a stock level
 */
public class UpdateStockLevelRequest {
    
    @DecimalMin(value = "0.0", message = "Quantity adjustment cannot result in negative stock")
    private BigDecimal quantityAdjustment;
    
    @DecimalMin(value = "0.0", message = "New quantity cannot be negative")
    private BigDecimal newQuantity;
    
    // Constructors
    public UpdateStockLevelRequest() {}
    
    public UpdateStockLevelRequest(BigDecimal quantityAdjustment) {
        this.quantityAdjustment = quantityAdjustment;
    }
    
    // Getters and Setters
    public BigDecimal getQuantityAdjustment() { return quantityAdjustment; }
    public void setQuantityAdjustment(BigDecimal quantityAdjustment) { this.quantityAdjustment = quantityAdjustment; }
    
    public BigDecimal getNewQuantity() { return newQuantity; }
    public void setNewQuantity(BigDecimal newQuantity) { this.newQuantity = newQuantity; }
}

