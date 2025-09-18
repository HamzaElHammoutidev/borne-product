package com.bizsecure.portal.module.invoice.infrastructure.persistence.repository;

import com.bizsecure.portal.module.invoice.infrastructure.persistence.entity.InvoiceEntity;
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
public interface InvoiceJpaRepository extends JpaRepository<InvoiceEntity, UUID> {
    
    // Basic queries
    Optional<InvoiceEntity> findByIdAndBusinessId(UUID id, UUID businessId);
    
    List<InvoiceEntity> findByBusinessId(UUID businessId);
    
    Page<InvoiceEntity> findByBusinessId(UUID businessId, Pageable pageable);
    
    void deleteByIdAndBusinessId(UUID id, UUID businessId);
    
    // Status-based queries
    List<InvoiceEntity> findByBusinessIdAndStatus(UUID businessId, InvoiceEntity.InvoiceStatus status);
    
    Page<InvoiceEntity> findByBusinessIdAndStatus(UUID businessId, InvoiceEntity.InvoiceStatus status, Pageable pageable);
    
    long countByBusinessIdAndStatus(UUID businessId, InvoiceEntity.InvoiceStatus status);
    
    // Client-based queries
    List<InvoiceEntity> findByBusinessIdAndClientId(UUID businessId, UUID clientId);
    
    Page<InvoiceEntity> findByBusinessIdAndClientId(UUID businessId, UUID clientId, Pageable pageable);
    
    // Quote-based queries
    List<InvoiceEntity> findByBusinessIdAndQuoteId(UUID businessId, UUID quoteId);
    
    // Invoice number queries
    Optional<InvoiceEntity> findByBusinessIdAndInvoiceNumber(UUID businessId, String invoiceNumber);
    
    boolean existsByBusinessIdAndInvoiceNumber(UUID businessId, String invoiceNumber);
    
    // Date range queries
    List<InvoiceEntity> findByBusinessIdAndIssueDateBetween(UUID businessId, LocalDate startDate, LocalDate endDate);
    
    List<InvoiceEntity> findByBusinessIdAndDueDateBetween(UUID businessId, LocalDate startDate, LocalDate endDate);
    
    // Overdue invoices
    @Query("SELECT i FROM InvoiceEntity i WHERE i.businessId = :businessId " +
           "AND i.status = 'SENT' AND i.dueDate < :currentDate AND i.paidAmount < i.totalAmount")
    List<InvoiceEntity> findOverdueInvoices(@Param("businessId") UUID businessId, @Param("currentDate") LocalDate currentDate);
    
    // Invoices due soon
    @Query("SELECT i FROM InvoiceEntity i WHERE i.businessId = :businessId " +
           "AND i.status = 'SENT' AND i.dueDate BETWEEN :fromDate AND :toDate")
    List<InvoiceEntity> findInvoicesDueSoon(@Param("businessId") UUID businessId, 
                                           @Param("fromDate") LocalDate fromDate, 
                                           @Param("toDate") LocalDate toDate);
    
    // Unpaid invoices
    @Query("SELECT i FROM InvoiceEntity i WHERE i.businessId = :businessId " +
           "AND i.paidAmount = 0 AND i.status IN ('SENT', 'OVERDUE')")
    List<InvoiceEntity> findUnpaidInvoices(@Param("businessId") UUID businessId);
    
    // Partially paid invoices
    @Query("SELECT i FROM InvoiceEntity i WHERE i.businessId = :businessId " +
           "AND i.paidAmount > 0 AND i.paidAmount < i.totalAmount")
    List<InvoiceEntity> findPartiallyPaidInvoices(@Param("businessId") UUID businessId);
    
    // Statistics queries
    @Query("SELECT COUNT(i) FROM InvoiceEntity i WHERE i.businessId = :businessId")
    long countByBusinessId(@Param("businessId") UUID businessId);
    
    @Query("SELECT SUM(i.totalAmount) FROM InvoiceEntity i WHERE i.businessId = :businessId")
    Double sumTotalAmountByBusinessId(@Param("businessId") UUID businessId);
    
    @Query("SELECT SUM(i.paidAmount) FROM InvoiceEntity i WHERE i.businessId = :businessId")
    Double sumPaidAmountByBusinessId(@Param("businessId") UUID businessId);
    
    @Query("SELECT AVG(i.totalAmount) FROM InvoiceEntity i WHERE i.businessId = :businessId")
    Double averageInvoiceValueByBusinessId(@Param("businessId") UUID businessId);
    
    // Recent invoices
    @Query("SELECT i FROM InvoiceEntity i WHERE i.businessId = :businessId " +
           "ORDER BY i.createdAt DESC")
    List<InvoiceEntity> findRecentInvoices(@Param("businessId") UUID businessId, Pageable pageable);
    
    // Search by invoice number (partial match)
    @Query("SELECT i FROM InvoiceEntity i WHERE i.businessId = :businessId " +
           "AND LOWER(i.invoiceNumber) LIKE LOWER(CONCAT('%', :searchTerm, '%'))")
    List<InvoiceEntity> findByBusinessIdAndInvoiceNumberContaining(@Param("businessId") UUID businessId, 
                                                                  @Param("searchTerm") String searchTerm);
    
    // Complex search
    @Query("SELECT i FROM InvoiceEntity i WHERE i.businessId = :businessId " +
           "AND (:status IS NULL OR i.status = :status) " +
           "AND (:clientId IS NULL OR i.clientId = :clientId) " +
           "AND (:startDate IS NULL OR i.issueDate >= :startDate) " +
           "AND (:endDate IS NULL OR i.issueDate <= :endDate)")
    List<InvoiceEntity> findByBusinessIdAndFilters(@Param("businessId") UUID businessId,
                                                   @Param("status") InvoiceEntity.InvoiceStatus status,
                                                   @Param("clientId") UUID clientId,
                                                   @Param("startDate") LocalDate startDate,
                                                   @Param("endDate") LocalDate endDate);
}
