package com.bizsecure.portal.module.catalog.domain.entity;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Objects;
import java.util.UUID;

/**
 * Promotion Domain Entity
 * Represents a promotional pricing rule with rich domain logic
 * Supports percentage discounts, fixed amounts, and complex conditions
 */
public class Promotion {
    private UUID id;
    private UUID businessId;
    private String name;
    private String description;
    private String code; // Promo code for customer use
    private PromotionType promotionType;
    private ApplicabilityScope applicableTo;
    private List<UUID> applicableIds; // Product or category IDs
    private BigDecimal discountValue; // For FIXED_AMOUNT type
    private BigDecimal discountPercentage; // For PERCENTAGE type
    private LocalDateTime startDate;
    private LocalDateTime endDate;
    private Boolean isStackable;
    private Integer priority; // Higher number = higher priority
    private Boolean isActive;
    private Integer usageLimit; // Max number of times this promotion can be used
    private Integer currentUsageCount;
    
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    private UUID createdBy;
    private UUID updatedBy;
    
    public enum PromotionType {
        PERCENTAGE,           // 20% off
        FIXED_AMOUNT,        // $10 off
        BUY_X_GET_Y,         // Buy 2 get 1 free
        FREE_SHIPPING,       // Free shipping
        BUNDLE_DISCOUNT      // Bundle pricing
    }
    
    public enum ApplicabilityScope {
        ALL_PRODUCTS,        // Apply to all products
        SPECIFIC_PRODUCTS,   // Apply to listed product IDs
        CATEGORY,            // Apply to all products in category
        PRODUCT_TYPE         // Apply to product type (PRODUCT vs SERVICE)
    }
    
    // Constants
    private static final int MAX_NAME_LENGTH = 255;
    private static final int MAX_CODE_LENGTH = 50;
    private static final BigDecimal MAX_DISCOUNT_PERCENTAGE = BigDecimal.valueOf(100);
    
    // Constructor for JPA and adapters
    public Promotion() {}
    
    /**
     * Constructor for creating a new promotion
     */
    public Promotion(String name, UUID businessId, PromotionType type, LocalDateTime startDate, LocalDateTime endDate) {
        validatePromotionName(name);
        validateBusinessId(businessId);
        validatePromotionType(type);
        validateDateRange(startDate, endDate);
        
        this.id = UUID.randomUUID();
        this.name = name.trim();
        this.businessId = businessId;
        this.promotionType = type;
        this.startDate = startDate;
        this.endDate = endDate;
        this.isActive = true;
        this.isStackable = false;
        this.priority = 0;
        this.applicableTo = ApplicabilityScope.ALL_PRODUCTS;
        this.applicableIds = new ArrayList<>();
        this.currentUsageCount = 0;
        this.createdAt = LocalDateTime.now();
        this.updatedAt = LocalDateTime.now();
    }
    
    // ===================== Business Methods =====================
    
    /**
     * Update promotion information
     */
    public void updatePromotionInfo(String name, String description, String code) {
        if (name != null && !name.trim().isEmpty()) {
            validatePromotionName(name);
            this.name = name.trim();
        }
        
        if (description != null) {
            this.description = description.trim();
        }
        
        if (code != null) {
            validatePromotionCode(code);
            this.code = code.trim().toUpperCase();
        }
        
        this.updatedAt = LocalDateTime.now();
    }
    
    /**
     * Set discount percentage (business method)
     */
    public void applyPercentageDiscount(BigDecimal percentage) {
        validateDiscountPercentage(percentage);
        this.discountPercentage = percentage;
        this.discountValue = null; // Clear fixed amount
        this.updatedAt = LocalDateTime.now();
    }
    
    /**
     * Set discount fixed amount (business method)
     */
    public void applyFixedDiscount(BigDecimal amount) {
        validateDiscountAmount(amount);
        this.discountValue = amount;
        this.discountPercentage = null; // Clear percentage
        this.updatedAt = LocalDateTime.now();
    }
    
    /**
     * Set applicability scope
     */
    public void setApplicability(ApplicabilityScope scope, List<UUID> ids) {
        if (scope == null) {
            throw new IllegalArgumentException("Applicability scope cannot be null");
        }
        
        this.applicableTo = scope;
        
        if (scope == ApplicabilityScope.SPECIFIC_PRODUCTS || scope == ApplicabilityScope.CATEGORY) {
            if (ids == null || ids.isEmpty()) {
                throw new IllegalArgumentException("Must specify IDs for " + scope + " scope");
            }
            this.applicableIds = new ArrayList<>(ids);
        } else {
            this.applicableIds = new ArrayList<>();
        }
        
        this.updatedAt = LocalDateTime.now();
    }
    
