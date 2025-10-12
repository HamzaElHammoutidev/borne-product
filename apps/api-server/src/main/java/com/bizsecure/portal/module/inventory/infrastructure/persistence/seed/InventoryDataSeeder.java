package com.bizsecure.portal.module.inventory.infrastructure.persistence.seed;

import com.bizsecure.portal.module.inventory.application.port.out.*;
import com.bizsecure.portal.module.inventory.domain.entity.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

/**
 * Inventory Data Seeder
 * Idempotent seeding for warehouses, inventory items, stock levels, and movements
 * 
 * Features:
 * - Find-or-create pattern (fully idempotent)
 * - Seeds demo data for all businesses
 * - Realistic inventory items
 * - Multi-warehouse stock levels
 * - Stock movement history
 */
@Component
@RequiredArgsConstructor
@Slf4j
public class InventoryDataSeeder {
    
    private final WarehouseRepositoryPort warehouseRepository;
    private final InventoryItemRepositoryPort itemRepository;
    private final StockLevelRepositoryPort stockLevelRepository;
    private final StockMovementRepositoryPort movementRepository;
    
    // Business IDs from BusinessDataSeeder
    private static final UUID BIZSECURE_BUSINESS_ID = UUID.fromString("123e4567-e89b-12d3-a456-426614174000");
    private static final UUID TECHMAGHREB_BUSINESS_ID = UUID.fromString("123e4567-e89b-12d3-a456-426614174001");
    
    // Default user ID for seeding (from UserDataSeeder)
    private static final UUID DEFAULT_USER_ID = UUID.fromString("550e8400-e29b-41d4-a716-446655440000");
    
    /**
     * Seed inventory data if database is empty
     */
    public void seedBasicData() {
        // Check if warehouses already exist
        List<WarehouseLocation> existingWarehouses = warehouseRepository.findByBusinessId(BIZSECURE_BUSINESS_ID);
        
        if (!existingWarehouses.isEmpty()) {
            log.info("Inventory data already exists ({} warehouses found), skipping seeding", existingWarehouses.size());
            return;
        }
        
        log.info("Seeding inventory data (warehouses, items, stock levels, movements)...");
        
        try {
            // Seed for BizSecure Portal
            seedInventoryForBusiness(BIZSECURE_BUSINESS_ID, "BizSecure Portal");
            
            // Seed for TechMaghreb
            seedInventoryForBusiness(TECHMAGHREB_BUSINESS_ID, "TechMaghreb Solutions");
            
            log.info("✓ Inventory data seeding completed successfully");
            
        } catch (Exception e) {
            log.error("✗ Error seeding inventory data", e);
            throw e;
        }
    }
    
    private void seedInventoryForBusiness(UUID businessId, String businessName) {
        log.info("Seeding inventory for: {}", businessName);
        
        // Seed warehouses
        List<UUID> warehouseIds = seedWarehouses(businessId);
        
        // Seed inventory items
        List<UUID> itemIds = seedInventoryItems(businessId);
        
        // Seed stock levels
        seedStockLevels(businessId, itemIds, warehouseIds);
        
        // Seed stock movements
        seedStockMovements(businessId, itemIds, warehouseIds);
        
        log.info("✓ Completed seeding inventory for: {}", businessName);
    }
    
    private List<UUID> seedWarehouses(UUID businessId) {
        log.info("Seeding warehouses...");
        
        List<UUID> warehouseIds = new ArrayList<>();
        
        // Main warehouse (primary)
        UUID mainWarehouse = findOrCreateWarehouse(
            businessId, "Main Warehouse", "WH-MAIN",
            "Zone Industrielle Ain Sebaa", "Casablanca",
            "20250", "Morocco", true, 10000
        );
        warehouseIds.add(mainWarehouse);
        
        // Secondary warehouse
        UUID secondaryWarehouse = findOrCreateWarehouse(
            businessId, "Secondary Storage", "WH-SEC",
            "Quartier des Habous", "Casablanca",
            "20000", "Morocco", false, 5000
        );
        warehouseIds.add(secondaryWarehouse);
        
        // Returns warehouse
        UUID returnsWarehouse = findOrCreateWarehouse(
            businessId, "Returns Processing", "WH-RET",
            "Route de Rabat Km 12", "Casablanca",
            "20100", "Morocco", false, 2000
        );
        warehouseIds.add(returnsWarehouse);
        
        log.info("Seeded {} warehouses", warehouseIds.size());
        return warehouseIds;
    }
    
