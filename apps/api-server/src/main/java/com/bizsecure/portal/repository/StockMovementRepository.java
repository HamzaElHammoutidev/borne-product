package com.bizsecure.portal.repository;

import com.bizsecure.portal.entity.StockMovement;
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
public interface StockMovementRepository extends JpaRepository<StockMovement, UUID> {
    
    /**
     * Find all stock movements by business ID
     */
    @Query("SELECT sm FROM StockMovement sm WHERE sm.businessId = :businessId ORDER BY sm.movementDate DESC")
    List<StockMovement> findByBusinessId(@Param("businessId") UUID businessId);
    
    /**
     * Find all stock movements by business ID with pagination
     */
    @Query("SELECT sm FROM StockMovement sm WHERE sm.businessId = :businessId ORDER BY sm.movementDate DESC")
    Page<StockMovement> findByBusinessId(@Param("businessId") UUID businessId, Pageable pageable);
    
    /**
     * Find stock movements by product ID and business ID
     */
    @Query("SELECT sm FROM StockMovement sm WHERE sm.productId = :productId AND sm.businessId = :businessId ORDER BY sm.movementDate DESC")
    List<StockMovement> findByProductIdAndBusinessId(@Param("productId") UUID productId, @Param("businessId") UUID businessId);
    
    /**
     * Find stock movements by product ID and business ID with pagination
     */
    @Query("SELECT sm FROM StockMovement sm WHERE sm.productId = :productId AND sm.businessId = :businessId ORDER BY sm.movementDate DESC")
    Page<StockMovement> findByProductIdAndBusinessId(@Param("productId") UUID productId, @Param("businessId") UUID businessId, Pageable pageable);
    
    /**
     * Find stock movements by movement type and business ID
     */
    @Query("SELECT sm FROM StockMovement sm WHERE sm.movementType = :movementType AND sm.businessId = :businessId ORDER BY sm.movementDate DESC")
    List<StockMovement> findByMovementTypeAndBusinessId(@Param("movementType") StockMovement.MovementType movementType, @Param("businessId") UUID businessId);
    
    /**
     * Find stock movements by user ID and business ID
     */
    @Query("SELECT sm FROM StockMovement sm WHERE sm.userId = :userId AND sm.businessId = :businessId ORDER BY sm.movementDate DESC")
    List<StockMovement> findByUserIdAndBusinessId(@Param("userId") UUID userId, @Param("businessId") UUID businessId);
    
    /**
     * Find stock movements by date range and business ID
     */
    @Query("SELECT sm FROM StockMovement sm WHERE sm.businessId = :businessId AND sm.movementDate BETWEEN :startDate AND :endDate ORDER BY sm.movementDate DESC")
    List<StockMovement> findByBusinessIdAndMovementDateBetween(@Param("businessId") UUID businessId, 
                                                               @Param("startDate") LocalDateTime startDate, 
                                                               @Param("endDate") LocalDateTime endDate);
    
    /**
     * Find stock movements by product and date range
     */
    @Query("SELECT sm FROM StockMovement sm WHERE sm.productId = :productId AND sm.businessId = :businessId AND sm.movementDate BETWEEN :startDate AND :endDate ORDER BY sm.movementDate DESC")
    List<StockMovement> findByProductIdAndBusinessIdAndMovementDateBetween(@Param("productId") UUID productId,
                                                                           @Param("businessId") UUID businessId,
                                                                           @Param("startDate") LocalDateTime startDate,
                                                                           @Param("endDate") LocalDateTime endDate);
    
    /**
     * Find stock movements by reference and business ID
     */
    @Query("SELECT sm FROM StockMovement sm WHERE sm.reference = :reference AND sm.businessId = :businessId ORDER BY sm.movementDate DESC")
    List<StockMovement> findByReferenceAndBusinessId(@Param("reference") String reference, @Param("businessId") UUID businessId);
    
    /**
     * Get the latest stock movement for a product
     */
    @Query("SELECT sm FROM StockMovement sm WHERE sm.productId = :productId AND sm.businessId = :businessId ORDER BY sm.movementDate DESC LIMIT 1")
    StockMovement findLatestByProductIdAndBusinessId(@Param("productId") UUID productId, @Param("businessId") UUID businessId);
    
    /**
     * Count total movements by type for a business
     */
    @Query("SELECT sm.movementType, COUNT(sm) FROM StockMovement sm WHERE sm.businessId = :businessId GROUP BY sm.movementType")
    List<Object[]> countByMovementTypeAndBusinessId(@Param("businessId") UUID businessId);
    
    /**
     * Get stock movement statistics for a business
     */
    @Query("SELECT " +
           "sm.movementType, " +
           "COUNT(sm) as movementCount, " +
           "SUM(sm.quantity) as totalQuantity " +
           "FROM StockMovement sm " +
           "WHERE sm.businessId = :businessId " +
           "GROUP BY sm.movementType")
    List<Object[]> getStockMovementStatistics(@Param("businessId") UUID businessId);
    
    /**
     * Find movements for specific products and business
     */
    @Query("SELECT sm FROM StockMovement sm WHERE sm.productId IN :productIds AND sm.businessId = :businessId ORDER BY sm.movementDate DESC")
    List<StockMovement> findByProductIdInAndBusinessId(@Param("productIds") List<UUID> productIds, @Param("businessId") UUID businessId);
    
    /**
     * Search stock movements by notes or reference
     */
    @Query("SELECT sm FROM StockMovement sm WHERE sm.businessId = :businessId AND " +
           "(LOWER(sm.notes) LIKE LOWER(CONCAT('%', :searchTerm, '%')) OR " +
           "LOWER(sm.reference) LIKE LOWER(CONCAT('%', :searchTerm, '%'))) " +
           "ORDER BY sm.movementDate DESC")
    List<StockMovement> searchByBusinessId(@Param("businessId") UUID businessId, @Param("searchTerm") String searchTerm);
    
    /**
     * Count recent stock movements
     */
    @Query("SELECT COUNT(sm) FROM StockMovement sm WHERE sm.businessId = :businessId " +
           "AND sm.movementDate >= :since")
    long countRecentMovements(@Param("businessId") UUID businessId, @Param("since") LocalDateTime since);
}