    /**
     * Update date range
     */
    public void updateDateRange(LocalDateTime startDate, LocalDateTime endDate) {
        validateDateRange(startDate, endDate);
        this.startDate = startDate;
        this.endDate = endDate;
        this.updatedAt = LocalDateTime.now();
    }
    
    /**
     * Activate promotion
     */
    public void activate() {
        if (!isValid()) {
            throw new IllegalStateException("Cannot activate invalid promotion (check dates)");
        }
        this.isActive = true;
        this.updatedAt = LocalDateTime.now();
    }
    
    /**
     * Deactivate promotion
     */
    public void deactivate() {
        this.isActive = false;
        this.updatedAt = LocalDateTime.now();
    }
    
    /**
     * Increment usage count
     */
    public void incrementUsageCount() {
        if (usageLimit != null && currentUsageCount >= usageLimit) {
            throw new IllegalStateException("Promotion usage limit reached");
        }
        this.currentUsageCount = (this.currentUsageCount == null ? 0 : this.currentUsageCount) + 1;
        this.updatedAt = LocalDateTime.now();
    }
    
    /**
     * Calculate discount for a given price
     */
    public BigDecimal calculateDiscount(BigDecimal originalPrice) {
        if (originalPrice == null || originalPrice.compareTo(BigDecimal.ZERO) <= 0) {
            return BigDecimal.ZERO;
        }
        
        if (promotionType == PromotionType.PERCENTAGE && discountPercentage != null) {
            return originalPrice.multiply(discountPercentage)
                .divide(BigDecimal.valueOf(100), 2, BigDecimal.ROUND_HALF_UP);
        }
        
        if (promotionType == PromotionType.FIXED_AMOUNT && discountValue != null) {
            return discountValue.min(originalPrice); // Don't exceed original price
        }
        
        return BigDecimal.ZERO;
    }
    
    /**
     * Check if promotion is currently valid
     */
    public boolean isValid() {
        LocalDateTime now = LocalDateTime.now();
        return startDate != null && endDate != null && 
               now.isAfter(startDate) && now.isBefore(endDate);
    }
    
    /**
     * Check if promotion is expired
     */
    public boolean isExpired() {
        return endDate != null && LocalDateTime.now().isAfter(endDate);
    }
    
    /**
     * Check if promotion has started
     */
    public boolean hasStarted() {
        return startDate != null && LocalDateTime.now().isAfter(startDate);
    }
    
    /**
     * Check if promotion is usable (active, valid dates, usage limit)
     */
    public boolean isUsable() {
        return isActive && isValid() && !isUsageLimitReached();
    }
    
    /**
     * Check if usage limit is reached
     */
    public boolean isUsageLimitReached() {
        return usageLimit != null && currentUsageCount != null && 
               currentUsageCount >= usageLimit;
    }
    
    /**
     * Check if promotion applies to product
     */
    public boolean appliesToProduct(UUID productId) {
        if (applicableTo == ApplicabilityScope.ALL_PRODUCTS) {
            return true;
        }
        
        if (applicableTo == ApplicabilityScope.SPECIFIC_PRODUCTS) {
            return applicableIds != null && applicableIds.contains(productId);
        }
        
        // For category scope, would need category lookup
        return false;
    }
    
    // ===================== Validation Methods =====================
    
    private void validatePromotionName(String name) {
        if (name == null || name.trim().isEmpty()) {
            throw new IllegalArgumentException("Promotion name is required");
        }
        if (name.trim().length() > MAX_NAME_LENGTH) {
            throw new IllegalArgumentException("Promotion name must not exceed " + MAX_NAME_LENGTH + " characters");
        }
    }
    
    private void validateBusinessId(UUID businessId) {
        if (businessId == null) {
            throw new IllegalArgumentException("Business ID is required");
        }
    }
    
    private void validatePromotionType(PromotionType type) {
        if (type == null) {
            throw new IllegalArgumentException("Promotion type is required");
        }
    }
    
