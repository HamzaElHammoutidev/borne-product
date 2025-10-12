package com.bizsecure.portal.module.catalog.domain.entity;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.Objects;
import java.util.UUID;
import java.util.regex.Pattern;

/**
 * Product Domain Entity
 * Represents a product or service with rich domain logic
 * Implements enterprise-level validation and business rules
 */
public class Product {
    private UUID id;
    private UUID businessId;
    private UUID categoryId;
    private String name;
    private String code;
    private String sku;
    private String description;
    private ProductType type;
    private BigDecimal unitPrice;
    private BigDecimal costPrice;
    private String unit;
    private Integer vatRate;
    private Integer stockQuantity;
    private Integer stockAlertThreshold;
    private Boolean isActive;
    private Boolean trackInventory;
    private String barcode;
    private String brand;
    private String supplier;
    
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    private UUID createdBy;
    private UUID updatedBy;
    
    // Validation patterns
    private static final Pattern SKU_PATTERN = Pattern.compile("^[A-Z0-9-]{3,50}$");
    private static final Pattern BARCODE_PATTERN = Pattern.compile("^[0-9]{8,13}$");
    
    // Constants
    private static final BigDecimal MIN_PRICE = BigDecimal.ZERO;
    private static final BigDecimal MAX_PRICE = new BigDecimal("999999.99");
    private static final int MAX_NAME_LENGTH = 255;
    private static final int MAX_DESCRIPTION_LENGTH = 5000;
    
    public enum ProductType {
        PRODUCT, SERVICE, BUNDLE, DIGITAL
    }
    
    // Constructor for JPA and adapters
    public Product() {}
    
    /**
     * Constructor for creating a new product
     */
    public Product(String name, BigDecimal unitPrice, UUID businessId, ProductType type) {
        validateProductName(name);
        validateUnitPrice(unitPrice);
        validateBusinessId(businessId);
        validateProductType(type);
        
        this.id = UUID.randomUUID();
        this.name = name.trim();
        this.unitPrice = unitPrice;
        this.businessId = businessId;
        this.type = type;
        this.isActive = true;
        this.trackInventory = (type == ProductType.PRODUCT);
        this.stockQuantity = 0;
        this.vatRate = 20; // Default Moroccan VAT
        this.unit = "piece";
        this.createdAt = LocalDateTime.now();
        this.updatedAt = LocalDateTime.now();
    }
    
    // ===================== Business Methods =====================
    
    /**
     * Update product information
     */
    public void updateProductInfo(String name, String description, BigDecimal unitPrice,
                                  BigDecimal costPrice, Integer vatRate) {
        if (name != null && !name.trim().isEmpty()) {
            validateProductName(name);
            this.name = name.trim();
        }
        
        if (description != null) {
            validateDescription(description);
            this.description = description.trim();
        }
        
        if (unitPrice != null) {
            validateUnitPrice(unitPrice);
            this.unitPrice = unitPrice;
        }
        
        if (costPrice != null) {
            validateCostPrice(costPrice);
            this.costPrice = costPrice;
        }
        
        if (vatRate != null) {
            validateVatRate(vatRate);
            this.vatRate = vatRate;
        }
        
        this.updatedAt = LocalDateTime.now();
    }
    
    /**
     * Update inventory information
     */
    public void updateInventory(Integer stockQuantity, Integer stockAlertThreshold, Boolean trackInventory) {
        if (!canTrackInventory()) {
            throw new IllegalStateException("Cannot track inventory for service type products");
        }
        
        if (stockQuantity != null) {
            validateStockQuantity(stockQuantity);
            this.stockQuantity = stockQuantity;
        }
        
        if (stockAlertThreshold != null) {
            validateStockAlertThreshold(stockAlertThreshold);
            this.stockAlertThreshold = stockAlertThreshold;
        }
        
        if (trackInventory != null) {
            this.trackInventory = trackInventory;
        }
        
        this.updatedAt = LocalDateTime.now();
    }
    
    /**
     * Adjust stock quantity
     */
    public void adjustStock(Integer adjustment, String reason) {
        if (!canTrackInventory()) {
            throw new IllegalStateException("Cannot adjust stock for service type products");
        }
        
        if (adjustment == null) {
            throw new IllegalArgumentException("Stock adjustment cannot be null");
        }
        
        int newQuantity = this.stockQuantity + adjustment;
        if (newQuantity < 0) {
            throw new IllegalStateException("Stock quantity cannot be negative");
        }
        
        this.stockQuantity = newQuantity;
        this.updatedAt = LocalDateTime.now();
    }
    
