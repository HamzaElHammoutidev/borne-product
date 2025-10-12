package com.bizsecure.portal.common.idempotency;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.Optional;
import java.util.UUID;

/**
 * Repository for Idempotency Keys
 * Manages deduplication metadata with enterprise-level query optimization
 */
@Repository
public interface IdempotencyKeyRepository extends JpaRepository<IdempotencyKey, UUID> {
    
    /**
     * Find idempotency key by key, path, and method
     * This is the primary lookup for request deduplication
     */
    @Query("SELECT ik FROM IdempotencyKey ik " +
           "WHERE ik.idempotencyKey = :key " +
           "AND ik.requestPath = :path " +
           "AND ik.requestMethod = :method " +
           "AND ik.status != 'FAILED'")
    Optional<IdempotencyKey> findByKeyAndPathAndMethod(
            @Param("key") String idempotencyKey,
            @Param("path") String requestPath,
            @Param("method") String requestMethod
    );
    
    /**
     * Find all processing (in-flight) requests older than a threshold
     * Used for detecting stuck operations
     */
    @Query("SELECT ik FROM IdempotencyKey ik " +
           "WHERE ik.status = 'PROCESSING' " +
           "AND ik.createdAt < :threshold")
    java.util.List<IdempotencyKey> findStuckProcessing(
            @Param("threshold") LocalDateTime threshold
    );
    
    /**
     * Delete expired idempotency keys (cleanup job)
     * Should be run periodically (e.g., daily cron)
     */
    @Modifying
    @Query("DELETE FROM IdempotencyKey ik " +
           "WHERE ik.expiresAt < :now " +
           "AND ik.completedAt < :retentionThreshold")
    int deleteExpiredKeys(
            @Param("now") LocalDateTime now,
            @Param("retentionThreshold") LocalDateTime retentionThreshold
    );
    
    /**
     * Count in-flight operations for a business (monitoring)
     */
    @Query("SELECT COUNT(ik) FROM IdempotencyKey ik " +
           "WHERE ik.businessId = :businessId " +
           "AND ik.status = 'PROCESSING'")
    long countProcessingForBusiness(@Param("businessId") UUID businessId);
    
    /**
     * Find all keys for a specific trace (debugging/audit)
     */
    @Query("SELECT ik FROM IdempotencyKey ik " +
           "WHERE ik.traceId = :traceId " +
           "ORDER BY ik.createdAt DESC")
    java.util.List<IdempotencyKey> findByTraceId(@Param("traceId") String traceId);
}