    private void validateDateRange(LocalDateTime start, LocalDateTime end) {
        if (start == null) {
            throw new IllegalArgumentException("Start date is required");
        }
        if (end == null) {
            throw new IllegalArgumentException("End date is required");
        }
        if (end.isBefore(start)) {
            throw new IllegalArgumentException("End date must be after start date");
        }
    }
    
    private void validateDiscountPercentage(BigDecimal percentage) {
        if (percentage == null) {
            throw new IllegalArgumentException("Discount percentage cannot be null");
        }
        if (percentage.compareTo(BigDecimal.ZERO) <= 0) {
            throw new IllegalArgumentException("Discount percentage must be greater than zero");
        }
        if (percentage.compareTo(MAX_DISCOUNT_PERCENTAGE) > 0) {
            throw new IllegalArgumentException("Discount percentage cannot exceed 100%");
        }
    }
    
    private void validateDiscountAmount(BigDecimal amount) {
        if (amount == null) {
            throw new IllegalArgumentException("Discount amount cannot be null");
        }
        if (amount.compareTo(BigDecimal.ZERO) <= 0) {
            throw new IllegalArgumentException("Discount amount must be greater than zero");
        }
    }
    
    private void validatePromotionCode(String code) {
        if (code != null && code.trim().length() > MAX_CODE_LENGTH) {
            throw new IllegalArgumentException("Promotion code must not exceed " + MAX_CODE_LENGTH + " characters");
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
    
    public String getDescription() {
        return description;
    }
    
    public void setDescription(String description) {
        this.description = description;
    }
    
    public String getCode() {
        return code;
    }
    
    public void setCode(String code) {
        this.code = code;
    }
    
    public PromotionType getPromotionType() {
        return promotionType;
    }
    
    public void setPromotionType(PromotionType promotionType) {
        this.promotionType = promotionType;
    }
    
    public ApplicabilityScope getApplicableTo() {
        return applicableTo;
    }
    
    public void setApplicableTo(ApplicabilityScope applicableTo) {
        this.applicableTo = applicableTo;
    }
    
    public List<UUID> getApplicableIds() {
        return applicableIds;
    }
    
    public void setApplicableIds(List<UUID> applicableIds) {
        this.applicableIds = applicableIds;
    }
    
    public BigDecimal getDiscountValue() {
        return discountValue;
    }
    
    public void setDiscountValue(BigDecimal discountValue) {
        this.discountValue = discountValue;
    }
    
    public BigDecimal getDiscountPercentage() {
        return discountPercentage;
    }
    
    public void setDiscountPercentage(BigDecimal discountPercentage) {
        this.discountPercentage = discountPercentage;
    }
    
    public LocalDateTime getStartDate() {
        return startDate;
    }
    
    public void setStartDate(LocalDateTime startDate) {
        this.startDate = startDate;
    }
    
    public LocalDateTime getEndDate() {
        return endDate;
    }
    
    public void setEndDate(LocalDateTime endDate) {
        this.endDate = endDate;
    }
    
    public Boolean getIsStackable() {
        return isStackable;
    }
    
    public void setIsStackable(Boolean isStackable) {
        this.isStackable = isStackable;
    }
    
    public Integer getPriority() {
        return priority;
    }
    
    public void setPriority(Integer priority) {
        this.priority = priority;
    }
    
    public Boolean getIsActive() {
        return isActive;
    }
    
    public void setIsActive(Boolean isActive) {
        this.isActive = isActive;
    }
    
    public Integer getUsageLimit() {
        return usageLimit;
    }
    
    public void setUsageLimit(Integer usageLimit) {
        this.usageLimit = usageLimit;
    }
    
    public Integer getCurrentUsageCount() {
        return currentUsageCount;
    }
    
    public void setCurrentUsageCount(Integer currentUsageCount) {
        this.currentUsageCount = currentUsageCount;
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
        Promotion promotion = (Promotion) o;
        return Objects.equals(id, promotion.id);
    }
    
    @Override
    public int hashCode() {
        return Objects.hash(id);
    }
    
    @Override
    public String toString() {
        return "Promotion{" +
                "id=" + id +
                ", businessId=" + businessId +
                ", name='" + name + '\'' +
                ", type=" + promotionType +
                ", discountPercentage=" + discountPercentage +
                ", isActive=" + isActive +
                '}';
    }
}

