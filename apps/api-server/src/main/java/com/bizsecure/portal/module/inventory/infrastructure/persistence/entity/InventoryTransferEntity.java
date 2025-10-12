package com.bizsecure.portal.module.inventory.infrastructure.persistence.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;

/**
 * JPA Entity for inventory_transfers table
 */
@Entity
@Table(name = "inventory_transfers")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class InventoryTransferEntity {
    
    @Id
    @Column(name = "id")
    private UUID id;
    
    @Column(name = "business_id", nullable = false)
    private UUID businessId;
    
    @Column(name = "inventory_item_id", nullable = false)
    private UUID inventoryItemId;
    
    @Column(name = "from_warehouse_id", nullable = false)
    private UUID fromWarehouseId;
    
    @Column(name = "to_warehouse_id", nullable = false)
    private UUID toWarehouseId;
    
    @Column(name = "quantity", nullable = false, precision = 15, scale = 3)
    private BigDecimal quantity;
    
    @Column(name = "status", nullable = false, length = 50)
    private String status;
    
    @Column(name = "reference", length = 255)
    private String reference;
    
    @Column(name = "notes", columnDefinition = "TEXT")
    private String notes;
    
    @Column(name = "initiated_by", nullable = false)
    private UUID initiatedBy;
    
    @Column(name = "initiated_at", nullable = false)
    private LocalDateTime initiatedAt;
    
    @Column(name = "completed_by")
    private UUID completedBy;
    
    @Column(name = "completed_at")
    private LocalDateTime completedAt;
    
    @Column(name = "cancelled_by")
    private UUID cancelledBy;
    
    @Column(name = "cancelled_at")
    private LocalDateTime cancelledAt;
    
    @Column(name = "cancellation_reason", columnDefinition = "TEXT")
    private String cancellationReason;
    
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
        if (initiatedAt == null) {
            initiatedAt = LocalDateTime.now();
        }
        if (status == null) {
            status = "PENDING";
        }
    }
    
    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
    }
}

