package com.bizsecure.portal.module.business.infrastructure.persistence.repository;

import com.bizsecure.portal.module.business.infrastructure.persistence.entity.BusinessEntity;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface BusinessJpaRepository extends JpaRepository<BusinessEntity, UUID>, JpaSpecificationExecutor<BusinessEntity> {
    
    /**
     * Find business by owner ID
     */
    Optional<BusinessEntity> findByOwnerId(UUID ownerId);
    
    /**
     * Check if business exists by owner ID
     */
    boolean existsByOwnerId(UUID ownerId);
    
    /**
     * Find business by ICE number
     */
    Optional<BusinessEntity> findByIce(String ice);
    
    /**
     * Check if business exists by ICE
     */
    boolean existsByIce(String ice);
    
    /**
     * Find business by name and owner ID
     */
    Optional<BusinessEntity> findByBusinessNameAndOwnerId(String businessName, UUID ownerId);
    
    /**
     * Find all active businesses
     */
    List<BusinessEntity> findByIsActiveTrue();
    
    /**
     * Find all businesses by subscription status
     */
    List<BusinessEntity> findBySubscriptionStatus(String subscriptionStatus);
    
    /**
     * Find all businesses by subscription plan
     */
    List<BusinessEntity> findBySubscriptionPlan(String subscriptionPlan);
    
    /**
     * Find businesses by country
     */
    List<BusinessEntity> findByCountry(String country);
    
    /**
     * Find businesses by industry
     */
    List<BusinessEntity> findByIndustry(String industry);
    
    /**
     * Search businesses by name (case-insensitive partial match)
     */
    @Query("SELECT b FROM BusinessEntity b WHERE LOWER(b.businessName) LIKE LOWER(CONCAT('%', :searchTerm, '%'))")
    Page<BusinessEntity> searchByBusinessName(@Param("searchTerm") String searchTerm, Pageable pageable);
    
    /**
     * Advanced search with multiple criteria
     */
    @Query("SELECT b FROM BusinessEntity b WHERE " +
           "(:searchTerm IS NULL OR LOWER(b.businessName) LIKE LOWER(CONCAT('%', :searchTerm, '%')) " +
           "OR LOWER(b.email) LIKE LOWER(CONCAT('%', :searchTerm, '%')) " +
           "OR LOWER(b.ice) LIKE LOWER(CONCAT('%', :searchTerm, '%'))) " +
           "AND (:industry IS NULL OR b.industry = :industry) " +
           "AND (:country IS NULL OR b.country = :country) " +
           "AND (:isActive IS NULL OR b.isActive = :isActive) " +
           "AND (:subscriptionStatus IS NULL OR b.subscriptionStatus = :subscriptionStatus)")
    Page<BusinessEntity> advancedSearch(
        @Param("searchTerm") String searchTerm,
        @Param("industry") String industry,
        @Param("country") String country,
        @Param("isActive") Boolean isActive,
        @Param("subscriptionStatus") String subscriptionStatus,
        Pageable pageable
    );
    
    /**
     * Count active businesses
     */
    long countByIsActiveTrue();
    
    /**
     * Count businesses by subscription status
     */
    long countBySubscriptionStatus(String subscriptionStatus);
}
