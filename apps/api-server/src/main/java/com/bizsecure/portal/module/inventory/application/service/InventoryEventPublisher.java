package com.bizsecure.portal.module.inventory.application.service;

import com.bizsecure.portal.common.events.DomainEvent;
import com.bizsecure.portal.common.events.DomainEventPublisher;
import com.bizsecure.portal.module.inventory.domain.event.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

import java.time.Instant;
import java.util.HashMap;
import java.util.Map;

/**
 * Inventory Event Publisher
 * Wraps domain events with DomainEvent metadata and publishes to event bus
 */
@Component
@RequiredArgsConstructor
@Slf4j
public class InventoryEventPublisher {
    
    private final DomainEventPublisher domainEventPublisher;
    
    /**
     * Publish InventoryItemCreatedEvent
     */
    public void publish(InventoryItemCreatedEvent event) {
        Map<String, Object> payload = new HashMap<>();
        payload.put("item_id", event.getItemId().toString());
        payload.put("item_name", event.getName());
        payload.put("sku", event.getSku());
        payload.put("category", event.getCategory());
        payload.put("created_by", event.getCreatedBy().toString());
        
        DomainEvent domainEvent = DomainEvent.builder()
            .eventType("inventory.item.created")
            .source("inventory-module")
            .timestamp(Instant.now())
            .aggregateId(event.getItemId().toString())
            .aggregateType("InventoryItem")
            .businessId(event.getBusinessId().toString())
            .userId(event.getCreatedBy().toString())
            .payload(payload)
            .build();
        
        domainEventPublisher.publish(domainEvent);
        log.info("Published: inventory.item.created for item: {}", event.getItemId());
    }
    
    /**
     * Publish InventoryItemUpdatedEvent
     */
    public void publish(InventoryItemUpdatedEvent event) {
        Map<String, Object> payload = new HashMap<>();
        payload.put("item_id", event.getItemId().toString());
        payload.put("changed_fields", event.getChangedFields());
        payload.put("updated_by", event.getUpdatedBy().toString());
        
        DomainEvent domainEvent = DomainEvent.builder()
            .eventType("inventory.item.updated")
            .source("inventory-module")
            .timestamp(Instant.now())
            .aggregateId(event.getItemId().toString())
            .aggregateType("InventoryItem")
            .businessId(event.getBusinessId().toString())
            .userId(event.getUpdatedBy().toString())
            .payload(payload)
            .build();
        
        domainEventPublisher.publish(domainEvent);
        log.info("Published: inventory.item.updated for item: {}", event.getItemId());
    }
    
    /**
     * Publish WarehouseUpdatedEvent
     */
    public void publish(WarehouseUpdatedEvent event) {
        Map<String, Object> payload = new HashMap<>();
        payload.put("warehouse_id", event.getWarehouseId().toString());
        payload.put("changed_fields", event.getChangedFields());
        
        DomainEvent domainEvent = DomainEvent.builder()
            .eventType("inventory.warehouse.updated")
            .source("inventory-module")
            .timestamp(Instant.now())
            .aggregateId(event.getWarehouseId().toString())
            .aggregateType("WarehouseLocation")
            .businessId(event.getBusinessId().toString())
            .payload(payload)
            .build();
        
        domainEventPublisher.publish(domainEvent);
        log.info("Published: inventory.warehouse.updated for warehouse: {}", event.getWarehouseId());
    }
    
    /**
     * Publish WarehouseCreatedEvent
     */
    public void publish(WarehouseCreatedEvent event) {
        Map<String, Object> payload = new HashMap<>();
        payload.put("warehouse_id", event.getWarehouseId().toString());
        payload.put("warehouse_name", event.getName());
        payload.put("warehouse_code", event.getCode());
        payload.put("is_primary", event.getIsPrimary());
        
        DomainEvent domainEvent = DomainEvent.builder()
            .eventType("inventory.warehouse.created")
            .source("inventory-module")
            .timestamp(Instant.now())
            .aggregateId(event.getWarehouseId().toString())
            .aggregateType("WarehouseLocation")
            .businessId(event.getBusinessId().toString())
            .payload(payload)
            .build();
        
        domainEventPublisher.publish(domainEvent);
        log.info("Published: inventory.warehouse.created for warehouse: {}", event.getWarehouseId());
    }
    
    /**
     * Publish StockMovementRecordedEvent
     */
    public void publish(StockMovementRecordedEvent event) {
        Map<String, Object> payload = new HashMap<>();
        payload.put("movement_id", event.getMovementId().toString());
        payload.put("item_id", event.getInventoryItemId().toString());
        payload.put("warehouse_id", event.getWarehouseId().toString());
        payload.put("movement_type", event.getMovementType().name());
        payload.put("quantity", event.getQuantity());
        payload.put("previous_quantity", event.getPreviousQuantity());
        payload.put("new_quantity", event.getNewQuantity());
        payload.put("moved_by", event.getMovedBy().toString());
        
        DomainEvent domainEvent = DomainEvent.builder()
            .eventType("inventory.stock.movement.recorded")
            .source("inventory-module")
            .timestamp(Instant.now())
            .aggregateId(event.getMovementId().toString())
            .aggregateType("StockMovement")
            .businessId(event.getBusinessId().toString())
            .userId(event.getMovedBy().toString())
            .payload(payload)
            .build();
        
        domainEventPublisher.publish(domainEvent);
        log.info("Published: inventory.stock.movement.recorded for movement: {}", event.getMovementId());
    }
    
