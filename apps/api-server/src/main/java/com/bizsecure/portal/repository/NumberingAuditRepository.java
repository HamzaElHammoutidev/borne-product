package com.bizsecure.portal.repository;

import com.bizsecure.portal.entity.NumberingAudit;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Repository
public interface NumberingAuditRepository extends JpaRepository<NumberingAudit, UUID> {
    
    /**
     * Find audit records by business ID
     */
    List<NumberingAudit> findByBusinessIdOrderByCreatedAtDesc(UUID businessId);
    
    /**
     * Find audit records by business ID with pagination
     */
    Page<NumberingAudit> findByBusinessIdOrderByCreatedAtDesc(UUID businessId, Pageable pageable);
    
    /**
     * Find audit records by business ID and document type
     */
    List<NumberingAudit> findByBusinessIdAndDocTypeOrderByCreatedAtDesc(UUID businessId, NumberingAudit.DocumentType docType);
    
    /**
     * Find audit records by business ID and action
     */
    List<NumberingAudit> findByBusinessIdAndActionOrderByCreatedAtDesc(UUID businessId, NumberingAudit.AuditAction action);
    
    /**
     * Find audit records by business ID, document type, and action
     */
    List<NumberingAudit> findByBusinessIdAndDocTypeAndActionOrderByCreatedAtDesc(
        UUID businessId, 
        NumberingAudit.DocumentType docType, 
        NumberingAudit.AuditAction action
    );
    
    /**
     * Find audit records by actor ID
     */
    List<NumberingAudit> findByActorIdOrderByCreatedAtDesc(UUID actorId);
    
    /**
     * Find audit records by actor role
     */
    List<NumberingAudit> findByActorRoleOrderByCreatedAtDesc(NumberingAudit.ActorRole actorRole);
    
    /**
     * Find audit records within a date range
     */
    @Query("SELECT na FROM NumberingAudit na WHERE na.businessId = :businessId AND na.createdAt BETWEEN :startDate AND :endDate ORDER BY na.createdAt DESC")
    List<NumberingAudit> findByBusinessIdAndCreatedAtBetween(
        @Param("businessId") UUID businessId, 
        @Param("startDate") LocalDateTime startDate, 
        @Param("endDate") LocalDateTime endDate
    );
    
    /**
     * Find audit records for a specific sequence
     */
    List<NumberingAudit> findBySequenceIdOrderByCreatedAtDesc(UUID sequenceId);
    
    /**
     * Find audit records for a specific document number
     */
    List<NumberingAudit> findByDocumentNumberIdOrderByCreatedAtDesc(UUID documentNumberId);
    
    /**
     * Count audit records by business ID and action
     */
    @Query("SELECT COUNT(na) FROM NumberingAudit na WHERE na.businessId = :businessId AND na.action = :action")
    Long countByBusinessIdAndAction(@Param("businessId") UUID businessId, @Param("action") NumberingAudit.AuditAction action);
    
    /**
     * Find recent audit records for a business (last N records)
     */
    @Query("SELECT na FROM NumberingAudit na WHERE na.businessId = :businessId ORDER BY na.createdAt DESC")
    List<NumberingAudit> findTop10ByBusinessIdOrderByCreatedAtDesc(@Param("businessId") UUID businessId);
    
    /**
     * Find audit records by IP address (for security monitoring)
     */
    List<NumberingAudit> findByIpAddressOrderByCreatedAtDesc(String ipAddress);
    
    /**
     * Find audit records for a specific user within date range
     */
    @Query("SELECT na FROM NumberingAudit na WHERE na.actorId = :actorId AND na.createdAt BETWEEN :startDate AND :endDate ORDER BY na.createdAt DESC")
    List<NumberingAudit> findByActorIdAndCreatedAtBetween(
        @Param("actorId") UUID actorId, 
        @Param("startDate") LocalDateTime startDate, 
        @Param("endDate") LocalDateTime endDate
    );
    
    /**
     * Find audit records with pagination and filtering
     */
    @Query("SELECT na FROM NumberingAudit na WHERE na.businessId = :businessId " +
           "AND (:docType IS NULL OR na.docType = :docType) " +
           "AND (:action IS NULL OR na.action = :action) " +
           "AND (:actorId IS NULL OR na.actorId = :actorId) " +
           "ORDER BY na.createdAt DESC")
    Page<NumberingAudit> findByBusinessIdWithFilters(
        @Param("businessId") UUID businessId,
        @Param("docType") NumberingAudit.DocumentType docType,
        @Param("action") NumberingAudit.AuditAction action,
        @Param("actorId") UUID actorId,
        Pageable pageable
    );

    /**
     * Find audit records by sequence ID with pagination
     */
    Page<NumberingAudit> findBySequenceIdOrderByCreatedAtDesc(UUID sequenceId, Pageable pageable);

    /**
     * Find audit records by actor ID with pagination
     */
    Page<NumberingAudit> findByActorIdOrderByCreatedAtDesc(UUID actorId, Pageable pageable);

    /**
     * Find audit records within date range with pagination
     */
    Page<NumberingAudit> findByBusinessIdAndCreatedAtBetweenOrderByCreatedAtDesc(
        UUID businessId, LocalDateTime startDate, LocalDateTime endDate, Pageable pageable);

    /**
     * Find audit records by action with pagination
     */
    Page<NumberingAudit> findByBusinessIdAndActionOrderByCreatedAtDesc(
        UUID businessId, NumberingAudit.AuditAction action, Pageable pageable);

    /**
     * Count audit records by business ID
     */
    long countByBusinessId(UUID businessId);

    /**
     * Count audit records by business ID and date after
     */
    long countByBusinessIdAndCreatedAtAfter(UUID businessId, LocalDateTime date);
}
