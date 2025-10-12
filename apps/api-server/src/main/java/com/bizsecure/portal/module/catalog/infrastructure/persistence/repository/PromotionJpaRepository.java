package com.bizsecure.portal.module.catalog.infrastructure.persistence.repository;

import com.bizsecure.portal.module.catalog.infrastructure.persistence.entity.PromotionEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

/**
 * Promotion JPA Repository
 * Spring Data JPA interface for promotion persistence
 */
@Repository
public interface PromotionJpaRepository extends JpaRepository<PromotionEntity, UUID> {
    
    /**
     * Find promotion by ID and business ID
     */
    Optional<PromotionEntity> findByIdAndBusinessId(UUID id, UUID businessId);
    
    /**
     * Find all promotions by business ID
     */
    List<PromotionEntity> findAllByBusinessId(UUID businessId);
    
    /**
     * Find promotion by code and business ID
     */
    Optional<PromotionEntity> findByCodeAndBusinessId(String code, UUID businessId);
    
    /**
     * Check if promotion code exists
     */
    boolean existsByCodeAndBusinessId(String code, UUID businessId);
    
    /**
     * Find active promotions for a business
     */
    @Query("SELECT p FROM PromotionEntity p WHERE p.businessId = :businessId " +
           "AND p.isActive = true " +
           "AND p.startDate <= :now " +
           "AND (p.endDate IS NULL OR p.endDate >= :now) " +
           "ORDER BY p.priority DESC")
    List<PromotionEntity> findActivePromotions(
        @Param("businessId") UUID businessId, 
        @Param("now") LocalDateTime now
    );
    
    /**
     * Find promotions applicable to a product
     * Using native query for array operations
     */
    @Query(value = "SELECT * FROM promotions p WHERE p.business_id = :businessId " +
           "AND p.is_active = true " +
           "AND p.start_date <= :now " +
           "AND (p.end_date IS NULL OR p.end_date >= :now) " +
           "AND (p.applicable_to = 'GLOBAL' " +
           "     OR (p.applicable_to = 'PRODUCT' AND :productId = ANY(p.applicable_ids))) " +
           "ORDER BY p.priority DESC", 
           nativeQuery = true)
    List<PromotionEntity> findApplicablePromotions(
        @Param("productId") UUID productId,
        @Param("businessId") UUID businessId,
        @Param("now") LocalDateTime now
    );
    
    /**
     * Find expired promotions
     */
    @Query("SELECT p FROM PromotionEntity p WHERE p.businessId = :businessId " +
           "AND p.endDate < :now " +
           "AND p.isActive = true")
    List<PromotionEntity> findExpiredPromotions(
        @Param("businessId") UUID businessId,
        @Param("now") LocalDateTime now
    );
    
    /**
     * Find stackable promotions
     */
    List<PromotionEntity> findByBusinessIdAndIsStackableTrueAndIsActiveTrueOrderByPriorityDesc(UUID businessId);
}

