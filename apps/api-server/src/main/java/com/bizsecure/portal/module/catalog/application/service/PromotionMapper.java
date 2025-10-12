package com.bizsecure.portal.module.catalog.application.service;

import com.bizsecure.portal.module.catalog.application.dto.CreatePromotionRequest;
import com.bizsecure.portal.module.catalog.application.dto.PromotionResponse;
import com.bizsecure.portal.module.catalog.domain.entity.Promotion;
import com.bizsecure.portal.module.catalog.infrastructure.persistence.entity.PromotionEntity;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

/**
 * Promotion Mapper
 * Maps between promotion domain entities, JPA entities, and DTOs
 */
@Component
public class PromotionMapper {
    
    /**
     * Map CreatePromotionRequest to Promotion domain entity
     */
    public Promotion toDomain(CreatePromotionRequest request) {
        Promotion promotion = new Promotion(
            request.getName(),
            request.getBusinessId(),
            Promotion.PromotionType.valueOf(request.getPromotionType()),
            request.getStartDate(),
            request.getEndDate()
        );
        
        promotion.setDescription(request.getDescription());
        promotion.setCode(request.getCode());
        
        if (request.getDiscountPercentage() != null) {
            promotion.applyPercentageDiscount(request.getDiscountPercentage());
        }
        
        if (request.getDiscountValue() != null) {
            promotion.applyFixedDiscount(request.getDiscountValue());
        }
        
        if (request.getApplicableTo() != null) {
            Promotion.ApplicabilityScope scope = 
                Promotion.ApplicabilityScope.valueOf(request.getApplicableTo());
            promotion.setApplicability(scope, request.getApplicableIds() != null ? 
                request.getApplicableIds() : new ArrayList<>());
        }
        
        if (request.getIsStackable() != null) {
            promotion.setIsStackable(request.getIsStackable());
        }
        
        if (request.getPriority() != null) {
            promotion.setPriority(request.getPriority());
        }
        
        if (request.getUsageLimit() != null) {
            promotion.setUsageLimit(request.getUsageLimit());
        }
        
        return promotion;
    }
    
    /**
     * Map Promotion domain entity to PromotionResponse
     */
    public PromotionResponse toResponse(Promotion promotion) {
        return PromotionResponse.builder()
            .id(promotion.getId())
            .businessId(promotion.getBusinessId())
            .name(promotion.getName())
            .description(promotion.getDescription())
            .code(promotion.getCode())
            .promotionType(promotion.getPromotionType().name())
            .discountValue(promotion.getDiscountValue())
            .discountPercentage(promotion.getDiscountPercentage())
            .applicableTo(promotion.getApplicableTo().name())
            .applicableIds(promotion.getApplicableIds())
            .startDate(promotion.getStartDate())
            .endDate(promotion.getEndDate())
            .isStackable(promotion.getIsStackable())
            .priority(promotion.getPriority())
            .usageLimit(promotion.getUsageLimit())
            .currentUsageCount(promotion.getCurrentUsageCount())
            .isActive(promotion.getIsActive())
            .createdAt(promotion.getCreatedAt())
            .updatedAt(promotion.getUpdatedAt())
            .createdBy(promotion.getCreatedBy())
            .updatedBy(promotion.getUpdatedBy())
            .isValid(promotion.isValid())
            .isExpired(promotion.isExpired())
            .isUsable(promotion.isUsable())
            .build();
    }
    
    /**
     * Map PromotionEntity (JPA) to Promotion (domain)
     */
    public Promotion toDomain(PromotionEntity entity) {
        if (entity == null) {
            return null;
        }
        
        Promotion promotion = new Promotion(
            entity.getName(),
            entity.getBusinessId(),
            Promotion.PromotionType.valueOf(entity.getPromotionType().name()),
            entity.getStartDate(),
            entity.getEndDate()
        );
        
        promotion.setId(entity.getId());
        promotion.setDescription(entity.getDescription());
        promotion.setCode(entity.getCode());
        promotion.setDiscountValue(entity.getDiscountValue());
        promotion.setDiscountPercentage(entity.getDiscountPercentage());
        promotion.setApplicableTo(Promotion.ApplicabilityScope.valueOf(entity.getApplicableTo().name()));
        
        if (entity.getApplicableIds() != null) {
            List<UUID> ids = new ArrayList<>();
            for (UUID id : entity.getApplicableIds()) {
                ids.add(id);
            }
            promotion.setApplicableIds(ids);
        }
        
        promotion.setIsStackable(entity.getIsStackable());
        promotion.setPriority(entity.getPriority());
        promotion.setUsageLimit(entity.getUsageLimit());
        promotion.setCurrentUsageCount(entity.getCurrentUsageCount());
        promotion.setIsActive(entity.getIsActive());
        promotion.setCreatedAt(entity.getCreatedAt());
        promotion.setUpdatedAt(entity.getUpdatedAt());
        promotion.setCreatedBy(entity.getCreatedBy());
        promotion.setUpdatedBy(entity.getUpdatedBy());
        
        return promotion;
    }
    
    /**
     * Map Promotion (domain) to PromotionEntity (JPA)
     */
    public PromotionEntity toEntity(Promotion promotion) {
        if (promotion == null) {
            return null;
        }
        
        PromotionEntity entity = new PromotionEntity();
        entity.setId(promotion.getId());
        entity.setBusinessId(promotion.getBusinessId());
        entity.setName(promotion.getName());
        entity.setDescription(promotion.getDescription());
        entity.setCode(promotion.getCode());
        entity.setPromotionType(PromotionEntity.PromotionTypeEnum.valueOf(promotion.getPromotionType().name()));
        entity.setDiscountValue(promotion.getDiscountValue());
        entity.setDiscountPercentage(promotion.getDiscountPercentage());
        entity.setApplicableTo(PromotionEntity.ApplicabilityScopeEnum.valueOf(promotion.getApplicableTo().name()));
        
        if (promotion.getApplicableIds() != null && !promotion.getApplicableIds().isEmpty()) {
            entity.setApplicableIds(new ArrayList<>(promotion.getApplicableIds()));
        }
        
        entity.setStartDate(promotion.getStartDate());
        entity.setEndDate(promotion.getEndDate());
        entity.setIsStackable(promotion.getIsStackable());
        entity.setPriority(promotion.getPriority());
        entity.setUsageLimit(promotion.getUsageLimit());
        entity.setCurrentUsageCount(promotion.getCurrentUsageCount());
        entity.setIsActive(promotion.getIsActive());
        entity.setCreatedAt(promotion.getCreatedAt());
        entity.setUpdatedAt(promotion.getUpdatedAt());
        entity.setCreatedBy(promotion.getCreatedBy());
        entity.setUpdatedBy(promotion.getUpdatedBy());
        
        return entity;
    }
}

