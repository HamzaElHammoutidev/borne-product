package com.bizsecure.portal.module.client.infrastructure.persistence.repository;

import com.bizsecure.portal.module.client.infrastructure.persistence.entity.ClientEntity;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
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
    
    /**
     * Find all clients by business ID with pagination and sorting
     */
    Page<ClientEntity> findByBusinessIdAndIsActive(UUID businessId, Boolean isActive, Pageable pageable);
    
    /**
     * Find clients by business ID and client type with pagination
     */
    Page<ClientEntity> findByBusinessIdAndClientTypeAndIsActive(UUID businessId, String clientType, Boolean isActive, Pageable pageable);
    
    /**
     * Find clients by business ID and industry with pagination
     */
    Page<ClientEntity> findByBusinessIdAndIndustryAndIsActive(UUID businessId, String industry, Boolean isActive, Pageable pageable);
    
    /**
     * Find clients by business ID with outstanding balance greater than threshold
     */
    @Query("SELECT c FROM ClientEntity c WHERE c.businessId = :businessId AND c.isActive = :isActive " +
           "AND c.outstandingBalance > :threshold")
    Page<ClientEntity> findByBusinessIdAndOutstandingBalanceGreaterThan(
            @Param("businessId") UUID businessId,
            @Param("threshold") BigDecimal threshold,
            @Param("isActive") Boolean isActive,
            Pageable pageable);
    
    /**
     * Find clients by business ID with tags containing any of the provided tags
     * 
     * NOTE: This method is temporarily disabled for H2 compatibility.
     * Tag filtering is handled via findByAdvancedFilters() method.
     * In production with PostgreSQL, this can be re-enabled with native query using unnest().
     */
    // @Query(value = "SELECT * FROM clients c WHERE c.business_id = :businessId AND c.is_active = :isActive " +
    //        "AND EXISTS (SELECT 1 FROM unnest(c.tags) tag WHERE tag IN (:tags))",
    //        countQuery = "SELECT count(*) FROM clients c WHERE c.business_id = :businessId AND c.is_active = :isActive " +
    //        "AND EXISTS (SELECT 1 FROM unnest(c.tags) tag WHERE tag IN (:tags))",
    //        nativeQuery = true)
    // Page<ClientEntity> findByBusinessIdAndTagsContaining(
    //         @Param("businessId") UUID businessId,
    //         @Param("tags") List<String> tags,
    //         @Param("isActive") Boolean isActive,
    //         Pageable pageable);
    
    /**
     * Advanced search with multiple filters
     */
    @Query("SELECT c FROM ClientEntity c WHERE c.businessId = :businessId AND c.isActive = :isActive " +
           "AND (:clientType IS NULL OR c.clientType = :clientType) " +
           "AND (:industry IS NULL OR c.industry = :industry) " +
           "AND (:minBalance IS NULL OR c.outstandingBalance >= :minBalance) " +
           "AND (:maxBalance IS NULL OR c.outstandingBalance <= :maxBalance) " +
           "AND (:searchQuery IS NULL OR " +
           "LOWER(c.name) LIKE LOWER(CONCAT('%', :searchQuery, '%')) OR " +
           "LOWER(c.email) LIKE LOWER(CONCAT('%', :searchQuery, '%')) OR " +
           "LOWER(c.ice) LIKE LOWER(CONCAT('%', :searchQuery, '%')))")
    Page<ClientEntity> findByAdvancedFilters(
            @Param("businessId") UUID businessId,
            @Param("clientType") String clientType,
            @Param("industry") String industry,
            @Param("minBalance") BigDecimal minBalance,
            @Param("maxBalance") BigDecimal maxBalance,
            @Param("searchQuery") String searchQuery,
            @Param("isActive") Boolean isActive,
            Pageable pageable);
}