    /**
     * Publish StockLevelAdjustedEvent
     */
    public void publish(StockLevelAdjustedEvent event) {
        Map<String, Object> payload = new HashMap<>();
        payload.put("stock_level_id", event.getStockLevelId().toString());
        payload.put("item_id", event.getInventoryItemId().toString());
        payload.put("warehouse_id", event.getWarehouseId().toString());
        payload.put("adjustment", event.getAdjustment());
        payload.put("previous_quantity", event.getPreviousQuantity());
        payload.put("new_quantity", event.getNewQuantity());
        
        DomainEvent domainEvent = DomainEvent.builder()
            .eventType("inventory.stock.level.adjusted")
            .source("inventory-module")
            .timestamp(Instant.now())
            .aggregateId(event.getStockLevelId().toString())
            .aggregateType("StockLevel")
            .businessId(event.getBusinessId().toString())
            .payload(payload)
            .build();
        
        domainEventPublisher.publish(domainEvent);
        log.info("Published: inventory.stock.level.adjusted for item: {} at warehouse: {}", 
                 event.getInventoryItemId(), event.getWarehouseId());
    }
    
    /**
     * Publish StockReorderTriggeredEvent
     */
    public void publish(StockReorderTriggeredEvent event) {
        Map<String, Object> payload = new HashMap<>();
        payload.put("item_id", event.getInventoryItemId().toString());
        payload.put("warehouse_id", event.getWarehouseId().toString());
        payload.put("item_name", event.getItemName());
        payload.put("sku", event.getSku());
        payload.put("current_level", event.getCurrentLevel());
        payload.put("reorder_point", event.getReorderPoint());
        payload.put("reorder_quantity", event.getReorderQuantity());
        payload.put("urgency", event.getUrgency());
        
        DomainEvent domainEvent = DomainEvent.builder()
            .eventType("inventory.stock.reorder.triggered")
            .source("inventory-module")
            .timestamp(Instant.now())
            .aggregateId(event.getInventoryItemId().toString())
            .aggregateType("InventoryItem")
            .businessId(event.getBusinessId().toString())
            .payload(payload)
            .metadata(Map.of("urgency", event.getUrgency()))
            .build();
        
        domainEventPublisher.publish(domainEvent);
        log.warn("Published: inventory.stock.reorder.triggered for item: {} (urgency: {})", 
                 event.getItemName(), event.getUrgency());
    }
    
    /**
     * Publish InventoryTransferInitiatedEvent
     */
    public void publish(InventoryTransferInitiatedEvent event) {
        Map<String, Object> payload = new HashMap<>();
        payload.put("transfer_id", event.getTransferId().toString());
        payload.put("item_id", event.getInventoryItemId().toString());
        payload.put("from_warehouse_id", event.getFromWarehouseId().toString());
        payload.put("to_warehouse_id", event.getToWarehouseId().toString());
        payload.put("quantity", event.getQuantity());
        payload.put("initiated_by", event.getInitiatedBy().toString());
        
        DomainEvent domainEvent = DomainEvent.builder()
            .eventType("inventory.transfer.initiated")
            .source("inventory-module")
            .timestamp(Instant.now())
            .aggregateId(event.getTransferId().toString())
            .aggregateType("InventoryTransfer")
            .businessId(event.getBusinessId().toString())
            .userId(event.getInitiatedBy().toString())
            .payload(payload)
            .build();
        
        domainEventPublisher.publish(domainEvent);
        log.info("Published: inventory.transfer.initiated for transfer: {}", event.getTransferId());
    }
    
    /**
     * Publish InventoryTransferCompletedEvent
     */
    public void publish(InventoryTransferCompletedEvent event) {
        Map<String, Object> payload = new HashMap<>();
        payload.put("transfer_id", event.getTransferId().toString());
        payload.put("item_id", event.getInventoryItemId().toString());
        payload.put("from_warehouse_id", event.getFromWarehouseId().toString());
        payload.put("to_warehouse_id", event.getToWarehouseId().toString());
        payload.put("quantity", event.getQuantity());
        payload.put("completed_by", event.getCompletedBy().toString());
        
        DomainEvent domainEvent = DomainEvent.builder()
            .eventType("inventory.transfer.completed")
            .source("inventory-module")
            .timestamp(Instant.now())
            .aggregateId(event.getTransferId().toString())
            .aggregateType("InventoryTransfer")
            .businessId(event.getBusinessId().toString())
            .userId(event.getCompletedBy().toString())
            .payload(payload)
            .build();
        
        domainEventPublisher.publish(domainEvent);
        log.info("Published: inventory.transfer.completed for transfer: {}", event.getTransferId());
    }
}

