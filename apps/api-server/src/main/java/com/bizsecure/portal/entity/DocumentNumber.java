package com.bizsecure.portal.entity;

import jakarta.persistence.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(name = "document_numbers")
public class DocumentNumber {
    
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;
    
    @Column(name = "business_id", nullable = false)
    private UUID businessId;
    
    @Enumerated(EnumType.STRING)
    @Column(name = "doc_type", nullable = false)
    private DocumentType docType;
    
    @Column(name = "year", nullable = false)
    private Integer year;
    
    @Column(name = "prefix", length = 10, nullable = false)
    private String prefix;
    
    @Column(name = "seq", nullable = false)
    private Integer seq;
    
    @Column(name = "number", length = 50, nullable = false)
    private String number;
    
    @Column(name = "document_id")
    private UUID documentId;
    
    @Column(name = "document_table", length = 50)
    private String documentTable;
    
    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false)
    private DocumentNumberStatus status = DocumentNumberStatus.ISSUED;
    
    @Column(name = "issued_at", nullable = false)
    private LocalDateTime issuedAt;
    
    @Column(name = "issued_by")
    private UUID issuedBy;
    
    @Column(name = "cancelled_at")
    private LocalDateTime cancelledAt;
    
    @Column(name = "cancelled_by")
    private UUID cancelledBy;
    
    @Column(name = "cancellation_reason", columnDefinition = "TEXT")
    private String cancellationReason;
    
    @Column(name = "sequence_id")
    private UUID sequenceId;
    
    @Enumerated(EnumType.STRING)
    @Column(name = "assignment_mode")
    private String assignmentMode;
    
    @Column(name = "confirmed_at")
    private LocalDateTime confirmedAt;
    
    @Column(name = "confirmed_by")
    private UUID confirmedBy;
    
    @Column(name = "meta", columnDefinition = "JSONB")
    private String meta; // JSON string for additional metadata
    
    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;
    
    @UpdateTimestamp
    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;
    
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
    
    public enum DocumentNumberStatus {
        ISSUED("ISSUED"),
        RESERVED("RESERVED"),
        CONFIRMED("CONFIRMED"),
        CANCELLED("CANCELLED");
        
        private final String value;
        
        DocumentNumberStatus(String value) {
            this.value = value;
        }
        
        public String getValue() {
            return value;
        }
        
        public static DocumentNumberStatus fromValue(String value) {
            for (DocumentNumberStatus status : DocumentNumberStatus.values()) {
                if (status.value.equals(value)) {
                    return status;
                }
            }
            throw new IllegalArgumentException("Invalid document number status: " + value);
        }
    }
    
    // Constructors
    public DocumentNumber() {}
    
    public DocumentNumber(UUID businessId, DocumentType docType, Integer year, String prefix, 
                         Integer seq, String number, UUID documentId, String documentTable, UUID issuedBy) {
        this.businessId = businessId;
        this.docType = docType;
        this.year = year;
        this.prefix = prefix;
        this.seq = seq;
        this.number = number;
        this.documentId = documentId;
        this.documentTable = documentTable;
        this.issuedBy = issuedBy;
        this.issuedAt = LocalDateTime.now();
        this.status = DocumentNumberStatus.ISSUED;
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
    
    public Integer getYear() {
        return year;
    }
    
    public void setYear(Integer year) {
        this.year = year;
    }
    
    public String getPrefix() {
        return prefix;
    }
    
    public void setPrefix(String prefix) {
        this.prefix = prefix;
    }
    
    public Integer getSeq() {
        return seq;
    }
    
    public void setSeq(Integer seq) {
        this.seq = seq;
    }
    
    public String getNumber() {
        return number;
    }
    
    public void setNumber(String number) {
        this.number = number;
    }
    
    public UUID getDocumentId() {
        return documentId;
    }
    
    public void setDocumentId(UUID documentId) {
        this.documentId = documentId;
    }
    
    public String getDocumentTable() {
        return documentTable;
    }
    
    public void setDocumentTable(String documentTable) {
        this.documentTable = documentTable;
    }
    
    public DocumentNumberStatus getStatus() {
        return status;
    }
    
    public void setStatus(DocumentNumberStatus status) {
        this.status = status;
    }
    
    public LocalDateTime getIssuedAt() {
        return issuedAt;
    }
    
    public void setIssuedAt(LocalDateTime issuedAt) {
        this.issuedAt = issuedAt;
    }
    
    public UUID getIssuedBy() {
        return issuedBy;
    }
    
    public void setIssuedBy(UUID issuedBy) {
        this.issuedBy = issuedBy;
    }
    
    public LocalDateTime getCancelledAt() {
        return cancelledAt;
    }
    
    public void setCancelledAt(LocalDateTime cancelledAt) {
        this.cancelledAt = cancelledAt;
    }
    
    public UUID getCancelledBy() {
        return cancelledBy;
    }
    
    public void setCancelledBy(UUID cancelledBy) {
        this.cancelledBy = cancelledBy;
    }
    
    public String getCancellationReason() {
        return cancellationReason;
    }
    
    public void setCancellationReason(String cancellationReason) {
        this.cancellationReason = cancellationReason;
    }
    
    public UUID getSequenceId() {
        return sequenceId;
    }
    
    public void setSequenceId(UUID sequenceId) {
        this.sequenceId = sequenceId;
    }
    
    public String getAssignmentMode() {
        return assignmentMode;
    }
    
    public void setAssignmentMode(String assignmentMode) {
        this.assignmentMode = assignmentMode;
    }
    
    public LocalDateTime getConfirmedAt() {
        return confirmedAt;
    }
    
    public void setConfirmedAt(LocalDateTime confirmedAt) {
        this.confirmedAt = confirmedAt;
    }
    
    public UUID getConfirmedBy() {
        return confirmedBy;
    }
    
    public void setConfirmedBy(UUID confirmedBy) {
        this.confirmedBy = confirmedBy;
    }
    
    public String getMeta() {
        return meta;
    }
    
    public void setMeta(String meta) {
        this.meta = meta;
    }
    
    public LocalDateTime getCreatedAt() {
        return createdAt;
    }
    
    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }
    
    public LocalDateTime getUpdatedAt() {
        return updatedAt;
    }
    
    public void setUpdatedAt(LocalDateTime updatedAt) {
        this.updatedAt = updatedAt;
    }
    
    // Business methods
    public void cancel(UUID cancelledBy, String reason) {
        this.status = DocumentNumberStatus.CANCELLED;
        this.cancelledAt = LocalDateTime.now();
        this.cancelledBy = cancelledBy;
        this.cancellationReason = reason;
    }
    
    public boolean isCancelled() {
        return status == DocumentNumberStatus.CANCELLED;
    }
    
    public boolean isIssued() {
        return status == DocumentNumberStatus.ISSUED;
    }
    
    public boolean isReserved() {
        return status == DocumentNumberStatus.RESERVED;
    }
}
