package com.bizsecure.portal.module.catalog.application.port.secondary;

import com.bizsecure.portal.module.catalog.domain.entity.Promotion;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

/**
 * Promotion Repository Port
 * Defines persistence operations for promotions
 */
public interface PromotionRepositoryPort {
    
    /**
     * Save a promotion
     */
    Promotion save(Promotion promotion);
    
    /**
     * Find promotion by ID
     */
    Optional<Promotion> findById(UUID id);
    
    /**
     * Find promotion by ID and business ID
     */
    Optional<Promotion> findByIdAndBusinessId(UUID id, UUID businessId);
    
    /**
     * Find all promotions by business ID
     */
    List<Promotion> findByBusinessId(UUID businessId);
    
    /**
     * Find promotion by code and business ID
     */
    Optional<Promotion> findByCodeAndBusinessId(String code, UUID businessId);
    
    /**
     * Check if promotion code exists
     */
    boolean existsByCodeAndBusinessId(String code, UUID businessId);
    
    /**
     * Find active promotions
     */
    List<Promotion> findActivePromotions(UUID businessId, LocalDateTime now);
    
    /**
     * Find promotions applicable to a product
     */
    List<Promotion> findApplicablePromotions(UUID productId, UUID businessId, LocalDateTime now);
    
    /**
     * Find expired promotions
     */
    List<Promotion> findExpiredPromotions(UUID businessId, LocalDateTime now);
    
    /**
     * Delete promotion
     */
    void delete(Promotion promotion);
}

