package com.bizsecure.portal.module.catalog.application.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PromotionResponse {
    
    private UUID id;
    private UUID businessId;
    private String name;
    private String description;
    private String code;
    private String promotionType;
    private BigDecimal discountValue;
    private BigDecimal discountPercentage;
    private String applicableTo;
    private List<UUID> applicableIds;
    private LocalDateTime startDate;
    private LocalDateTime endDate;
    private Boolean isStackable;
    private Integer priority;
    private Integer usageLimit;
    private Integer currentUsageCount;
    private Boolean isActive;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    private UUID createdBy;
    private UUID updatedBy;
    
    // Computed fields
    private Boolean isValid;
    private Boolean isExpired;
    private Boolean isUsable;
}

