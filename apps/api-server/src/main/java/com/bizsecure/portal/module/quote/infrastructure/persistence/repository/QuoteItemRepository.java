package com.bizsecure.portal.module.quote.infrastructure.persistence.repository;

import com.bizsecure.portal.module.quote.domain.entity.QuoteItem;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

/**
 * Repository interface for QuoteItem entity
 * Provides data access methods for quote item management
 */
@Repository
public interface QuoteItemRepository extends JpaRepository<QuoteItem, UUID> {

    // Basic CRUD operations
    List<QuoteItem> findByQuoteId(UUID quoteId);
    
    List<QuoteItem> findByQuoteIdOrderBySortOrder(UUID quoteId);
    
    Optional<QuoteItem> findByIdAndQuoteId(UUID id, UUID quoteId);
    
    void deleteByQuoteId(UUID quoteId);
    
    long countByQuoteId(UUID quoteId);

    // Product-related queries
    List<QuoteItem> findByProductId(UUID productId);
    
    long countByProductId(UUID productId);

    // Quote and product combination
    List<QuoteItem> findByQuoteIdAndProductId(UUID quoteId, UUID productId);
    
    boolean existsByQuoteIdAndProductId(UUID quoteId, UUID productId);

    // Statistics queries
    @Query("SELECT COUNT(qi) FROM QuoteItem qi WHERE qi.quoteId = :quoteId")
    long countItemsByQuoteId(@Param("quoteId") UUID quoteId);

    @Query("SELECT COALESCE(SUM(qi.lineTotal), 0) FROM QuoteItem qi WHERE qi.quoteId = :quoteId")
    java.math.BigDecimal calculateTotalByQuoteId(@Param("quoteId") UUID quoteId);

    @Query("SELECT COALESCE(SUM(qi.lineTotal), 0) FROM QuoteItem qi WHERE qi.productId = :productId")
    java.math.BigDecimal calculateTotalByProductId(@Param("productId") UUID productId);

    // Find items by quote with product information
    @Query("SELECT qi FROM QuoteItem qi LEFT JOIN FETCH qi.quote q WHERE qi.quoteId = :quoteId ORDER BY qi.sortOrder")
    List<QuoteItem> findByQuoteIdWithQuote(@Param("quoteId") UUID quoteId);

    // Find items by product across all quotes
    @Query("SELECT qi FROM QuoteItem qi LEFT JOIN FETCH qi.quote q WHERE qi.productId = :productId ORDER BY q.issueDate DESC")
    List<QuoteItem> findByProductIdWithQuote(@Param("productId") UUID productId);
}
