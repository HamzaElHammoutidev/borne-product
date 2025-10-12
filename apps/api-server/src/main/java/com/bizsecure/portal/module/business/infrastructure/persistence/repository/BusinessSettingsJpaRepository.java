package com.bizsecure.portal.module.business.infrastructure.persistence.repository;

import com.bizsecure.portal.module.business.infrastructure.persistence.entity.BusinessSettingsEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.UUID;

/**
 * JPA Repository for BusinessSettings
 * Provides data access for business configuration
 */
@Repository
public interface BusinessSettingsJpaRepository extends JpaRepository<BusinessSettingsEntity, UUID> {
    
    /**
     * Find settings by business ID
     * This is the primary lookup method
     */
    @Query("SELECT bs FROM BusinessSettingsEntity bs WHERE bs.businessId = :businessId")
    Optional<BusinessSettingsEntity> findByBusinessId(@Param("businessId") UUID businessId);
    
    /**
     * Check if settings exist for a business
     */
    @Query("SELECT CASE WHEN COUNT(bs) > 0 THEN true ELSE false END FROM BusinessSettingsEntity bs WHERE bs.businessId = :businessId")
    boolean existsByBusinessId(@Param("businessId") UUID businessId);
    
    /**
     * Delete settings by business ID
     * Used when a business is deleted (cascade)
     */
    void deleteByBusinessId(UUID businessId);
    
    /**
     * Count businesses with multi-currency enabled
     * For analytics/reporting
     */
    @Query("SELECT COUNT(bs) FROM BusinessSettingsEntity bs WHERE bs.enableMultiCurrency = true")
    long countMultiCurrencyEnabled();
    
    /**
     * Count businesses by default currency
     * For analytics/reporting
     */
    @Query("SELECT COUNT(bs) FROM BusinessSettingsEntity bs WHERE bs.defaultCurrency = :currency")
    long countByCurrency(@Param("currency") String currency);
}