    private UUID findOrCreateWarehouse(UUID businessId, String name, String code,
                                      String address, String city, String postalCode,
                                      String country, boolean isPrimary, Integer capacity) {
        // Try to find existing warehouse by code
        Optional<WarehouseLocation> existing = warehouseRepository.findByCodeAndBusinessId(code, businessId);
        
        if (existing.isPresent()) {
            log.debug("Warehouse already exists: {} ({})", name, code);
            return existing.get().getId();
        }
        
        // Create new warehouse
        WarehouseLocation warehouse = new WarehouseLocation(name, code, businessId);
        warehouse.setAddress(address);
        warehouse.setCity(city);
        warehouse.setPostalCode(postalCode);
        warehouse.setCountry(country);
        warehouse.setCapacity(capacity);
        
        if (isPrimary) {
            warehouse.markAsPrimary();
        }
        
        WarehouseLocation saved = warehouseRepository.save(warehouse);
        log.info("Created warehouse: {} ({})", name, code);
        
        return saved.getId();
    }
    
    private List<UUID> seedInventoryItems(UUID businessId) {
        log.info("Seeding inventory items...");
        
        int created = 0;
        
        // Electronics
        created += seedItem(businessId, "Laptop HP ProBook 450 G8", "LAPTOP-HP-450", 
                          "15.6\" Full HD, Intel i5, 8GB RAM, 256GB SSD", "Electronics",
                          InventoryItem.UnitOfMeasure.UNIT, 5, 10);
        
        created += seedItem(businessId, "Dell Monitor 24\" LED", "MON-DELL-24",
                          "24 inch Full HD LED Monitor", "Electronics",
                          InventoryItem.UnitOfMeasure.UNIT, 3, 8);
        
        created += seedItem(businessId, "Logitech Wireless Mouse M185", "MOUSE-LG-M185",
                          "Wireless optical mouse", "Electronics",
                          InventoryItem.UnitOfMeasure.UNIT, 10, 20);
        
        created += seedItem(businessId, "USB Flash Drive 32GB", "USB-32GB",
                          "SanDisk 32GB USB 3.0 Flash Drive", "Electronics",
                          InventoryItem.UnitOfMeasure.UNIT, 20, 50);
        
        // Office Supplies
        created += seedItem(businessId, "A4 Copy Paper (500 sheets)", "PAPER-A4-500",
                          "White A4 copy paper, 80gsm", "Office Supplies",
                          InventoryItem.UnitOfMeasure.BOX, 15, 30);
        
        created += seedItem(businessId, "Black Ink Cartridge HP 305", "INK-HP-305-BK",
                          "HP 305 Black Original Ink Cartridge", "Office Supplies",
                          InventoryItem.UnitOfMeasure.UNIT, 8, 15);
        
        created += seedItem(businessId, "Stapler Heavy Duty", "STAPLER-HD",
                          "Metal heavy duty stapler", "Office Supplies",
                          InventoryItem.UnitOfMeasure.UNIT, 5, 10);
        
        created += seedItem(businessId, "Pen Blue Ballpoint (Box of 50)", "PEN-BLUE-50",
                          "Blue ballpoint pens, 50 pack", "Office Supplies",
                          InventoryItem.UnitOfMeasure.BOX, 10, 20);
        
        // Furniture
        created += seedItem(businessId, "Office Desk Ergonomic", "DESK-ERG-001",
                          "Ergonomic office desk with cable management", "Furniture",
                          InventoryItem.UnitOfMeasure.UNIT, 2, 5);
        
        created += seedItem(businessId, "Office Chair Executive", "CHAIR-EXE-001",
                          "Executive ergonomic office chair", "Furniture",
                          InventoryItem.UnitOfMeasure.UNIT, 3, 8);
        
        created += seedItem(businessId, "Filing Cabinet 4-Drawer", "CABINET-4DR",
                          "Metal 4-drawer filing cabinet", "Furniture",
                          InventoryItem.UnitOfMeasure.UNIT, 2, 5);
        
        // Network Equipment
        created += seedItem(businessId, "Network Switch 24-Port", "SWITCH-24P",
                          "Gigabit Ethernet 24-port switch", "Network",
                          InventoryItem.UnitOfMeasure.UNIT, 2, 5);
        
        created += seedItem(businessId, "WiFi Router Dual-Band", "ROUTER-WIFI-DB",
                          "Dual-band wireless router AC1900", "Network",
                          InventoryItem.UnitOfMeasure.UNIT, 3, 8);
        
        created += seedItem(businessId, "CAT6 Ethernet Cable 10m", "CABLE-CAT6-10M",
                          "CAT6 Ethernet cable 10 meters", "Network",
                          InventoryItem.UnitOfMeasure.UNIT, 15, 30);
        
        // Storage & Accessories
        created += seedItem(businessId, "External Hard Drive 1TB", "HDD-EXT-1TB",
                          "Portable external hard drive 1TB USB 3.0", "Storage",
                          InventoryItem.UnitOfMeasure.UNIT, 5, 12);
        
        created += seedItem(businessId, "Laptop Bag Professional", "BAG-LAPTOP-PRO",
                          "Professional laptop bag 15.6 inch", "Accessories",
                          InventoryItem.UnitOfMeasure.UNIT, 8, 15);
        
        created += seedItem(businessId, "HDMI Cable 2m", "CABLE-HDMI-2M",
                          "HDMI 2.0 cable 2 meters", "Accessories",
                          InventoryItem.UnitOfMeasure.UNIT, 12, 25);
        
        created += seedItem(businessId, "Keyboard Wireless", "KEYBOARD-WIRELESS",
                          "Wireless keyboard with numeric keypad", "Accessories",
                          InventoryItem.UnitOfMeasure.UNIT, 6, 15);
        
        created += seedItem(businessId, "Webcam HD 1080p", "WEBCAM-1080P",
                          "Full HD 1080p webcam with microphone", "Electronics",
                          InventoryItem.UnitOfMeasure.UNIT, 4, 10);
        
        created += seedItem(businessId, "Surge Protector 6-Outlet", "SURGE-6OUT",
                          "6-outlet surge protector power strip", "Electronics",
                          InventoryItem.UnitOfMeasure.UNIT, 10, 20);
        
        log.info("Created {} new inventory items", created);
        
        // Get all item IDs
        List<InventoryItem> allItems = itemRepository.findByBusinessId(businessId);
        return allItems.stream().map(InventoryItem::getId).toList();
    }
    
