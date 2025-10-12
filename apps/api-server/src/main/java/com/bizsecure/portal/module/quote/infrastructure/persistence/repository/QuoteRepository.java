package com.bizsecure.portal.module.quote.infrastructure.persistence.repository;

import com.bizsecure.portal.module.quote.domain.entity.Quote;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

/**
 * Repository interface for Quote entity
 * Provides data access methods for quote management
 */
@Repository
public interface QuoteRepository extends JpaRepository<Quote, UUID> {

    // Basic CRUD operations
    Optional<Quote> findByIdAndBusinessId(UUID id, UUID businessId);
    
    Page<Quote> findByBusinessId(UUID businessId, Pageable pageable);
    
    List<Quote> findByBusinessId(UUID businessId);
    
    boolean existsByQuoteNumberAndBusinessId(String quoteNumber, UUID businessId);
    
    boolean existsByQuoteNumberAndBusinessIdAndIdNot(String quoteNumber, UUID businessId, UUID id);

    // Client-related queries
    Page<Quote> findByBusinessIdAndClientId(UUID businessId, UUID clientId, Pageable pageable);
    
    List<Quote> findByBusinessIdAndClientId(UUID businessId, UUID clientId);
    
    long countByBusinessIdAndClientId(UUID businessId, UUID clientId);

    // Status-related queries
    Page<Quote> findByBusinessIdAndStatus(UUID businessId, Quote.QuoteStatus status, Pageable pageable);
    
    List<Quote> findByBusinessIdAndStatus(UUID businessId, Quote.QuoteStatus status);
    
    long countByBusinessIdAndStatus(UUID businessId, Quote.QuoteStatus status);

    // Date-related queries
    Page<Quote> findByBusinessIdAndIssueDateBetween(UUID businessId, LocalDate startDate, LocalDate endDate, Pageable pageable);
    
    Page<Quote> findByBusinessIdAndValidUntilBetween(UUID businessId, LocalDate startDate, LocalDate endDate, Pageable pageable);
    
    List<Quote> findByBusinessIdAndValidUntilBefore(UUID businessId, LocalDate date);
    
    List<Quote> findByBusinessIdAndValidUntilBetween(UUID businessId, LocalDate startDate, LocalDate endDate);

    // Amount-related queries
    Page<Quote> findByBusinessIdAndTotalAmountBetween(UUID businessId, BigDecimal minAmount, BigDecimal maxAmount, Pageable pageable);
    
    long countByBusinessIdAndTotalAmountBetween(UUID businessId, BigDecimal minAmount, BigDecimal maxAmount);

    // Featured quotes
    Page<Quote> findByBusinessIdAndIsFeatured(UUID businessId, Boolean isFeatured, Pageable pageable);
    
    List<Quote> findByBusinessIdAndIsFeatured(UUID businessId, Boolean isFeatured);

    // Advanced search with multiple filters
    @Query("SELECT q FROM Quote q WHERE q.businessId = :businessId " +
           "AND (:searchTerm IS NULL OR " +
           "     LOWER(q.quoteNumber) LIKE LOWER(CONCAT('%', :searchTerm, '%')) OR " +
           "     LOWER(q.notes) LIKE LOWER(CONCAT('%', :searchTerm, '%'))) " +
           "AND (:clientId IS NULL OR q.clientId = :clientId) " +
           "AND (:status IS NULL OR q.status = :status) " +
           "AND (:issueDateFrom IS NULL OR q.issueDate >= :issueDateFrom) " +
           "AND (:issueDateTo IS NULL OR q.issueDate <= :issueDateTo) " +
           "AND (:validUntilFrom IS NULL OR q.validUntil >= :validUntilFrom) " +
           "AND (:validUntilTo IS NULL OR q.validUntil <= :validUntilTo) " +
           "AND (:minAmount IS NULL OR q.totalAmount >= :minAmount) " +
           "AND (:maxAmount IS NULL OR q.totalAmount <= :maxAmount) " +
           "AND (:isFeatured IS NULL OR q.isFeatured = :isFeatured) " +
           "AND (:isExpired IS NULL OR " +
           "     (:isExpired = true AND q.validUntil < CURRENT_DATE) OR " +
           "     (:isExpired = false AND (q.validUntil IS NULL OR q.validUntil >= CURRENT_DATE)))")
    Page<Quote> findByBusinessIdAndFilters(@Param("businessId") UUID businessId,
                                          @Param("searchTerm") String searchTerm,
                                          @Param("clientId") UUID clientId,
                                          @Param("status") Quote.QuoteStatus status,
                                          @Param("issueDateFrom") LocalDate issueDateFrom,
                                          @Param("issueDateTo") LocalDate issueDateTo,
                                          @Param("validUntilFrom") LocalDate validUntilFrom,
                                          @Param("validUntilTo") LocalDate validUntilTo,
                                          @Param("minAmount") BigDecimal minAmount,
                                          @Param("maxAmount") BigDecimal maxAmount,
                                          @Param("isFeatured") Boolean isFeatured,
                                          @Param("isExpired") Boolean isExpired,
                                          Pageable pageable);

