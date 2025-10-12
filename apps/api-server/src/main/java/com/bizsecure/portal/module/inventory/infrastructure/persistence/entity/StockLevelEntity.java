package com.bizsecure.portal.module.inventory.infrastructure.persistence.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;

/**
 * JPA Entity for stock_levels table
 */
@Entity
@Table(name = "stock_levels")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class StockLevelEntity {
    
    @Id
    @Column(name = "id")
    private UUID id;
    
    @Column(name = "business_id", nullable = false)
    private UUID businessId;
    
    @Column(name = "inventory_item_id", nullable = false)
    private UUID inventoryItemId;
    
    @Column(name = "warehouse_id", nullable = false)
    private UUID warehouseId;
    
    @Column(name = "quantity_on_hand", nullable = false, precision = 15, scale = 3)
    private BigDecimal quantityOnHand;
    
    @Column(name = "quantity_reserved", nullable = false, precision = 15, scale = 3)
    private BigDecimal quantityReserved;
    
    @Column(name = "last_counted_at")
    private LocalDateTime lastCountedAt;
    
    @Column(name = "last_movement_at")
    private LocalDateTime lastMovementAt;
    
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
        if (quantityOnHand == null) {
            quantityOnHand = BigDecimal.ZERO;
        }
        if (quantityReserved == null) {
            quantityReserved = BigDecimal.ZERO;
        }
    }
    
    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
    }
}