    private int seedItem(UUID businessId, String name, String sku, String description,
                        String category, InventoryItem.UnitOfMeasure unitOfMeasure,
                        int reorderPoint, int reorderQty) {
        // Find existing by SKU
        Optional<InventoryItem> existing = itemRepository.findBySkuAndBusinessId(sku, businessId);
        
        if (existing.isPresent()) {
            log.debug("Inventory item already exists: {}", name);
            return 0;
        }
        
        // Create new item
        InventoryItem item = new InventoryItem(name, businessId, unitOfMeasure, DEFAULT_USER_ID);
        item.setSku(sku);
        item.setDescription(description);
        item.setCategory(category);
        item.setReorderPoint(reorderPoint);
        item.setReorderQuantity(reorderQty);
        
        itemRepository.save(item);
        log.info("Created inventory item: {} ({})", name, sku);
        
        return 1;
    }
    
    private void seedStockLevels(UUID businessId, List<UUID> itemIds, List<UUID> warehouseIds) {
        log.info("Seeding stock levels...");
        
        int created = 0;
        
        // Create stock levels for each item at each warehouse
        for (UUID itemId : itemIds) {
            for (int i = 0; i < warehouseIds.size(); i++) {
                UUID warehouseId = warehouseIds.get(i);
                
                // Check if stock level already exists
                Optional<StockLevel> existing = stockLevelRepository.findByItemAndWarehouse(itemId, warehouseId);
                
                if (existing.isPresent()) {
                    continue; // Skip if already exists
                }
                
                // Create stock level with varying quantities
                BigDecimal quantity;
                if (i == 0) { // Main warehouse - high stock
                    quantity = new BigDecimal("50.000");
                } else if (i == 1) { // Secondary - medium stock
                    quantity = new BigDecimal("25.000");
                } else { // Returns - low stock
                    quantity = new BigDecimal("5.000");
                }
                
                StockLevel stockLevel = new StockLevel(itemId, warehouseId, businessId);
                stockLevel.setQuantityOnHand(quantity);
                stockLevel.setQuantityReserved(BigDecimal.ZERO);
                
                stockLevelRepository.save(stockLevel);
                created++;
            }
        }
        
        log.info("Created {} stock level records", created);
    }
    
