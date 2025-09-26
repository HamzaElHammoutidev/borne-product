package com.bizsecure.portal.module.product.application.dto;

import com.bizsecure.portal.entity.StockMovement;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import lombok.Data;

import java.math.BigDecimal;

/**
 * DTO for stock adjustment requests
 */
@Data
public class StockAdjustmentRequest {
    
    @NotNull(message = "Movement type is required")
    private StockMovement.MovementType movementType;
    
    @NotNull(message = "Quantity is required")
    @Positive(message = "Quantity must be positive")
    private BigDecimal quantity;
    
    private String reference;
    private String notes;
}