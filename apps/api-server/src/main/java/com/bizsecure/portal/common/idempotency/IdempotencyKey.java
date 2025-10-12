package com.bizsecure.portal.common.idempotency;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.LocalDateTime;
import java.util.Map;
import java.util.UUID;

/**
 * Idempotency Key Entity
 * Stores request deduplication metadata for enterprise-level retry safety
 */
@Entity
@Table(name = "idempotency_keys")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class IdempotencyKey {
    
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;
    
    @Column(name = "idempotency_key", nullable = false, length = 255)
    private String idempotencyKey;
    
    @Column(name = "request_path", nullable = false, length = 500)
    private String requestPath;
    
    @Column(name = "request_method", nullable = false, length = 10)
    private String requestMethod;
    
    @Column(name = "request_fingerprint", length = 255)
    private String requestFingerprint;
    
    @Column(name = "business_id")
    private UUID businessId;
    
    @Column(name = "user_id")
    private UUID userId;
    
    @Column(name = "response_status")
    private Integer responseStatus;
    
    @Column(name = "response_body", columnDefinition = "TEXT")
    private String responseBody;
    
    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "response_headers", columnDefinition = "jsonb")
    private Map<String, String> responseHeaders;
    
    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 20)
    @Builder.Default
    private Status status = Status.PROCESSING;
    
    @Column(name = "error_message", columnDefinition = "TEXT")
    private String errorMessage;
    
    @Column(name = "error_code", length = 50)
    private String errorCode;
    
    @Column(name = "created_at", nullable = false, updatable = false)
    @Builder.Default
    private LocalDateTime createdAt = LocalDateTime.now();
    
    @Column(name = "completed_at")
    private String completedAt;
    
    @Column(name = "expires_at", nullable = false)
    private LocalDateTime expiresAt;
    
    @Column(name = "trace_id", length = 255)
    private String traceId;
    
    public enum Status {
        PROCESSING,  // Operation in progress
        COMPLETED,   // Operation completed successfully
        FAILED       // Operation failed (can be retried)
    }
    
    /**
     * Mark the operation as completed
     */
    public void markCompleted(int status, String responseBody, Map<String, String> headers) {
        this.status = Status.COMPLETED;
        this.responseStatus = status;
        this.responseBody = responseBody;
        this.responseHeaders = headers;
        this.completedAt = LocalDateTime.now().toString();
    }
    
    /**
     * Mark the operation as failed
     */
    public void markFailed(String errorCode, String errorMessage) {
        this.status = Status.FAILED;
        this.errorCode = errorCode;
        this.errorMessage = errorMessage;
        this.completedAt = LocalDateTime.now().toString();
    }
    
    /**
     * Check if the key has expired
     */
    public boolean isExpired() {
        return expiresAt != null && LocalDateTime.now().isAfter(expiresAt);
    }
    
    /**
     * Check if operation is still processing
     */
    public boolean isProcessing() {
        return status == Status.PROCESSING;
    }
    
    /**
     * Check if operation completed successfully
     */
    public boolean isCompleted() {
        return status == Status.COMPLETED;
    }
    
    /**
     * Check if operation failed
     */
    public boolean isFailed() {
        return status == Status.FAILED;
    }
}

