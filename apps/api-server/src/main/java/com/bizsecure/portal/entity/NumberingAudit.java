package com.bizsecure.portal.entity;

import jakarta.persistence.*;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(name = "numbering_audit")
public class NumberingAudit {
    
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;
    
    @Column(name = "business_id", nullable = false)
    private UUID businessId;
    
    @Enumerated(EnumType.STRING)
    @Column(name = "doc_type", nullable = false)
    private DocumentType docType;
    
    @Enumerated(EnumType.STRING)
    @Column(name = "action", nullable = false)
    private AuditAction action;
    
    @Column(name = "sequence_id")
    private UUID sequenceId;
    
    @Column(name = "document_number_id")
    private UUID documentNumberId;
    
    @Column(name = "payload_before", columnDefinition = "JSONB")
    private String payloadBefore; // JSON string for state before action
    
    @Column(name = "payload_after", columnDefinition = "JSONB")
    private String payloadAfter; // JSON string for state after action
    
    @Column(name = "actor_id", nullable = false)
    private UUID actorId;
    
    @Enumerated(EnumType.STRING)
    @Column(name = "actor_role", length = 20)
    private ActorRole actorRole;
    
    @Column(name = "ip_address")
    private String ipAddress;
    
    @Column(name = "user_agent", columnDefinition = "TEXT")
    private String userAgent;
    
    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;
    
    public enum DocumentType {
        QUOTE("quote"),
        INVOICE("invoice"),
        CREDIT_NOTE("credit_note");
        
        private final String value;
        
        DocumentType(String value) {
            this.value = value;
        }
        
        public String getValue() {
            return value;
        }
        
        public static DocumentType fromValue(String value) {
            for (DocumentType type : DocumentType.values()) {
                if (type.value.equals(value)) {
                    return type;
                }
            }
            throw new IllegalArgumentException("Invalid document type: " + value);
        }
    }
    
    public enum AuditAction {
        CREATE("CREATE"),
        UPDATE("UPDATE"),
        ISSUE("ISSUE"),
        CANCEL("CANCEL"),
        RESERVE("RESERVE"),
        RESET("RESET"),
        DELETE("DELETE");
        
        private final String value;
        
        AuditAction(String value) {
            this.value = value;
        }
        
        public String getValue() {
            return value;
        }
        
        public static AuditAction fromValue(String value) {
            for (AuditAction action : AuditAction.values()) {
                if (action.value.equals(value)) {
                    return action;
                }
            }
            throw new IllegalArgumentException("Invalid audit action: " + value);
        }
    }
    
    public enum ActorRole {
        SUPER_ADMIN("SUPER_ADMIN"),
        ADMIN("ADMIN"),
        USER("USER");
        
        private final String value;
        
        ActorRole(String value) {
            this.value = value;
        }
        
        public String getValue() {
            return value;
        }
        
        public static ActorRole fromValue(String value) {
            for (ActorRole role : ActorRole.values()) {
                if (role.value.equals(value)) {
                    return role;
                }
            }
            throw new IllegalArgumentException("Invalid actor role: " + value);
        }
    }
    
    // Constructors
    public NumberingAudit() {}
    
    public NumberingAudit(UUID businessId, DocumentType docType, AuditAction action, 
                          UUID actorId, ActorRole actorRole) {
        this.businessId = businessId;
        this.docType = docType;
        this.action = action;
        this.actorId = actorId;
        this.actorRole = actorRole;
        this.createdAt = LocalDateTime.now();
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
    
    public DocumentType getDocType() {
        return docType;
    }
    
    public void setDocType(DocumentType docType) {
        this.docType = docType;
    }
    
    public AuditAction getAction() {
        return action;
    }
    
    public void setAction(AuditAction action) {
        this.action = action;
    }
    
    public UUID getSequenceId() {
        return sequenceId;
    }
    
    public void setSequenceId(UUID sequenceId) {
        this.sequenceId = sequenceId;
    }
    
    public UUID getDocumentNumberId() {
        return documentNumberId;
    }
    
    public void setDocumentNumberId(UUID documentNumberId) {
        this.documentNumberId = documentNumberId;
    }
    
    public String getPayloadBefore() {
        return payloadBefore;
    }
    
    public void setPayloadBefore(String payloadBefore) {
        this.payloadBefore = payloadBefore;
    }
    
    public String getPayloadAfter() {
        return payloadAfter;
    }
    
    public void setPayloadAfter(String payloadAfter) {
        this.payloadAfter = payloadAfter;
    }
    
    public UUID getActorId() {
        return actorId;
    }
    
    public void setActorId(UUID actorId) {
        this.actorId = actorId;
    }
    
    public ActorRole getActorRole() {
        return actorRole;
    }
    
    public void setActorRole(ActorRole actorRole) {
        this.actorRole = actorRole;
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
    
    public LocalDateTime getCreatedAt() {
        return createdAt;
    }
    
    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }
    
    // Business methods
    public void setPayloads(String before, String after) {
        this.payloadBefore = before;
        this.payloadAfter = after;
    }
    
    public void setRequestInfo(String ipAddress, String userAgent) {
        this.ipAddress = ipAddress;
        this.userAgent = userAgent;
    }
}
