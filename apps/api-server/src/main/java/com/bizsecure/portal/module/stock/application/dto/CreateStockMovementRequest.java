package com.bizsecure.portal.module.stock.application.dto;

// LEGACY: StockMovement entity deleted - use inventory module instead
// import com.bizsecure.portal.entity.StockMovement;
import jakarta.validation.constraints.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;

/**
 * Request DTO for creating a new stock movement
 * Sensitive fields (reference, notes) will be encrypted during transmission
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CreateStockMovementRequest {
    
    @NotNull(message = "Product ID is required")
    private UUID productId;
    
    // LEGACY: Commented out - use inventory module instead
    // @NotNull(message = "Movement type is required")
    // private StockMovement.MovementType movementType;
    private String movementType; // Temporary replacement
    
    @NotNull(message = "Quantity is required")
    @DecimalMin(value = "0.001", message = "Quantity must be greater than 0")
    @Digits(integer = 7, fraction = 3, message = "Quantity must have at most 7 integer digits and 3 decimal places")
    private BigDecimal quantity;
    
    @DecimalMin(value = "0.0", message = "Unit cost must be at least 0")
    @Digits(integer = 8, fraction = 2, message = "Unit cost must have at most 8 integer digits and 2 decimal places")
    private BigDecimal unitCost;
    
    @Size(max = 255, message = "Reference must not exceed 255 characters")
    private String reference;  // Encrypted
    
    @Size(max = 500, message = "Notes must not exceed 500 characters")
    private String notes;  // Encrypted
    
    private LocalDateTime movementDate;
    
    // LEGACY: Commented out validation methods - use inventory module instead
    /*
    @AssertTrue(message = "Quantity must be positive for incoming movements")
    public boolean isValidQuantityForIncoming() {
        if (movementType != null && movementType.isIncoming()) {
            return quantity == null || quantity.compareTo(BigDecimal.ZERO) > 0;
        }
        return true;
    }
    
    @AssertTrue(message = "Quantity must be positive for outgoing movements")
    public boolean isValidQuantityForOutgoing() {
        if (movementType != null && movementType.isOutgoing() && movementType != StockMovement.MovementType.ADJUSTMENT) {
            return quantity == null || quantity.compareTo(BigDecimal.ZERO) > 0;
        }
        return true;
    }
    */
}

