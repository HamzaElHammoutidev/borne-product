package com.bizsecure.portal.module.inventory.infrastructure.persistence.mapper;

import com.bizsecure.portal.module.inventory.domain.entity.*;
import com.bizsecure.portal.module.inventory.infrastructure.persistence.entity.*;
import org.springframework.stereotype.Component;

/**
 * Inventory Entity Mapper - converts between JPA entities and domain entities
 */
@Component("inventoryEntityMapper")
public class InventoryEntityMapper {
    
    // ===================== InventoryItem Mapping =====================
    
    public InventoryItemEntity toEntity(InventoryItem domain) {
        if (domain == null) return null;
        
        InventoryItemEntity entity = new InventoryItemEntity();
        entity.setId(domain.getId());
        entity.setBusinessId(domain.getBusinessId());
        entity.setName(domain.getName());
        entity.setSku(domain.getSku());
        entity.setDescription(domain.getDescription());
        entity.setCategory(domain.getCategory());
        entity.setUnitOfMeasure(domain.getUnitOfMeasure() != null ? domain.getUnitOfMeasure().name() : null);
        entity.setReorderPoint(domain.getReorderPoint());
        entity.setReorderQuantity(domain.getReorderQuantity());
        entity.setIsActive(domain.getIsActive());
        entity.setCreatedBy(domain.getCreatedBy());
        entity.setUpdatedBy(domain.getUpdatedBy());
        entity.setCreatedAt(domain.getCreatedAt());
        entity.setUpdatedAt(domain.getUpdatedAt());
        return entity;
    }
    
    public InventoryItem toDomain(InventoryItemEntity entity) {
        if (entity == null) return null;
        
        InventoryItem domain = new InventoryItem();
        domain.setId(entity.getId());
        domain.setBusinessId(entity.getBusinessId());
        domain.setName(entity.getName());
        domain.setSku(entity.getSku());
        domain.setDescription(entity.getDescription());
        domain.setCategory(entity.getCategory());
        domain.setUnitOfMeasure(entity.getUnitOfMeasure() != null ? 
            InventoryItem.UnitOfMeasure.valueOf(entity.getUnitOfMeasure()) : null);
        domain.setReorderPoint(entity.getReorderPoint());
        domain.setReorderQuantity(entity.getReorderQuantity());
        domain.setIsActive(entity.getIsActive());
        domain.setCreatedBy(entity.getCreatedBy());
        domain.setUpdatedBy(entity.getUpdatedBy());
        domain.setCreatedAt(entity.getCreatedAt());
        domain.setUpdatedAt(entity.getUpdatedAt());
        return domain;
    }
    
    // ===================== WarehouseLocation Mapping =====================
    
    public WarehouseLocationEntity toEntity(WarehouseLocation domain) {
        if (domain == null) return null;
        
        WarehouseLocationEntity entity = new WarehouseLocationEntity();
        entity.setId(domain.getId());
        entity.setBusinessId(domain.getBusinessId());
        entity.setName(domain.getName());
        entity.setCode(domain.getCode());
        entity.setAddress(domain.getAddress());
        entity.setCity(domain.getCity());
        entity.setPostalCode(domain.getPostalCode());
        entity.setCountry(domain.getCountry());
        entity.setIsPrimary(domain.getIsPrimary());
        entity.setCapacity(domain.getCapacity());
        entity.setIsActive(domain.getIsActive());
        entity.setManagerId(domain.getManagerId());
        entity.setCreatedAt(domain.getCreatedAt());
        entity.setUpdatedAt(domain.getUpdatedAt());
        return entity;
    }
    
    public WarehouseLocation toDomain(WarehouseLocationEntity entity) {
        if (entity == null) return null;
        
        WarehouseLocation domain = new WarehouseLocation();
        domain.setId(entity.getId());
        domain.setBusinessId(entity.getBusinessId());
        domain.setName(entity.getName());
        domain.setCode(entity.getCode());
        domain.setAddress(entity.getAddress());
        domain.setCity(entity.getCity());
        domain.setPostalCode(entity.getPostalCode());
        domain.setCountry(entity.getCountry());
        domain.setIsPrimary(entity.getIsPrimary());
        domain.setCapacity(entity.getCapacity());
        domain.setIsActive(entity.getIsActive());
        domain.setManagerId(entity.getManagerId());
        domain.setCreatedAt(entity.getCreatedAt());
        domain.setUpdatedAt(entity.getUpdatedAt());
        return domain;
    }
    
    // ===================== StockLevel Mapping =====================
    
    public StockLevelEntity toEntity(StockLevel domain) {
        if (domain == null) return null;
        
        StockLevelEntity entity = new StockLevelEntity();
        entity.setId(domain.getId());
        entity.setBusinessId(domain.getBusinessId());
        entity.setInventoryItemId(domain.getInventoryItemId());
        entity.setWarehouseId(domain.getWarehouseId());
        entity.setQuantityOnHand(domain.getQuantityOnHand());
        entity.setQuantityReserved(domain.getQuantityReserved());
        entity.setLastCountedAt(domain.getLastCountedAt());
        entity.setLastMovementAt(domain.getLastMovementAt());
        entity.setCreatedAt(domain.getCreatedAt());
        entity.setUpdatedAt(domain.getUpdatedAt());
        return entity;
    }
    
