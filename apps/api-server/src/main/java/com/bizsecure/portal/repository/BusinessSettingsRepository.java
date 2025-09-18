package com.bizsecure.portal.repository;

import com.bizsecure.portal.entity.BusinessSettings;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface BusinessSettingsRepository extends JpaRepository<BusinessSettings, UUID> {
    
    /**
     * Find business settings by business ID
     */
    @Query("SELECT bs FROM BusinessSettings bs WHERE bs.businessId = :businessId")
    Optional<BusinessSettings> findByBusinessId(@Param("businessId") UUID businessId);
    
    /**
     * Check if business settings exist for a business
     */
    @Query("SELECT COUNT(bs) > 0 FROM BusinessSettings bs WHERE bs.businessId = :businessId")
    boolean existsByBusinessId(@Param("businessId") UUID businessId);
    
    /**
     * Find all business settings for a list of business IDs
     */
    @Query("SELECT bs FROM BusinessSettings bs WHERE bs.businessId IN :businessIds")
    List<BusinessSettings> findByBusinessIdIn(@Param("businessIds") List<UUID> businessIds);
    
    /**
     * Delete business settings by business ID
     */
    @Query("DELETE FROM BusinessSettings bs WHERE bs.businessId = :businessId")
    void deleteByBusinessId(@Param("businessId") UUID businessId);
}
