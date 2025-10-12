package com.bizsecure.portal.module.inventory.infrastructure.persistence.repository;

import com.bizsecure.portal.module.inventory.infrastructure.persistence.entity.WarehouseLocationEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

/**
 * JPA Repository for WarehouseLocationEntity
 */
@Repository
public interface WarehouseJpaRepository extends JpaRepository<WarehouseLocationEntity, UUID> {
    
    Optional<WarehouseLocationEntity> findByIdAndBusinessId(UUID id, UUID businessId);
    
    Optional<WarehouseLocationEntity> findByCodeAndBusinessId(String code, UUID businessId);
    
    @Query("SELECT w FROM WarehouseLocationEntity w WHERE w.businessId = :businessId AND w.isPrimary = true")
    Optional<WarehouseLocationEntity> findPrimaryWarehouse(@Param("businessId") UUID businessId);
    
    List<WarehouseLocationEntity> findByBusinessId(UUID businessId);
    
    List<WarehouseLocationEntity> findByBusinessIdAndIsActive(UUID businessId, Boolean isActive);
    
    boolean existsByCodeAndBusinessId(String code, UUID businessId);
    
    long countByBusinessId(UUID businessId);
}

