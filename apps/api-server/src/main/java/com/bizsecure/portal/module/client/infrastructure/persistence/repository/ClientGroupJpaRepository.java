package com.bizsecure.portal.module.client.infrastructure.persistence.repository;

import com.bizsecure.portal.module.client.infrastructure.persistence.entity.ClientGroupEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

/**
 * ClientGroup JPA Repository
 * 
 * Spring Data JPA repository for ClientGroupEntity persistence operations.
 * 
 * @author BizSecure Engineering Team
 */
@Repository
public interface ClientGroupJpaRepository extends JpaRepository<ClientGroupEntity, UUID> {
    
    /**
     * Find group by ID and business ID (tenant isolation)
     */
    Optional<ClientGroupEntity> findByIdAndBusinessId(UUID id, UUID businessId);
    
    /**
     * Find all groups for a business ordered by sort order
     */
    List<ClientGroupEntity> findByBusinessIdOrderBySortOrderAsc(UUID businessId);
    
    /**
     * Find all active groups for a business
     */
    List<ClientGroupEntity> findByBusinessIdAndIsActiveTrueOrderBySortOrderAsc(UUID businessId);
    
    /**
     * Find group by name and business ID (for uniqueness checking)
     */
    Optional<ClientGroupEntity> findByNameAndBusinessId(String name, UUID businessId);
    
    /**
     * Check if group exists by ID and business ID
     */
    boolean existsByIdAndBusinessId(UUID id, UUID businessId);
    
    /**
     * Check if group name exists for business
     */
    boolean existsByNameAndBusinessId(String name, UUID businessId);
    
    /**
     * Delete group by ID and business ID
     */
    void deleteByIdAndBusinessId(UUID id, UUID businessId);
    
    /**
     * Count groups for a business
     */
    long countByBusinessId(UUID businessId);
    
    /**
     * Count active groups for a business
     */
    long countByBusinessIdAndIsActiveTrue(UUID businessId);
}

