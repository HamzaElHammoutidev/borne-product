package com.bizsecure.portal.module.inventory.application.service;

import com.bizsecure.portal.module.inventory.application.port.out.InventoryItemRepositoryPort;
import com.bizsecure.portal.module.inventory.application.port.out.StockLevelRepositoryPort;
import com.bizsecure.portal.module.inventory.domain.entity.*;
import com.bizsecure.portal.module.inventory.domain.event.StockReorderTriggeredEvent;
import com.bizsecure.portal.module.inventory.domain.exception.InventoryItemNotFoundException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

/**
 * Reorder Rule Service
 * Evaluates reorder rules and triggers reorder alerts
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class ReorderRuleService {
    
    private final InventoryItemRepositoryPort itemRepository;
    private final StockLevelRepositoryPort stockLevelRepository;
    private final InventoryEventPublisher eventPublisher;
    
    /**
     * Evaluate reorder rules for a specific business
     */
    @Transactional(readOnly = true)
    public List<StockReorderTriggeredEvent> evaluateReorderRules(UUID businessId) {
        log.info("Evaluating reorder rules for business: {}", businessId);
        
        List<StockReorderTriggeredEvent> triggeredEvents = new ArrayList<>();
        
        // Get all items with reorder rules
        List<InventoryItem> items = itemRepository.findByBusinessId(businessId);
        
        for (InventoryItem item : items) {
            if (item.getReorderPoint() == null || item.getReorderPoint() <= 0) {
                continue; // Skip items without reorder rules
            }
            
            // Check stock levels at each warehouse
            List<StockLevel> stockLevels = stockLevelRepository.findByItem(item.getId());
            
            for (StockLevel stockLevel : stockLevels) {
                ReorderRule rule = ReorderRule.create(
                    item.getId(),
                    stockLevel.getWarehouseId(),
                    item.getReorderPoint(),
                    item.getReorderQuantity()
                );
                
                BigDecimal currentLevel = stockLevel.getAvailableQuantity();
                int currentLevelInt = currentLevel.intValue();
                
                if (rule.shouldTriggerReorder(currentLevelInt)) {
                    int urgency = rule.getReorderUrgency(currentLevelInt);
                    
                    StockReorderTriggeredEvent event = new StockReorderTriggeredEvent(
                        item.getId(),
                        businessId,
                        stockLevel.getWarehouseId(),
                        item.getName(),
                        item.getSku(),
                        currentLevel,
                        item.getReorderPoint(),
                        item.getReorderQuantity(),
                        urgency
                    );
                    
                    triggeredEvents.add(event);
                    
                    log.warn("Reorder triggered for item: {} at warehouse: {}, current: {}, reorder point: {}, urgency: {}",
                             item.getName(), stockLevel.getWarehouseId(), currentLevel, 
                             item.getReorderPoint(), urgency);
                }
            }
        }
        
        // Publish all triggered events
        for (StockReorderTriggeredEvent event : triggeredEvents) {
            eventPublisher.publish(event);
        }
        
        log.info("Reorder evaluation complete. Triggered: {} alerts", triggeredEvents.size());
        return triggeredEvents;
    }
    
    /**
     * Scheduled job to check reorder rules (runs daily at 9 AM)
     */
    @Scheduled(cron = "0 0 9 * * *")
    @Transactional(readOnly = true)
    public void scheduledReorderCheck() {
        log.info("Running scheduled reorder rule check");
        
        // This would typically iterate through all active businesses
        // For now, this is a placeholder for the scheduled job infrastructure
        
        log.info("Scheduled reorder check completed");
    }
    
    /**
     * Manual trigger for reorder evaluation for a specific item
     */
    @Transactional(readOnly = true)
    public List<StockReorderTriggeredEvent> checkItemReorderRules(UUID itemId, UUID businessId) {
        log.info("Checking reorder rules for item: {}", itemId);
        
        InventoryItem item = itemRepository.findByIdAndBusinessId(itemId, businessId)
            .orElseThrow(() -> new InventoryItemNotFoundException(itemId));
        
        if (item.getReorderPoint() == null || item.getReorderPoint() <= 0) {
            log.debug("Item {} has no reorder rules configured", itemId);
            return new ArrayList<>();
        }
        
        List<StockReorderTriggeredEvent> triggeredEvents = new ArrayList<>();
        List<StockLevel> stockLevels = stockLevelRepository.findByItem(itemId);
        
        for (StockLevel stockLevel : stockLevels) {
            ReorderRule rule = ReorderRule.create(
                item.getId(),
                stockLevel.getWarehouseId(),
                item.getReorderPoint(),
                item.getReorderQuantity()
            );
            
            BigDecimal currentLevel = stockLevel.getAvailableQuantity();
            int currentLevelInt = currentLevel.intValue();
            
            if (rule.shouldTriggerReorder(currentLevelInt)) {
                int urgency = rule.getReorderUrgency(currentLevelInt);
                
                StockReorderTriggeredEvent event = new StockReorderTriggeredEvent(
                    item.getId(),
                    businessId,
                    stockLevel.getWarehouseId(),
                    item.getName(),
                    item.getSku(),
                    currentLevel,
                    item.getReorderPoint(),
                    item.getReorderQuantity(),
                    urgency
                );
                
                triggeredEvents.add(event);
                eventPublisher.publish(event);
            }
        }
        
        return triggeredEvents;
    }
    
    /**
     * Get all items that need reordering for a business
     */
    @Transactional(readOnly = true)
    public List<InventoryItem> getItemsNeedingReorder(UUID businessId) {
        log.debug("Fetching items needing reorder for business: {}", businessId);
        
        return itemRepository.findLowStockItems(businessId);
    }
}

