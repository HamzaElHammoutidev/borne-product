package com.bizsecure.portal.repository;

import com.bizsecure.portal.module.business.infrastructure.persistence.entity.BusinessSettingsEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.UUID;

/**
 * @deprecated Use {@link com.bizsecure.portal.module.business.infrastructure.persistence.repository.BusinessSettingsJpaRepository} instead
 * This repository is kept for backward compatibility only
 */
@Deprecated
@Repository
public interface BusinessSettingsRepository extends JpaRepository<BusinessSettingsEntity, UUID> {
    
    @Query("SELECT bs FROM BusinessSettingsEntity bs WHERE bs.businessId = :businessId")
    Optional<BusinessSettingsEntity> findByBusinessId(@Param("businessId") UUID businessId);
    
    @Query("SELECT CASE WHEN COUNT(bs) > 0 THEN true ELSE false END FROM BusinessSettingsEntity bs WHERE bs.businessId = :businessId")
    boolean existsByBusinessId(@Param("businessId") UUID businessId);
}
