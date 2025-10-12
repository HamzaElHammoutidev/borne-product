package com.bizsecure.portal.module.stock.application.dto;

import jakarta.validation.constraints.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.util.UUID;

/**
 * Request DTO for updating stock quantity (simplified adjustment)
 * This is a convenience endpoint for quick stock adjustments
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class UpdateStockRequest {
    
    @NotNull(message = "Product ID is required")
    private UUID productId;
    
    @NotNull(message = "New quantity is required")
    @DecimalMin(value = "0.0", message = "Quantity must be at least 0")
    @Digits(integer = 7, fraction = 3, message = "Quantity must have at most 7 integer digits and 3 decimal places")
    private BigDecimal newQuantity;
    
    @Size(max = 500, message = "Reason must not exceed 500 characters")
    private String reason;  // Encrypted - reason for adjustment
    
    @Size(max = 255, message = "Reference must not exceed 255 characters")
    private String reference;  // Encrypted - reference document
}

