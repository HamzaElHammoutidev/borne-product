package com.bizsecure.portal.module.client.infrastructure.persistence.repository;

import com.bizsecure.portal.module.client.infrastructure.persistence.entity.ClientEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface ClientJpaRepository extends JpaRepository<ClientEntity, UUID> {
    
    /**
     * Find client by ID and business ID
     */
    Optional<ClientEntity> findByIdAndBusinessId(UUID id, UUID businessId);
    
    /**
     * Find all clients by business ID
     */
    List<ClientEntity> findByBusinessIdOrderByCreatedAtDesc(UUID businessId);
    
    /**
     * Search clients by business ID and query (name, email, or ICE)
     */
    @Query("SELECT c FROM ClientEntity c WHERE c.businessId = :businessId AND " +
           "(LOWER(c.name) LIKE LOWER(CONCAT('%', :query, '%')) OR " +
           "LOWER(c.email) LIKE LOWER(CONCAT('%', :query, '%')) OR " +
           "LOWER(c.ice) LIKE LOWER(CONCAT('%', :query, '%'))) " +
           "ORDER BY c.createdAt DESC")
    List<ClientEntity> searchByBusinessIdAndQuery(@Param("businessId") UUID businessId, 
                                                  @Param("query") String query);
    
    /**
     * Delete client by ID and business ID
     */
    void deleteByIdAndBusinessId(UUID id, UUID businessId);
    
    /**
     * Check if client exists by ID and business ID
     */
    boolean existsByIdAndBusinessId(UUID id, UUID businessId);
    
    /**
     * Count clients by business ID
     */
    long countByBusinessId(UUID businessId);
}

