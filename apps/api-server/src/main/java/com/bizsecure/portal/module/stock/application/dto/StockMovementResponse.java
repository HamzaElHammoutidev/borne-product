package com.bizsecure.portal.module.stock.application.dto;

// LEGACY: StockMovement entity deleted - use inventory module instead
// import com.bizsecure.portal.entity.StockMovement;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;

/**
 * Response DTO for stock movement
 * Sensitive fields (reference, notes) are encrypted in API responses
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class StockMovementResponse {
    
    private UUID id;
    
    private UUID businessId;
    
    private UUID productId;
    
    private String productName;  // Denormalized for convenience
    
    private String productCode;  // Denormalized for convenience
    
    // LEGACY: Commented out - use inventory module instead
    // private StockMovement.MovementType movementType;
    private String movementType; // Temporary replacement
    
    private String movementTypeDisplay;
    
    private BigDecimal quantity;
    
    private BigDecimal previousQuantity;
    
    private BigDecimal newQuantity;
    
    private BigDecimal unitCost;
    
    private String reference;  // Encrypted
    
    private String notes;  // Encrypted
    
    private LocalDateTime movementDate;
    
    private UUID userId;
    
    private String userName;  // Denormalized for convenience
    
    private LocalDateTime createdAt;
    
    private LocalDateTime updatedAt;
}