    // Statistics queries
    @Query("SELECT COUNT(q) FROM Quote q WHERE q.businessId = :businessId")
    long countByBusinessId(@Param("businessId") UUID businessId);

    @Query("SELECT COALESCE(SUM(q.totalAmount), 0) FROM Quote q WHERE q.businessId = :businessId")
    BigDecimal calculateTotalQuoteValue(@Param("businessId") UUID businessId);

    @Query("SELECT COALESCE(SUM(q.totalAmount), 0) FROM Quote q WHERE q.businessId = :businessId AND q.status = :status")
    BigDecimal calculateTotalQuoteValueByStatus(@Param("businessId") UUID businessId, @Param("status") Quote.QuoteStatus status);

    @Query("SELECT COALESCE(AVG(q.totalAmount), 0) FROM Quote q WHERE q.businessId = :businessId")
    BigDecimal calculateAverageQuoteValue(@Param("businessId") UUID businessId);

    @Query("SELECT COUNT(q) FROM Quote q WHERE q.businessId = :businessId AND q.createdAt >= :since")
    long countRecentQuotes(@Param("businessId") UUID businessId, @Param("since") java.time.LocalDateTime since);

    @Query("SELECT COUNT(q) FROM Quote q WHERE q.businessId = :businessId " +
           "AND q.validUntil BETWEEN :startDate AND :endDate")
    long countExpiringQuotes(@Param("businessId") UUID businessId, 
                            @Param("startDate") LocalDate startDate, 
                            @Param("endDate") LocalDate endDate);

    // Top clients by quote count
    @Query("SELECT q.clientId, COUNT(q) as quoteCount, SUM(q.totalAmount) as totalValue, AVG(q.totalAmount) as averageValue " +
           "FROM Quote q WHERE q.businessId = :businessId " +
           "GROUP BY q.clientId " +
           "ORDER BY quoteCount DESC")
    List<Object[]> findTopClientsByQuoteCount(@Param("businessId") UUID businessId, Pageable pageable);

    // Recent quotes
    @Query("SELECT q FROM Quote q WHERE q.businessId = :businessId " +
           "ORDER BY q.createdAt DESC")
    List<Quote> findRecentQuotes(@Param("businessId") UUID businessId, Pageable pageable);

    // Quotes expiring soon
    @Query("SELECT q FROM Quote q WHERE q.businessId = :businessId " +
           "AND q.validUntil BETWEEN :startDate AND :endDate " +
           "AND q.status IN ('SENT', 'DRAFT') " +
           "ORDER BY q.validUntil ASC")
    List<Quote> findQuotesExpiringSoon(@Param("businessId") UUID businessId, 
                                      @Param("startDate") LocalDate startDate, 
                                      @Param("endDate") LocalDate endDate);

    // Quote acceptance rate calculation
    @Query("SELECT " +
           "COUNT(CASE WHEN q.status = 'ACCEPTED' THEN 1 END) as accepted, " +
           "COUNT(CASE WHEN q.status IN ('ACCEPTED', 'REJECTED') THEN 1 END) as total " +
           "FROM Quote q WHERE q.businessId = :businessId")
    Object[] calculateAcceptanceRate(@Param("businessId") UUID businessId);

    // Expiration scheduler queries
    /**
     * Find quotes by status and valid until date (for expiration scheduler)
     * Used to find SENT quotes that have passed their validity date
     */
    List<Quote> findByStatusAndValidUntilBefore(Quote.QuoteStatus status, LocalDate date);
    
    /**
     * Count quotes by status and valid until date
     * Used for monitoring expirable quotes
     */
    long countByStatusAndValidUntilBefore(Quote.QuoteStatus status, LocalDate date);
}
