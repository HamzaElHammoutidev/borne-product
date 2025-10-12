package com.bizsecure.portal.module.inventory.domain.exception;

import java.util.UUID;

/**
 * Exception thrown when an inventory item is not found
 */
public class InventoryItemNotFoundException extends RuntimeException {
    
    private final UUID itemId;
    
    public InventoryItemNotFoundException(UUID itemId) {
        super("Inventory item not found with ID: " + itemId);
        this.itemId = itemId;
    }
    
    public InventoryItemNotFoundException(UUID itemId, String message) {
        super(message);
        this.itemId = itemId;
    }
    
    public InventoryItemNotFoundException(String message) {
        super(message);
        this.itemId = null;
    }
    
    public UUID getItemId() {
        return itemId;
    }
}

