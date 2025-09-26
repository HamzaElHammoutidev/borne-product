package com.bizsecure.portal.module.invoice.infrastructure.persistence.repository;

import com.bizsecure.portal.module.invoice.infrastructure.persistence.entity.CreditNoteEntity;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface CreditNoteJpaRepository extends JpaRepository<CreditNoteEntity, UUID> {
    
    /**
     * Find all credit notes by business ID
     */
    @Query("SELECT cn FROM CreditNoteEntity cn WHERE cn.businessId = :businessId ORDER BY cn.issueDate DESC, cn.createdAt DESC")
    List<CreditNoteEntity> findByBusinessId(@Param("businessId") UUID businessId);
    
    /**
     * Find all credit notes by business ID with pagination
     */
    @Query("SELECT cn FROM CreditNoteEntity cn WHERE cn.businessId = :businessId ORDER BY cn.issueDate DESC, cn.createdAt DESC")
    Page<CreditNoteEntity> findByBusinessId(@Param("businessId") UUID businessId, Pageable pageable);
    
    /**
     * Find credit note by ID and business ID
     */
    @Query("SELECT cn FROM CreditNoteEntity cn WHERE cn.id = :id AND cn.businessId = :businessId")
    Optional<CreditNoteEntity> findByIdAndBusinessId(@Param("id") UUID id, @Param("businessId") UUID businessId);
    
    /**
     * Find credit notes by business ID and status
     */
    @Query("SELECT cn FROM CreditNoteEntity cn WHERE cn.businessId = :businessId AND cn.status = :status ORDER BY cn.issueDate DESC")
    List<CreditNoteEntity> findByBusinessIdAndStatus(@Param("businessId") UUID businessId, @Param("status") CreditNoteEntity.Status status);
    
    /**
     * Find credit notes by business ID and status with pagination
     */
    @Query("SELECT cn FROM CreditNoteEntity cn WHERE cn.businessId = :businessId AND cn.status = :status ORDER BY cn.issueDate DESC")
    Page<CreditNoteEntity> findByBusinessIdAndStatus(@Param("businessId") UUID businessId, @Param("status") CreditNoteEntity.Status status, Pageable pageable);
    
    /**
     * Find credit notes by business ID and credit type
     */
    @Query("SELECT cn FROM CreditNoteEntity cn WHERE cn.businessId = :businessId AND cn.creditType = :creditType ORDER BY cn.issueDate DESC")
    List<CreditNoteEntity> findByBusinessIdAndCreditType(@Param("businessId") UUID businessId, @Param("creditType") CreditNoteEntity.CreditType creditType);
    
    /**
     * Find credit notes by original invoice ID
     */
    @Query("SELECT cn FROM CreditNoteEntity cn WHERE cn.originalInvoiceId = :originalInvoiceId ORDER BY cn.issueDate DESC")
    List<CreditNoteEntity> findByOriginalInvoiceId(@Param("originalInvoiceId") UUID originalInvoiceId);
    
    /**
     * Find credit notes by business ID and original invoice ID
     */
    @Query("SELECT cn FROM CreditNoteEntity cn WHERE cn.businessId = :businessId AND cn.originalInvoiceId = :originalInvoiceId ORDER BY cn.issueDate DESC")
    List<CreditNoteEntity> findByBusinessIdAndOriginalInvoiceId(@Param("businessId") UUID businessId, @Param("originalInvoiceId") UUID originalInvoiceId);
    
    /**
     * Find credit note by business ID and credit note number
     */
    @Query("SELECT cn FROM CreditNoteEntity cn WHERE cn.businessId = :businessId AND cn.creditNoteNumber = :creditNoteNumber")
    Optional<CreditNoteEntity> findByBusinessIdAndCreditNoteNumber(@Param("businessId") UUID businessId, @Param("creditNoteNumber") String creditNoteNumber);
    
    /**
     * Find credit notes by business ID and issue date range
     */
    @Query("SELECT cn FROM CreditNoteEntity cn WHERE cn.businessId = :businessId AND cn.issueDate BETWEEN :startDate AND :endDate ORDER BY cn.issueDate DESC")
    List<CreditNoteEntity> findByBusinessIdAndIssueDateBetween(@Param("businessId") UUID businessId, @Param("startDate") LocalDate startDate, @Param("endDate") LocalDate endDate);
    
    /**
     * Find credit notes by business ID and issue date range with pagination
     */
    @Query("SELECT cn FROM CreditNoteEntity cn WHERE cn.businessId = :businessId AND cn.issueDate BETWEEN :startDate AND :endDate ORDER BY cn.issueDate DESC")
    Page<CreditNoteEntity> findByBusinessIdAndIssueDateBetween(@Param("businessId") UUID businessId, @Param("startDate") LocalDate startDate, @Param("endDate") LocalDate endDate, Pageable pageable);
    
    /**
     * Find credit notes by created by user
     */
    @Query("SELECT cn FROM CreditNoteEntity cn WHERE cn.businessId = :businessId AND cn.createdBy = :createdBy ORDER BY cn.issueDate DESC")
    List<CreditNoteEntity> findByBusinessIdAndCreatedBy(@Param("businessId") UUID businessId, @Param("createdBy") UUID createdBy);
    
    /**
     * Count credit notes by business ID
     */
    @Query("SELECT COUNT(cn) FROM CreditNoteEntity cn WHERE cn.businessId = :businessId")
    long countByBusinessId(@Param("businessId") UUID businessId);
    
    /**
     * Count credit notes by business ID and status
     */
    @Query("SELECT COUNT(cn) FROM CreditNoteEntity cn WHERE cn.businessId = :businessId AND cn.status = :status")
    long countByBusinessIdAndStatus(@Param("businessId") UUID businessId, @Param("status") CreditNoteEntity.Status status);
    
    /**
     * Count credit notes by business ID and credit type
     */
    @Query("SELECT COUNT(cn) FROM CreditNoteEntity cn WHERE cn.businessId = :businessId AND cn.creditType = :creditType")
    long countByBusinessIdAndCreditType(@Param("businessId") UUID businessId, @Param("creditType") CreditNoteEntity.CreditType creditType);
    
    /**
     * Check if credit note exists by ID and business ID
     */
    @Query("SELECT COUNT(cn) > 0 FROM CreditNoteEntity cn WHERE cn.id = :id AND cn.businessId = :businessId")
    boolean existsByIdAndBusinessId(@Param("id") UUID id, @Param("businessId") UUID businessId);
    
    /**
     * Check if credit note number exists for business
     */
    @Query("SELECT COUNT(cn) > 0 FROM CreditNoteEntity cn WHERE cn.businessId = :businessId AND cn.creditNoteNumber = :creditNoteNumber")
    boolean existsByBusinessIdAndCreditNoteNumber(@Param("businessId") UUID businessId, @Param("creditNoteNumber") String creditNoteNumber);
    
    /**
     * Search credit notes with criteria
     */
    @Query("SELECT cn FROM CreditNoteEntity cn WHERE cn.businessId = :businessId " +
           "AND (:searchTerm IS NULL OR LOWER(cn.creditNoteNumber) LIKE LOWER(CONCAT('%', :searchTerm, '%')) " +
           "OR LOWER(cn.reason) LIKE LOWER(CONCAT('%', :searchTerm, '%')) " +
           "OR LOWER(cn.notes) LIKE LOWER(CONCAT('%', :searchTerm, '%'))) " +
           "AND (:status IS NULL OR cn.status = :status) " +
           "AND (:creditType IS NULL OR cn.creditType = :creditType) " +
           "AND (:startDate IS NULL OR cn.issueDate >= :startDate) " +
           "AND (:endDate IS NULL OR cn.issueDate <= :endDate) " +
           "ORDER BY cn.issueDate DESC")
    List<CreditNoteEntity> searchCreditNotes(@Param("businessId") UUID businessId, 
                                           @Param("searchTerm") String searchTerm,
                                           @Param("status") CreditNoteEntity.Status status,
                                           @Param("creditType") CreditNoteEntity.CreditType creditType,
                                           @Param("startDate") LocalDate startDate,
                                           @Param("endDate") LocalDate endDate);
    
    /**
     * Search credit notes with criteria and pagination
     */
    @Query("SELECT cn FROM CreditNoteEntity cn WHERE cn.businessId = :businessId " +
           "AND (:searchTerm IS NULL OR LOWER(cn.creditNoteNumber) LIKE LOWER(CONCAT('%', :searchTerm, '%')) " +
           "OR LOWER(cn.reason) LIKE LOWER(CONCAT('%', :searchTerm, '%')) " +
           "OR LOWER(cn.notes) LIKE LOWER(CONCAT('%', :searchTerm, '%'))) " +
           "AND (:status IS NULL OR cn.status = :status) " +
           "AND (:creditType IS NULL OR cn.creditType = :creditType) " +
           "AND (:startDate IS NULL OR cn.issueDate >= :startDate) " +
           "AND (:endDate IS NULL OR cn.issueDate <= :endDate) " +
           "ORDER BY cn.issueDate DESC")
    Page<CreditNoteEntity> searchCreditNotes(@Param("businessId") UUID businessId, 
                                           @Param("searchTerm") String searchTerm,
                                           @Param("status") CreditNoteEntity.Status status,
                                           @Param("creditType") CreditNoteEntity.CreditType creditType,
                                           @Param("startDate") LocalDate startDate,
                                           @Param("endDate") LocalDate endDate,
                                           Pageable pageable);
    
    /**
     * Get credit note statistics for a business
     */
    @Query("SELECT " +
           "COUNT(cn) as totalCreditNotes, " +
           "SUM(CASE WHEN cn.status = 'DRAFT' THEN 1 ELSE 0 END) as draftCreditNotes, " +
           "SUM(CASE WHEN cn.status = 'VALIDATED' THEN 1 ELSE 0 END) as validatedCreditNotes, " +
           "SUM(CASE WHEN cn.status = 'CANCELLED' THEN 1 ELSE 0 END) as cancelledCreditNotes, " +
           "SUM(CASE WHEN cn.creditType = 'PRODUCT_RETURN' THEN 1 ELSE 0 END) as productReturnCreditNotes, " +
           "SUM(CASE WHEN cn.creditType = 'FINANCIAL_CREDIT' THEN 1 ELSE 0 END) as financialCreditNotes, " +
           "COALESCE(SUM(cn.totalAmount), 0) as totalAmount, " +
           "COALESCE(SUM(cn.totalVat), 0) as totalVat, " +
           "COALESCE(SUM(cn.subtotal), 0) as subtotal " +
           "FROM CreditNoteEntity cn WHERE cn.businessId = :businessId")
    Object[] getCreditNoteStatistics(@Param("businessId") UUID businessId);
}
