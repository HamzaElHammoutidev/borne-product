package com.bizsecure.portal.entity;

/**
 * Enum representing the type of product or service.
 * This distinguishes between physical/digital products that require stock management
 * and intangible services that don't require inventory tracking.
 */
public enum ProductType {
    
    /**
     * Physical or digital products that require stock management.
     * These items have inventory quantities and can run out of stock.
     */
    PRODUCT(true),
    
    /**
     * Intangible services that don't require stock management.
     * These are typically billed by time, project, or other non-inventory metrics.
     */
    SERVICE(false);
    
    private final boolean requiresStockManagement;
    
    /**
     * Constructor for ProductType enum.
     * 
     * @param requiresStockManagement whether this type requires stock management
     */
    ProductType(boolean requiresStockManagement) {
        this.requiresStockManagement = requiresStockManagement;
    }
    
    /**
     * Determines if this product type requires stock management.
     * 
     * @return true if stock management is required, false otherwise
     */
    public boolean requiresStockManagement() {
        return requiresStockManagement;
    }
    
    /**
     * Checks if this is a service type.
     * 
     * @return true if this is a SERVICE, false otherwise
     */
    public boolean isService() {
        return this == SERVICE;
    }
    
    /**
     * Checks if this is a product type.
     * 
     * @return true if this is a PRODUCT, false otherwise
     */
    public boolean isProduct() {
        return this == PRODUCT;
    }
    
    /**
     * Returns a human-readable description of the product type.
     * 
     * @return description string
     */
    public String getDescription() {
        return switch (this) {
            case PRODUCT -> "Physical or digital product requiring inventory management";
            case SERVICE -> "Intangible service billed by time or project";
        };
    }
    
    /**
     * Returns the default stock quantity for this product type.
     * 
     * @return default stock quantity (0 for services, null for products)
     */
    public Integer getDefaultStockQuantity() {
        return switch (this) {
            case PRODUCT -> 0; // Products start with 0 stock
            case SERVICE -> null; // Services don't have stock
        };
    }
}