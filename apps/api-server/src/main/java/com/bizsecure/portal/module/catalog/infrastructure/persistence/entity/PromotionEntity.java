package com.bizsecure.portal.module.catalog.infrastructure.persistence.entity;

import jakarta.persistence.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

/**
 * Promotion JPA Entity
 * Maps to the 'promotions' table
 */
@Entity
@Table(name = "promotions")
public class PromotionEntity {
    
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @Column(name = "id")
    private UUID id;
    
    @Column(name = "business_id", nullable = false)
    private UUID businessId;
    
    @Column(name = "name", nullable = false, length = 255)
    private String name;
    
    @Column(name = "description", columnDefinition = "TEXT")
    private String description;
    
    @Column(name = "code", length = 50)
    private String code;
    
    @Column(name = "promotion_type", nullable = false, length = 50)
    @Enumerated(EnumType.STRING)
    private PromotionTypeEnum promotionType;
    
    @Column(name = "discount_value", precision = 10, scale = 2)
    private BigDecimal discountValue;
    
    @Column(name = "discount_percentage", precision = 5, scale = 2)
    private BigDecimal discountPercentage;
    
    @Column(name = "applicable_to", nullable = false, length = 20)
    @Enumerated(EnumType.STRING)
    private ApplicabilityScopeEnum applicableTo;
    
    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "promotion_applicable_ids", joinColumns = @JoinColumn(name = "promotion_id"))
    @Column(name = "applicable_id")
    private List<UUID> applicableIds;
    
    @Column(name = "start_date", nullable = false)
    private LocalDateTime startDate;
    
    @Column(name = "end_date", nullable = false)
    private LocalDateTime endDate;
    
    @Column(name = "is_stackable")
    private Boolean isStackable;
    
    @Column(name = "priority")
    private Integer priority;
    
    @Column(name = "usage_limit")
    private Integer usageLimit;
    
    @Column(name = "current_usage_count")
    private Integer currentUsageCount;
    
    @Column(name = "is_active")
    private Boolean isActive;
    
    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;
    
    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;
    
    @Column(name = "created_by")
    private UUID createdBy;
    
    @Column(name = "updated_by")
    private UUID updatedBy;
    
    public enum PromotionTypeEnum {
        PERCENTAGE, FIXED_AMOUNT, BUY_X_GET_Y, FREE_SHIPPING, BUNDLE_DISCOUNT
    }
    
    public enum ApplicabilityScopeEnum {
        ALL_PRODUCTS, SPECIFIC_PRODUCTS, CATEGORY, PRODUCT_TYPE
    }
    
    @PrePersist
    protected void onCreate() {
        if (createdAt == null) {
            createdAt = LocalDateTime.now();
        }
        if (updatedAt == null) {
            updatedAt = LocalDateTime.now();
        }
        if (isActive == null) {
            isActive = true;
        }
        if (isStackable == null) {
            isStackable = false;
        }
        if (priority == null) {
            priority = 0;
        }
        if (currentUsageCount == null) {
            currentUsageCount = 0;
        }
    }
    
    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
    }
    
    // Getters and Setters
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
    
    public PromotionTypeEnum getPromotionType() {
        return promotionType;
    }
    
    public void setPromotionType(PromotionTypeEnum promotionType) {
        this.promotionType = promotionType;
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
    
    public ApplicabilityScopeEnum getApplicableTo() {
        return applicableTo;
    }
    
    public void setApplicableTo(ApplicabilityScopeEnum applicableTo) {
        this.applicableTo = applicableTo;
    }
    
    public List<UUID> getApplicableIds() {
        return applicableIds;
    }
    
    public void setApplicableIds(List<UUID> applicableIds) {
        this.applicableIds = applicableIds != null ? applicableIds : new ArrayList<>();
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
    
    public Boolean getIsActive() {
        return isActive;
    }
    
    public void setIsActive(Boolean isActive) {
        this.isActive = isActive;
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
}

