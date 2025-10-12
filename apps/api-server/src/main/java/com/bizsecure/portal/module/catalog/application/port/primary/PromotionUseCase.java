package com.bizsecure.portal.module.catalog.application.port.primary;

import com.bizsecure.portal.module.catalog.application.dto.CreatePromotionRequest;
import com.bizsecure.portal.module.catalog.application.dto.PromotionResponse;

import java.util.List;
import java.util.UUID;

/**
 * Promotion Use Case Interface
 * Defines primary operations for promotion management
 */
public interface PromotionUseCase {
    
    /**
     * Create a new promotion
     */
    PromotionResponse createPromotion(CreatePromotionRequest request, UUID userId);
    
    /**
     * Get promotion by ID
     */
    PromotionResponse getPromotionById(UUID promotionId, UUID businessId);
    
    /**
     * Get promotion by code
     */
    PromotionResponse getPromotionByCode(String code, UUID businessId);
    
    /**
     * List all promotions for a business
     */
    List<PromotionResponse> listPromotions(UUID businessId);
    
    /**
     * List active promotions
     */
    List<PromotionResponse> listActivePromotions(UUID businessId);
    
    /**
     * List promotions applicable to a product
     */
    List<PromotionResponse> getApplicablePromotions(UUID productId, UUID businessId);
    
    /**
     * Activate promotion
     */
    void activatePromotion(UUID promotionId, UUID businessId);
    
    /**
     * Deactivate promotion
     */
    void deactivatePromotion(UUID promotionId, UUID businessId);
    
    /**
     * Delete promotion
     */
    void deletePromotion(UUID promotionId, UUID businessId, UUID userId);
    
    /**
     * Deactivate expired promotions (cleanup task)
     */
    int deactivateExpiredPromotions(UUID businessId);
}

