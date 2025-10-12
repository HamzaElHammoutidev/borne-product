package com.bizsecure.portal.repository;

import com.bizsecure.portal.module.business.infrastructure.persistence.entity.BusinessEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.UUID;

/**
 * @deprecated Use {@link com.bizsecure.portal.module.business.infrastructure.persistence.repository.BusinessJpaRepository} instead
 * This repository is kept for backward compatibility only
 */
@Deprecated
@Repository
public interface BusinessRepository extends JpaRepository<BusinessEntity, UUID> {
    
    @Query("SELECT b FROM BusinessEntity b WHERE b.businessName = :name")
    Optional<BusinessEntity> findByName(@Param("name") String name);
    
    @Query("SELECT CASE WHEN COUNT(b) > 0 THEN true ELSE false END FROM BusinessEntity b WHERE b.businessName = :name")
    boolean existsByName(@Param("name") String name);
    
    @Query("SELECT b FROM BusinessEntity b WHERE b.email = :email")
    Optional<BusinessEntity> findByEmail(@Param("email") String email);
    
    @Query("SELECT b FROM BusinessEntity b WHERE b.taxId = :taxId")
    Optional<BusinessEntity> findByTaxId(@Param("taxId") String taxId);
    
    @Query("SELECT b FROM BusinessEntity b WHERE b.ice = :ice")
    Optional<BusinessEntity> findByIce(@Param("ice") String ice);
    
    @Query("SELECT b FROM BusinessEntity b WHERE b.rc = :rc")
    Optional<BusinessEntity> findByRc(@Param("rc") String rc);
}