    /**
     * Assign to category
     */
    public void assignToCategory(UUID categoryId) {
        if (categoryId == null) {
            throw new IllegalArgumentException("Category ID cannot be null");
        }
        this.categoryId = categoryId;
        this.updatedAt = LocalDateTime.now();
    }
    
    /**
     * Activate product
     */
    public void activate() {
        this.isActive = true;
        this.updatedAt = LocalDateTime.now();
    }
    
    /**
     * Deactivate product (soft delete)
     */
    public void deactivate() {
        this.isActive = false;
        this.updatedAt = LocalDateTime.now();
    }
    
    /**
     * Calculate profit margin
     */
    public BigDecimal calculateProfitMargin() {
        if (costPrice == null || unitPrice == null) {
            return BigDecimal.ZERO;
        }
        return unitPrice.subtract(costPrice);
    }
    
    /**
     * Calculate profit margin percentage
     */
    public BigDecimal calculateProfitMarginPercentage() {
        if (costPrice == null || unitPrice == null || costPrice.compareTo(BigDecimal.ZERO) == 0) {
            return BigDecimal.ZERO;
        }
        BigDecimal margin = calculateProfitMargin();
        return margin.divide(costPrice, 4, BigDecimal.ROUND_HALF_UP).multiply(BigDecimal.valueOf(100));
    }
    
    /**
     * Check if stock is low
     */
    public boolean isStockLow() {
        if (!canTrackInventory() || stockAlertThreshold == null) {
            return false;
        }
        return stockQuantity <= stockAlertThreshold;
    }
    
    /**
     * Check if product can track inventory
     */
    public boolean canTrackInventory() {
        return type == ProductType.PRODUCT && trackInventory;
    }
    
    // ===================== Validation Methods =====================
    
    private void validateProductName(String name) {
        if (name == null || name.trim().isEmpty()) {
            throw new IllegalArgumentException("Product name is required");
        }
        if (name.trim().length() > MAX_NAME_LENGTH) {
            throw new IllegalArgumentException("Product name must not exceed " + MAX_NAME_LENGTH + " characters");
        }
    }
    
    private void validateDescription(String description) {
        if (description != null && description.length() > MAX_DESCRIPTION_LENGTH) {
            throw new IllegalArgumentException("Description must not exceed " + MAX_DESCRIPTION_LENGTH + " characters");
        }
    }
    
    private void validateUnitPrice(BigDecimal price) {
        if (price == null) {
            throw new IllegalArgumentException("Unit price is required");
        }
        if (price.compareTo(MIN_PRICE) <= 0) {
            throw new IllegalArgumentException("Unit price must be greater than zero");
        }
        if (price.compareTo(MAX_PRICE) > 0) {
            throw new IllegalArgumentException("Unit price exceeds maximum allowed value");
        }
    }
    
    private void validateCostPrice(BigDecimal price) {
        if (price != null && price.compareTo(BigDecimal.ZERO) < 0) {
            throw new IllegalArgumentException("Cost price cannot be negative");
        }
    }
    
    private void validateVatRate(Integer rate) {
        if (rate != null && (rate < 0 || rate > 100)) {
            throw new IllegalArgumentException("VAT rate must be between 0 and 100");
        }
    }
    
    private void validateStockQuantity(Integer quantity) {
        if (quantity != null && quantity < 0) {
            throw new IllegalArgumentException("Stock quantity cannot be negative");
        }
    }
    
    private void validateStockAlertThreshold(Integer threshold) {
        if (threshold != null && threshold < 0) {
            throw new IllegalArgumentException("Stock alert threshold cannot be negative");
        }
    }
    
    private void validateBusinessId(UUID businessId) {
        if (businessId == null) {
            throw new IllegalArgumentException("Business ID is required");
        }
    }
    
    private void validateProductType(ProductType type) {
        if (type == null) {
            throw new IllegalArgumentException("Product type is required");
        }
    }
    
    public void validateSku(String sku) {
        if (sku != null && !sku.trim().isEmpty()) {
            if (!SKU_PATTERN.matcher(sku.trim()).matches()) {
                throw new IllegalArgumentException("SKU must be 3-50 characters (A-Z, 0-9, hyphen)");
            }
        }
    }
    
