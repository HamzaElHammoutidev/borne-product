package com.bizsecure.portal.module.client.infrastructure.persistence.repository;

import com.bizsecure.portal.module.client.infrastructure.persistence.entity.ContactEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

/**
 * Contact JPA Repository
 * 
 * Spring Data JPA repository for ContactEntity persistence operations.
 * 
 * @author BizSecure Engineering Team
 */
@Repository
public interface ContactJpaRepository extends JpaRepository<ContactEntity, UUID> {
    
    /**
     * Find contact by ID and client ID (tenant isolation)
     */
    Optional<ContactEntity> findByIdAndClientId(UUID id, UUID clientId);
    
    /**
     * Find all contacts for a client
     */
    List<ContactEntity> findByClientIdOrderByCreatedAtDesc(UUID clientId);
    
    /**
     * Find all active contacts for a client
     */
    List<ContactEntity> findByClientIdAndIsActiveTrueOrderByCreatedAtDesc(UUID clientId);
    
    /**
     * Find primary contact for a client
     */
    @Query("SELECT c FROM ContactEntity c WHERE c.clientId = :clientId AND c.isPrimary = true AND c.isActive = true")
    Optional<ContactEntity> findPrimaryByClientId(@Param("clientId") UUID clientId);
    
    /**
     * Check if contact exists by ID and client ID
     */
    boolean existsByIdAndClientId(UUID id, UUID clientId);
    
    /**
     * Delete contact by ID and client ID
     */
    void deleteByIdAndClientId(UUID id, UUID clientId);
    
    /**
     * Count contacts for a client
     */
    long countByClientId(UUID clientId);
    
    /**
     * Count active contacts for a client
     */
    long countByClientIdAndIsActiveTrue(UUID clientId);
    
    /**
     * Find all contacts for clients belonging to a business (admin operation)
     * Used for cross-client reporting and admin operations
     */
    @Query("SELECT c FROM ContactEntity c " +
           "WHERE c.clientId IN (SELECT cl.id FROM ClientEntity cl WHERE cl.businessId = :businessId)")
    List<ContactEntity> findByBusinessId(@Param("businessId") UUID businessId);
}

