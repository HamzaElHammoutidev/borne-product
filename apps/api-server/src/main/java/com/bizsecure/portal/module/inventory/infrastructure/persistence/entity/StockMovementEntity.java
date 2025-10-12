package com.bizsecure.portal.module.inventory.infrastructure.persistence.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;

/**
 * JPA Entity for stock_movements table
 */
@Entity
@Table(name = "stock_movements")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class StockMovementEntity {
    
    @Id
    @Column(name = "id")
    private UUID id;
    
    @Column(name = "business_id", nullable = false)
    private UUID businessId;
    
    @Column(name = "item_id", nullable = false) // Renamed from product_id to prevent FK inference to products table
    private UUID inventoryItemId;
    
    @Column(name = "warehouse_id")
    private UUID warehouseId;
    
    @Column(name = "movement_type", nullable = false, length = 50)
    private String movementType;
    
    @Column(name = "quantity", nullable = false, precision = 10, scale = 3)
    private BigDecimal quantity;
    
    @Column(name = "previous_quantity", precision = 10, scale = 3)
    private BigDecimal previousQuantity;
    
    @Column(name = "new_quantity", precision = 10, scale = 3)
    private BigDecimal newQuantity;
    
    @Column(name = "unit_cost", precision = 10, scale = 2)
    private BigDecimal unitCost;
    
    @Column(name = "reference", length = 255)
    private String reference;
    
    @Column(name = "notes", length = 500)
    private String notes;
    
    @Column(name = "user_id", nullable = false)
    private UUID userId; // Maps to movedBy
    
    @Column(name = "movement_date", nullable = false)
    private LocalDateTime movementDate;
    
    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;
    
    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;
    
    @PrePersist
    protected void onCreate() {
        if (createdAt == null) {
            createdAt = LocalDateTime.now();
        }
        if (updatedAt == null) {
            updatedAt = LocalDateTime.now();
        }
        if (movementDate == null) {
            movementDate = LocalDateTime.now();
        }
    }
    
    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
    }
}