    public StockLevel toDomain(StockLevelEntity entity) {
        if (entity == null) return null;
        
        StockLevel domain = new StockLevel();
        domain.setId(entity.getId());
        domain.setBusinessId(entity.getBusinessId());
        domain.setInventoryItemId(entity.getInventoryItemId());
        domain.setWarehouseId(entity.getWarehouseId());
        domain.setQuantityOnHand(entity.getQuantityOnHand());
        domain.setQuantityReserved(entity.getQuantityReserved());
        domain.setLastCountedAt(entity.getLastCountedAt());
        domain.setLastMovementAt(entity.getLastMovementAt());
        domain.setCreatedAt(entity.getCreatedAt());
        domain.setUpdatedAt(entity.getUpdatedAt());
        return domain;
    }
    
    // ===================== StockMovement Mapping =====================
    
    public StockMovementEntity toEntity(StockMovement domain) {
        if (domain == null) return null;
        
        StockMovementEntity entity = new StockMovementEntity();
        entity.setId(domain.getId());
        entity.setBusinessId(domain.getBusinessId());
        entity.setInventoryItemId(domain.getInventoryItemId());
        entity.setWarehouseId(domain.getWarehouseId());
        entity.setMovementType(domain.getMovementType() != null ? domain.getMovementType().name() : null);
        entity.setQuantity(domain.getQuantity());
        entity.setPreviousQuantity(domain.getPreviousQuantity());
        entity.setNewQuantity(domain.getNewQuantity());
        entity.setUnitCost(domain.getUnitCost());
        entity.setReference(domain.getReference());
        entity.setNotes(domain.getNotes());
        entity.setUserId(domain.getMovedBy());
        entity.setMovementDate(domain.getMovementDate());
        entity.setCreatedAt(domain.getCreatedAt());
        entity.setUpdatedAt(domain.getUpdatedAt());
        return entity;
    }
    
    public StockMovement toDomain(StockMovementEntity entity) {
        if (entity == null) return null;
        
        StockMovement domain = new StockMovement();
        domain.setId(entity.getId());
        domain.setBusinessId(entity.getBusinessId());
        domain.setInventoryItemId(entity.getInventoryItemId());
        domain.setWarehouseId(entity.getWarehouseId());
        domain.setMovementType(entity.getMovementType() != null ? 
            StockMovement.MovementType.valueOf(entity.getMovementType()) : null);
        domain.setQuantity(entity.getQuantity());
        domain.setPreviousQuantity(entity.getPreviousQuantity());
        domain.setNewQuantity(entity.getNewQuantity());
        domain.setUnitCost(entity.getUnitCost());
        domain.setReference(entity.getReference());
        domain.setNotes(entity.getNotes());
        domain.setMovedBy(entity.getUserId());
        domain.setMovementDate(entity.getMovementDate());
        domain.setCreatedAt(entity.getCreatedAt());
        domain.setUpdatedAt(entity.getUpdatedAt());
        return domain;
    }
    
    // ===================== InventoryTransfer Mapping =====================
    
    public InventoryTransferEntity toEntity(InventoryTransfer domain) {
        if (domain == null) return null;
        
        InventoryTransferEntity entity = new InventoryTransferEntity();
        entity.setId(domain.getId());
        entity.setBusinessId(domain.getBusinessId());
        entity.setInventoryItemId(domain.getInventoryItemId());
        entity.setFromWarehouseId(domain.getFromWarehouseId());
        entity.setToWarehouseId(domain.getToWarehouseId());
        entity.setQuantity(domain.getQuantity());
        entity.setStatus(domain.getStatus() != null ? domain.getStatus().name() : null);
        entity.setReference(domain.getReference());
        entity.setNotes(domain.getNotes());
        entity.setInitiatedBy(domain.getInitiatedBy());
        entity.setInitiatedAt(domain.getInitiatedAt());
        entity.setCompletedBy(domain.getCompletedBy());
        entity.setCompletedAt(domain.getCompletedAt());
        entity.setCancelledBy(domain.getCancelledBy());
        entity.setCancelledAt(domain.getCancelledAt());
        entity.setCancellationReason(domain.getCancellationReason());
        entity.setCreatedAt(domain.getCreatedAt());
        entity.setUpdatedAt(domain.getUpdatedAt());
        return entity;
    }
    
    public InventoryTransfer toDomain(InventoryTransferEntity entity) {
        if (entity == null) return null;
        
        InventoryTransfer domain = new InventoryTransfer();
        domain.setId(entity.getId());
        domain.setBusinessId(entity.getBusinessId());
        domain.setInventoryItemId(entity.getInventoryItemId());
        domain.setFromWarehouseId(entity.getFromWarehouseId());
        domain.setToWarehouseId(entity.getToWarehouseId());
        domain.setQuantity(entity.getQuantity());
        domain.setStatus(entity.getStatus() != null ? 
            InventoryTransfer.TransferStatus.valueOf(entity.getStatus()) : null);
        domain.setReference(entity.getReference());
        domain.setNotes(entity.getNotes());
        domain.setInitiatedBy(entity.getInitiatedBy());
        domain.setInitiatedAt(entity.getInitiatedAt());
        domain.setCompletedBy(entity.getCompletedBy());
        domain.setCompletedAt(entity.getCompletedAt());
        domain.setCancelledBy(entity.getCancelledBy());
        domain.setCancelledAt(entity.getCancelledAt());
        domain.setCancellationReason(entity.getCancellationReason());
        domain.setCreatedAt(entity.getCreatedAt());
        domain.setUpdatedAt(entity.getUpdatedAt());
        return domain;
    }
}