    private void seedStockMovements(UUID businessId, List<UUID> itemIds, List<UUID> warehouseIds) {
        log.info("Seeding stock movements...");
        
        int created = 0;
        
        // Only seed movements if items and warehouses exist
        if (itemIds.isEmpty() || warehouseIds.isEmpty()) {
            log.warn("No items or warehouses found, skipping movement seeding");
            return;
        }
        
        // Sample a few items and warehouses for movement history
        UUID sampleItemId = itemIds.get(0);
        UUID mainWarehouse = warehouseIds.get(0);
        UUID secondaryWarehouse = warehouseIds.size() > 1 ? warehouseIds.get(1) : mainWarehouse;
        
        // Purchase movements (incoming stock)
        created += seedMovement(businessId, sampleItemId, mainWarehouse,
                               StockMovement.MovementType.PURCHASE,
                               new BigDecimal("100.000"), new BigDecimal("50.00"),
                               "PO-2024-001", "Initial stock purchase");
        
        created += seedMovement(businessId, sampleItemId, secondaryWarehouse,
                               StockMovement.MovementType.PURCHASE,
                               new BigDecimal("50.000"), new BigDecimal("50.00"),
                               "PO-2024-002", "Secondary warehouse stock");
        
        // Sale movements (outgoing stock)
        created += seedMovement(businessId, sampleItemId, mainWarehouse,
                               StockMovement.MovementType.SALE,
                               new BigDecimal("30.000"), null,
                               "INV-2024-001", "Customer order fulfillment");
        
        // Adjustment movements
        created += seedMovement(businessId, sampleItemId, mainWarehouse,
                               StockMovement.MovementType.ADJUSTMENT_IN,
                               new BigDecimal("5.000"), null,
                               "ADJ-001", "Found extra units during count");
        
        // Transfer movements (between warehouses)
        created += seedMovement(businessId, sampleItemId, mainWarehouse,
                               StockMovement.MovementType.TRANSFER_OUT,
                               new BigDecimal("10.000"), null,
                               "TRF-001", "Transfer to secondary warehouse");
        
        created += seedMovement(businessId, sampleItemId, secondaryWarehouse,
                               StockMovement.MovementType.TRANSFER_IN,
                               new BigDecimal("10.000"), null,
                               "TRF-001", "Transfer from main warehouse");
        
        log.info("Created {} stock movements", created);
    }
    
    private int seedMovement(UUID businessId, UUID itemId, UUID warehouseId,
                            StockMovement.MovementType movementType, BigDecimal quantity,
                            BigDecimal unitCost, String reference, String notes) {
        // Create movement (movements are not checked for duplicates as they're historical)
        StockMovement movement = new StockMovement(
            itemId, warehouseId, businessId,
            movementType, quantity, DEFAULT_USER_ID
        );
        
        if (unitCost != null) {
            movement.setUnitCost(unitCost);
        }
        
        if (reference != null) {
            movement.addReference(reference);
        }
        
        if (notes != null) {
            movement.addNotes(notes);
        }
        
        movementRepository.save(movement);
        log.debug("Created stock movement: {} - {}", movementType, quantity);
        
        return 1;
    }
}