    public void validateBarcode(String barcode) {
        if (barcode != null && !barcode.trim().isEmpty()) {
            if (!BARCODE_PATTERN.matcher(barcode.trim()).matches()) {
                throw new IllegalArgumentException("Barcode must be 8-13 digits");
            }
        }
    }
    
    // ===================== Getters and Setters =====================
    
    public UUID getId() {
        return id;
    }
    
    public void setId(UUID id) {
        this.id = id;
    }
    
    public UUID getBusinessId() {
        return businessId;
    }
    
    public void setBusinessId(UUID businessId) {
        this.businessId = businessId;
    }
    
    public UUID getCategoryId() {
        return categoryId;
    }
    
    public void setCategoryId(UUID categoryId) {
        this.categoryId = categoryId;
    }
    
    public String getName() {
        return name;
    }
    
    public void setName(String name) {
        this.name = name;
    }
    
    public String getCode() {
        return code;
    }
    
    public void setCode(String code) {
        this.code = code;
    }
    
    public String getSku() {
        return sku;
    }
    
    public void setSku(String sku) {
        this.sku = sku;
    }
    
    public String getDescription() {
        return description;
    }
    
    public void setDescription(String description) {
        this.description = description;
    }
    
    public ProductType getType() {
        return type;
    }
    
    public void setType(ProductType type) {
        this.type = type;
    }
    
    public BigDecimal getUnitPrice() {
        return unitPrice;
    }
    
    public void setUnitPrice(BigDecimal unitPrice) {
        this.unitPrice = unitPrice;
    }
    
    public BigDecimal getCostPrice() {
        return costPrice;
    }
    
    public void setCostPrice(BigDecimal costPrice) {
        this.costPrice = costPrice;
    }
    
    public String getUnit() {
        return unit;
    }
    
    public void setUnit(String unit) {
        this.unit = unit;
    }
    
    public Integer getVatRate() {
        return vatRate;
    }
    
    public void setVatRate(Integer vatRate) {
        this.vatRate = vatRate;
    }
    
    public Integer getStockQuantity() {
        return stockQuantity;
    }
    
    public void setStockQuantity(Integer stockQuantity) {
        this.stockQuantity = stockQuantity;
    }
    
    public Integer getStockAlertThreshold() {
        return stockAlertThreshold;
    }
    
    public void setStockAlertThreshold(Integer stockAlertThreshold) {
        this.stockAlertThreshold = stockAlertThreshold;
    }
    
    public Boolean getIsActive() {
        return isActive;
    }
    
    public void setIsActive(Boolean isActive) {
        this.isActive = isActive;
    }
    
    public Boolean getTrackInventory() {
        return trackInventory;
    }
    
    public void setTrackInventory(Boolean trackInventory) {
        this.trackInventory = trackInventory;
    }
    
    public String getBarcode() {
        return barcode;
    }
    
    public void setBarcode(String barcode) {
        this.barcode = barcode;
    }
    
    public String getBrand() {
        return brand;
    }
    
    public void setBrand(String brand) {
        this.brand = brand;
    }
    
    public String getSupplier() {
        return supplier;
    }
    
    public void setSupplier(String supplier) {
        this.supplier = supplier;
    }
    
    public LocalDateTime getCreatedAt() {
        return createdAt;
    }
    
    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }
    
    public LocalDateTime getUpdatedAt() {
        return updatedAt;
    }
    
    public void setUpdatedAt(LocalDateTime updatedAt) {
        this.updatedAt = updatedAt;
    }
    
    public UUID getCreatedBy() {
        return createdBy;
    }
    
    public void setCreatedBy(UUID createdBy) {
        this.createdBy = createdBy;
    }
    
    public UUID getUpdatedBy() {
        return updatedBy;
    }
    
    public void setUpdatedBy(UUID updatedBy) {
        this.updatedBy = updatedBy;
    }
    
    @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (o == null || getClass() != o.getClass()) return false;
        Product product = (Product) o;
        return Objects.equals(id, product.id);
    }
    
    @Override
    public int hashCode() {
        return Objects.hash(id);
    }
    
    @Override
    public String toString() {
        return "Product{" +
                "id=" + id +
                ", businessId=" + businessId +
                ", name='" + name + '\'' +
                ", type=" + type +
                ", unitPrice=" + unitPrice +
                ", isActive=" + isActive +
                '}';
    }
}

