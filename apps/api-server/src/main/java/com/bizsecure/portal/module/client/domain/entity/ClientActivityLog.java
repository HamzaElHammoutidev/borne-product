package com.bizsecure.portal.module.client.domain.entity;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

/**
 * ClientActivityLog Domain Entity
 * 
 * Tracks all activities related to clients for audit and compliance.
 * 
 * Activities tracked:
 * - Client CRUD operations
 * - Contact management
 * - Group membership changes
 * - Financial updates
 * - Status changes
 * 
 * @author BizSecure Engineering Team
 */
public class ClientActivityLog {
    
    private UUID id;
    private UUID businessId;
    private UUID clientId;
    private UUID userId; // User who performed the action
    
    // Activity details
    private String action; // CLIENT_CREATED, CLIENT_UPDATED, CONTACT_ADDED, GROUP_ASSIGNED, etc.
    private String entityType; // Client, Contact, ClientGroup
    private UUID entityId; // ID of the entity involved
    
    // Change tracking
    private Map<String, Object> oldValues;
    private Map<String, Object> newValues;
    private Map<String, Object> changedFields;
    
    // Request context
    private String ipAddress;
    private String userAgent;
    private String requestPath;
    private String requestMethod;
    
    // Correlation
    private String traceId;
    private String correlationId;
    
    // Metadata
    private Map<String, Object> metadata;
    
    // Status
    private String status; // SUCCESS, FAILED
    private String errorMessage;
    
    // Timestamp
    private LocalDateTime occurredAt;
    
    // Constructors
    
    public ClientActivityLog() {
        this.oldValues = new HashMap<>();
        this.newValues = new HashMap<>();
        this.changedFields = new HashMap<>();
        this.metadata = new HashMap<>();
        this.occurredAt = LocalDateTime.now();
        this.status = "SUCCESS";
    }
    
    public ClientActivityLog(UUID businessId, UUID clientId, UUID userId, String action) {
        this();
        this.businessId = businessId;
        this.clientId = clientId;
        this.userId = userId;
        this.action = action;
    }
    
    // Builder-style methods for fluent API
    
    public ClientActivityLog withEntityType(String entityType) {
        this.entityType = entityType;
        return this;
    }
    
    public ClientActivityLog withEntityId(UUID entityId) {
        this.entityId = entityId;
        return this;
    }
    
    public ClientActivityLog withOldValue(String key, Object value) {
        this.oldValues.put(key, value);
        return this;
    }
    
    public ClientActivityLog withNewValue(String key, Object value) {
        this.newValues.put(key, value);
        return this;
    }
    
    public ClientActivityLog withChangedField(String key, Object value) {
        this.changedFields.put(key, value);
        return this;
    }
    
    public ClientActivityLog withMetadata(String key, Object value) {
        this.metadata.put(key, value);
        return this;
    }
    
    public ClientActivityLog withRequestContext(String path, String method, String ip, String userAgent) {
        this.requestPath = path;
        this.requestMethod = method;
        this.ipAddress = ip;
        this.userAgent = userAgent;
        return this;
    }
    
    public ClientActivityLog withTraceId(String traceId) {
        this.traceId = traceId;
        return this;
    }
    
    public ClientActivityLog withCorrelationId(String correlationId) {
        this.correlationId = correlationId;
        return this;
    }
    
    public ClientActivityLog withStatus(String status) {
        this.status = status;
        return this;
    }
    
    public ClientActivityLog withError(String errorMessage) {
        this.status = "FAILED";
        this.errorMessage = errorMessage;
        return this;
    }
    
    // Getters and Setters
    
    public UUID getId() {
        return id;
    }
    
    public void setId(UUID id) {
        this.id = id;
    }
    
    public UUID getBusinessId() {
        return businessId;
    }
    
    public void setBusinessId(UUID businessId) {
        this.businessId = businessId;
    }
    
    public UUID getClientId() {
        return clientId;
    }
    
    public void setClientId(UUID clientId) {
        this.clientId = clientId;
    }
    
    public UUID getUserId() {
        return userId;
    }
    
    public void setUserId(UUID userId) {
        this.userId = userId;
    }
    
    public String getAction() {
        return action;
    }
    
    public void setAction(String action) {
        this.action = action;
    }
    
    public String getEntityType() {
        return entityType;
    }
    
    public void setEntityType(String entityType) {
        this.entityType = entityType;
    }
    
    public UUID getEntityId() {
        return entityId;
    }
    
    public void setEntityId(UUID entityId) {
        this.entityId = entityId;
    }
    
    public Map<String, Object> getOldValues() {
        return oldValues;
    }
    
    public void setOldValues(Map<String, Object> oldValues) {
        this.oldValues = oldValues;
    }
    
    public Map<String, Object> getNewValues() {
        return newValues;
    }
    
    public void setNewValues(Map<String, Object> newValues) {
        this.newValues = newValues;
    }
    
    public Map<String, Object> getChangedFields() {
        return changedFields;
    }
    
    public void setChangedFields(Map<String, Object> changedFields) {
        this.changedFields = changedFields;
    }
    
    public String getIpAddress() {
        return ipAddress;
    }
    
    public void setIpAddress(String ipAddress) {
        this.ipAddress = ipAddress;
    }
    
    public String getUserAgent() {
        return userAgent;
    }
    
    public void setUserAgent(String userAgent) {
        this.userAgent = userAgent;
    }
    
    public String getRequestPath() {
        return requestPath;
    }
    
    public void setRequestPath(String requestPath) {
        this.requestPath = requestPath;
    }
    
    public String getRequestMethod() {
        return requestMethod;
    }
    
    public void setRequestMethod(String requestMethod) {
        this.requestMethod = requestMethod;
    }
    
    public String getTraceId() {
        return traceId;
    }
    
    public void setTraceId(String traceId) {
        this.traceId = traceId;
    }
    
    public String getCorrelationId() {
        return correlationId;
    }
    
    public void setCorrelationId(String correlationId) {
        this.correlationId = correlationId;
    }
    
    public Map<String, Object> getMetadata() {
        return metadata;
    }
    
    public void setMetadata(Map<String, Object> metadata) {
        this.metadata = metadata;
    }
    
    public String getStatus() {
        return status;
    }
    
    public void setStatus(String status) {
        this.status = status;
    }
    
    public String getErrorMessage() {
        return errorMessage;
    }
    
    public void setErrorMessage(String errorMessage) {
        this.errorMessage = errorMessage;
    }
    
    public LocalDateTime getOccurredAt() {
        return occurredAt;
    }
    
    public void setOccurredAt(LocalDateTime occurredAt) {
        this.occurredAt = occurredAt;
    }
}

