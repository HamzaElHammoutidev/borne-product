package com.bizsecure.portal.common.idempotency;

import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.LocalDateTime;
import java.util.HexFormat;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

/**
 * Idempotency Service
 * Enterprise-level request deduplication with distributed lock semantics
 */
@Service
@Slf4j
@RequiredArgsConstructor
public class IdempotencyService {
    
    private final IdempotencyKeyRepository repository;
    private final ObjectMapper objectMapper;
    
    // Default TTL: 24 hours
    private static final int DEFAULT_TTL_HOURS = 24;
    
    /**
     * Check if an idempotency key exists and return the cached response if available
     * 
     * @return Optional<IdempotencyKey> - Present if key exists and operation completed
     */
    @Transactional(readOnly = true)
    public Optional<IdempotencyKey> checkIdempotencyKey(
            String idempotencyKey,
            String requestPath,
            String requestMethod
    ) {
        Optional<IdempotencyKey> existing = repository.findByKeyAndPathAndMethod(
                idempotencyKey, requestPath, requestMethod
        );
        
        if (existing.isPresent()) {
            IdempotencyKey key = existing.get();
            
            // Check expiration
            if (key.isExpired()) {
                log.debug("Idempotency key expired: {}", idempotencyKey);
                return Optional.empty();
            }
            
            // If still processing, return it (caller should handle retry logic)
            if (key.isProcessing()) {
                log.debug("Idempotency key still processing: {}", idempotencyKey);
                return Optional.of(key);
            }
            
            // If completed, return cached response
            if (key.isCompleted()) {
                log.debug("Returning cached response for idempotency key: {}", idempotencyKey);
                return Optional.of(key);
            }
            
            // If failed, allow retry (return empty)
            if (key.isFailed()) {
                log.debug("Previous attempt failed, allowing retry: {}", idempotencyKey);
                return Optional.empty();
            }
        }
        
        return Optional.empty();
    }
    
    /**
     * Create a new idempotency key record in PROCESSING state
     * Uses REQUIRES_NEW transaction to ensure immediate commit (distributed lock)
     * 
     * @throws IdempotencyConflictException if key already exists
     */
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public IdempotencyKey createIdempotencyKey(
            String idempotencyKey,
            String requestPath,
            String requestMethod,
            Object requestBody,
            UUID businessId,
            UUID userId,
            String traceId
    ) {
        // Check if key already exists (race condition protection)
        Optional<IdempotencyKey> existing = repository.findByKeyAndPathAndMethod(
                idempotencyKey, requestPath, requestMethod
        );
        
        if (existing.isPresent() && !existing.get().isFailed()) {
            throw new IdempotencyConflictException(
                    "Idempotency key already in use: " + idempotencyKey
            );
        }
        
        // Calculate request fingerprint for additional safety
        String fingerprint = calculateFingerprint(requestBody);
        
        // Create new key
        IdempotencyKey key = IdempotencyKey.builder()
                .idempotencyKey(idempotencyKey)
                .requestPath(requestPath)
                .requestMethod(requestMethod)
                .requestFingerprint(fingerprint)
                .businessId(businessId)
                .userId(userId)
                .traceId(traceId)
                .status(IdempotencyKey.Status.PROCESSING)
                .createdAt(LocalDateTime.now())
                .expiresAt(LocalDateTime.now().plusHours(DEFAULT_TTL_HOURS))
                .build();
        
        IdempotencyKey saved = repository.save(key);
        log.debug("Created idempotency key: {} for path: {}", idempotencyKey, requestPath);
        
        return saved;
    }
    
    /**
     * Update idempotency key with successful response
     */
    @Transactional
    public void recordSuccess(
            UUID keyId,
            int status,
            Object responseBody,
            Map<String, String> headers
    ) {
        repository.findById(keyId).ifPresent(key -> {
            try {
                String bodyJson = objectMapper.writeValueAsString(responseBody);
                key.markCompleted(status, bodyJson, headers);
                repository.save(key);
                log.debug("Recorded success for idempotency key: {}", key.getIdempotencyKey());
            } catch (Exception e) {
                log.error("Failed to serialize response for idempotency key", e);
                // Store error marker instead of failing completely
                key.markCompleted(status, "{\"error\":\"serialization_failed\"}", headers);
                repository.save(key);
            }
        });
    }
    
    /**
     * Update idempotency key with failure
     */
    @Transactional
    public void recordFailure(UUID keyId, String errorCode, String errorMessage) {
        repository.findById(keyId).ifPresent(key -> {
            key.markFailed(errorCode, errorMessage);
            repository.save(key);
            log.debug("Recorded failure for idempotency key: {}", key.getIdempotencyKey());
        });
    }
    
    /**
     * Calculate SHA-256 fingerprint of request body
     * Used to detect replay attacks with different payloads
     */
    private String calculateFingerprint(Object requestBody) {
        try {
            String json = objectMapper.writeValueAsString(requestBody);
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] hash = digest.digest(json.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(hash);
        } catch (Exception e) {
            log.warn("Failed to calculate request fingerprint", e);
            return "fingerprint_error";
        }
    }
    
    /**
     * Cleanup expired idempotency keys
     * Should be called by scheduled job
     */
    @Transactional
    public int cleanupExpiredKeys() {
        LocalDateTime now = LocalDateTime.now();
        LocalDateTime retentionThreshold = now.minusDays(7); // Keep completed for 7 days
        
        int deleted = repository.deleteExpiredKeys(now, retentionThreshold);
        
        if (deleted > 0) {
            log.info("Cleaned up {} expired idempotency keys", deleted);
        }
        
        return deleted;
    }
    
    /**
     * Find stuck processing operations (monitoring/alerting)
     */
    @Transactional(readOnly = true)
    public java.util.List<IdempotencyKey> findStuckOperations(int thresholdMinutes) {
        LocalDateTime threshold = LocalDateTime.now().minusMinutes(thresholdMinutes);
        return repository.findStuckProcessing(threshold);
    }
}

