package com.bizsecure.portal.module.inventory.domain.entity;

import java.time.LocalDateTime;
import java.util.Objects;
import java.util.UUID;
import java.util.regex.Pattern;

/**
 * WarehouseLocation Domain Entity
 * Represents a physical warehouse or storage location
 * Implements enterprise-level validation and business rules
 */
public class WarehouseLocation {
    private UUID id;
    private UUID businessId;
    private String name;
    private String code;
    private String address;
    private String city;
    private String postalCode;
    private String country;
    private Boolean isPrimary;
    private Integer capacity;
    private Boolean isActive;
    private UUID managerId;
    
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    
    // Validation patterns
    private static final Pattern CODE_PATTERN = Pattern.compile("^[A-Z0-9-]{2,50}$");
    private static final int MAX_NAME_LENGTH = 255;
    private static final int MIN_NAME_LENGTH = 2;
    private static final int MIN_CODE_LENGTH = 2;
    
    // Constructor for JPA and adapters
    public WarehouseLocation() {}
    
    /**
     * Constructor for creating a new warehouse location
     */
    public WarehouseLocation(String name, String code, UUID businessId) {
        validateWarehouseName(name);
        validateWarehouseCode(code);
        validateBusinessId(businessId);
        
        this.id = UUID.randomUUID();
        this.name = name.trim();
        this.code = code.trim().toUpperCase();
        this.businessId = businessId;
        this.isPrimary = false;
        this.isActive = true;
        this.country = "Morocco"; // Default country
        this.createdAt = LocalDateTime.now();
        this.updatedAt = LocalDateTime.now();
    }
    
    // ===================== Business Methods =====================
    
    /**
     * Update warehouse location information
     */
    public void updateLocationInfo(String name, String address, String city, 
                                   String postalCode, String country) {
        if (name != null && !name.trim().isEmpty()) {
            validateWarehouseName(name);
            this.name = name.trim();
        }
        
        if (address != null) {
            this.address = address.trim();
        }
        
        if (city != null) {
            this.city = city.trim();
        }
        
        if (postalCode != null) {
            this.postalCode = postalCode.trim();
        }
        
        if (country != null) {
            this.country = country.trim();
        }
        
        this.updatedAt = LocalDateTime.now();
    }
    
    /**
     * Set storage capacity
     */
    public void setCapacity(Integer capacity) {
        validateCapacity(capacity);
        this.capacity = capacity;
        this.updatedAt = LocalDateTime.now();
    }
    
    /**
     * Assign manager to warehouse
     */
    public void assignManager(UUID managerId) {
        this.managerId = managerId;
        this.updatedAt = LocalDateTime.now();
    }
    
    /**
     * Remove manager from warehouse
     */
    public void removeManager() {
        this.managerId = null;
        this.updatedAt = LocalDateTime.now();
    }
    
    /**
     * Mark warehouse as primary
     * Note: Only one warehouse can be primary per business
     * This validation should be enforced at the service/repository level
     */
    public void markAsPrimary() {
        this.isPrimary = true;
        this.updatedAt = LocalDateTime.now();
    }
    
    /**
     * Unmark warehouse as primary
     */
    public void unmarkAsPrimary() {
        this.isPrimary = false;
        this.updatedAt = LocalDateTime.now();
    }
    
    /**
     * Activate warehouse
     */
    public void activate() {
        this.isActive = true;
        this.updatedAt = LocalDateTime.now();
    }
    
    /**
     * Deactivate warehouse (soft delete)
     */
    public void deactivate() {
        // Cannot deactivate primary warehouse
        if (this.isPrimary) {
            throw new IllegalStateException("Cannot deactivate primary warehouse. Assign another primary warehouse first.");
        }
        this.isActive = false;
        this.updatedAt = LocalDateTime.now();
    }
    
    /**
     * Check if warehouse has capacity information
     */
    public boolean hasCapacityLimit() {
        return capacity != null && capacity > 0;
    }
    
    /**
     * Check if warehouse has manager assigned
     */
    public boolean hasManager() {
        return managerId != null;
    }
    
    // ===================== Validation Methods =====================
    
    private void validateWarehouseName(String name) {
        if (name == null || name.trim().isEmpty()) {
            throw new IllegalArgumentException("Warehouse name is required");
        }
        if (name.trim().length() < MIN_NAME_LENGTH) {
            throw new IllegalArgumentException("Warehouse name must be at least " + MIN_NAME_LENGTH + " characters");
        }
        if (name.trim().length() > MAX_NAME_LENGTH) {
            throw new IllegalArgumentException("Warehouse name must not exceed " + MAX_NAME_LENGTH + " characters");
        }
    }
    
    private void validateWarehouseCode(String code) {
        if (code == null || code.trim().isEmpty()) {
            throw new IllegalArgumentException("Warehouse code is required");
        }
        if (code.trim().length() < MIN_CODE_LENGTH) {
            throw new IllegalArgumentException("Warehouse code must be at least " + MIN_CODE_LENGTH + " characters");
        }
        if (!CODE_PATTERN.matcher(code.trim().toUpperCase()).matches()) {
            throw new IllegalArgumentException("Warehouse code must contain only A-Z, 0-9, and hyphens");
        }
    }
    
    private void validateBusinessId(UUID businessId) {
        if (businessId == null) {
            throw new IllegalArgumentException("Business ID is required");
        }
    }
    
    private void validateCapacity(Integer capacity) {
        if (capacity != null && capacity <= 0) {
            throw new IllegalArgumentException("Capacity must be greater than zero");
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
    
    public String getAddress() {
        return address;
    }
    
    public void setAddress(String address) {
        this.address = address;
    }
    
    public String getCity() {
        return city;
    }
    
    public void setCity(String city) {
        this.city = city;
    }
    
    public String getPostalCode() {
        return postalCode;
    }
    
    public void setPostalCode(String postalCode) {
        this.postalCode = postalCode;
    }
    
    public String getCountry() {
        return country;
    }
    
    public void setCountry(String country) {
        this.country = country;
    }
    
    public Boolean getIsPrimary() {
        return isPrimary;
    }
    
    public void setIsPrimary(Boolean isPrimary) {
        this.isPrimary = isPrimary;
    }
    
    public Integer getCapacity() {
        return capacity;
    }
    
    public Boolean getIsActive() {
        return isActive;
    }
    
    public void setIsActive(Boolean isActive) {
        this.isActive = isActive;
    }
    
    public UUID getManagerId() {
        return managerId;
    }
    
    public void setManagerId(UUID managerId) {
        this.managerId = managerId;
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
    
    @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (o == null || getClass() != o.getClass()) return false;
        WarehouseLocation that = (WarehouseLocation) o;
        return Objects.equals(id, that.id);
    }
    
    @Override
    public int hashCode() {
        return Objects.hash(id);
    }
    
    @Override
    public String toString() {
        return "WarehouseLocation{" +
                "id=" + id +
                ", businessId=" + businessId +
                ", name='" + name + '\'' +
                ", code='" + code + '\'' +
                ", isPrimary=" + isPrimary +
                ", isActive=" + isActive +
                '}';
    }
}

