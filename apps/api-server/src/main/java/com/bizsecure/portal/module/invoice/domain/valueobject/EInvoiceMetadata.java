package com.bizsecure.portal.module.invoice.domain.valueobject;

import java.time.LocalDateTime;
import java.util.Objects;

/**
 * E-Invoice Metadata Value Object
 * 
 * Encapsulates e-invoicing compliance data for Morocco DGI (Direction Générale des Impôts).
 * Prepared for future e-invoicing mandate (expected 2025-2026).
 * 
 * Supports:
 * - Digital signatures for invoice authenticity
 * - Hash chains for tamper detection
 * - UBL 2.1 XML format for standardized exchange
 * - Submission tracking to DGI platform
 * 
 * Immutable value object following DDD principles.
 * 
 * @author BizSecure Engineering Team
 */
public class EInvoiceMetadata {
    
    private final String digitalSignature;
    private final String hashChain;
    private final String ublXml;
    private final LocalDateTime submittedAt;
    private final EInvoiceStatus status;
    
    private EInvoiceMetadata(Builder builder) {
        this.digitalSignature = builder.digitalSignature;
        this.hashChain = builder.hashChain;
        this.ublXml = builder.ublXml;
        this.submittedAt = builder.submittedAt;
        this.status = builder.status != null ? builder.status : EInvoiceStatus.PENDING;
    }
    
    /**
     * Create empty metadata (not yet submitted)
     */
    public static EInvoiceMetadata empty() {
        return new Builder().build();
    }
    
    /**
     * Create metadata with signature and hash
     */
    public static EInvoiceMetadata withSignature(String digitalSignature, String hashChain) {
        return new Builder()
                .digitalSignature(digitalSignature)
                .hashChain(hashChain)
                .status(EInvoiceStatus.PENDING)
                .build();
    }
    
    /**
     * Create builder
     */
    public static Builder builder() {
        return new Builder();
    }
    
    /**
     * Mark as submitted
     */
    public EInvoiceMetadata markAsSubmitted(LocalDateTime submittedAt) {
        return new Builder()
                .from(this)
                .submittedAt(submittedAt)
                .status(EInvoiceStatus.SUBMITTED)
                .build();
    }
    
    /**
     * Mark as validated
     */
    public EInvoiceMetadata markAsValidated() {
        if (status != EInvoiceStatus.SUBMITTED) {
            throw new IllegalStateException("Can only validate submitted e-invoices");
        }
        return new Builder()
                .from(this)
                .status(EInvoiceStatus.VALIDATED)
                .build();
    }
    
    /**
     * Mark as rejected
     */
    public EInvoiceMetadata markAsRejected() {
        if (status != EInvoiceStatus.SUBMITTED) {
            throw new IllegalStateException("Can only reject submitted e-invoices");
        }
        return new Builder()
                .from(this)
                .status(EInvoiceStatus.REJECTED)
                .build();
    }
    
    /**
     * Check if e-invoice is submitted
     */
    public boolean isSubmitted() {
        return status == EInvoiceStatus.SUBMITTED || 
               status == EInvoiceStatus.VALIDATED || 
               status == EInvoiceStatus.REJECTED;
    }
    
    /**
     * Check if e-invoice is validated
     */
    public boolean isValidated() {
        return status == EInvoiceStatus.VALIDATED;
    }
    
    /**
     * Check if ready for submission (has signature and hash)
     */
    public boolean isReadyForSubmission() {
        return digitalSignature != null && !digitalSignature.isBlank() &&
               hashChain != null && !hashChain.isBlank();
    }
    
    // Getters
    
    public String getDigitalSignature() {
        return digitalSignature;
    }
    
    public String getHashChain() {
        return hashChain;
    }
    
    public String getUblXml() {
        return ublXml;
    }
    
    public LocalDateTime getSubmittedAt() {
        return submittedAt;
    }
    
    public EInvoiceStatus getStatus() {
        return status;
    }
    
    @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (o == null || getClass() != o.getClass()) return false;
        EInvoiceMetadata that = (EInvoiceMetadata) o;
        return Objects.equals(digitalSignature, that.digitalSignature) &&
               Objects.equals(hashChain, that.hashChain) &&
               Objects.equals(ublXml, that.ublXml) &&
               Objects.equals(submittedAt, that.submittedAt) &&
               status == that.status;
    }
    
    @Override
    public int hashCode() {
        return Objects.hash(digitalSignature, hashChain, ublXml, submittedAt, status);
    }
    
    @Override
    public String toString() {
        return "EInvoiceMetadata{" +
                "status=" + status +
                ", submittedAt=" + submittedAt +
                ", hasSignature=" + (digitalSignature != null) +
                ", hasHashChain=" + (hashChain != null) +
                ", hasUblXml=" + (ublXml != null) +
                '}';
    }
    
    /**
     * E-Invoice Status Enumeration
     */
    public enum EInvoiceStatus {
        PENDING("Pending", "E-invoice not yet submitted"),
        SUBMITTED("Submitted", "E-invoice submitted to DGI"),
        VALIDATED("Validated", "E-invoice validated by DGI"),
        REJECTED("Rejected", "E-invoice rejected by DGI");
        
        private final String displayName;
        private final String description;
        
        EInvoiceStatus(String displayName, String description) {
            this.displayName = displayName;
            this.description = description;
        }
        
        public String getDisplayName() {
            return displayName;
        }
        
        public String getDescription() {
            return description;
        }
        
        public static EInvoiceStatus fromString(String status) {
            if (status == null || status.isBlank()) {
                return PENDING;
            }
            try {
                return valueOf(status.toUpperCase());
            } catch (IllegalArgumentException e) {
                throw new IllegalArgumentException("Invalid e-invoice status: " + status);
            }
        }
    }
    
    /**
     * Builder for EInvoiceMetadata
     */
    public static class Builder {
        private String digitalSignature;
        private String hashChain;
        private String ublXml;
        private LocalDateTime submittedAt;
        private EInvoiceStatus status;
        
        public Builder digitalSignature(String digitalSignature) {
            this.digitalSignature = digitalSignature;
            return this;
        }
        
        public Builder hashChain(String hashChain) {
            this.hashChain = hashChain;
            return this;
        }
        
        public Builder ublXml(String ublXml) {
            this.ublXml = ublXml;
            return this;
        }
        
        public Builder submittedAt(LocalDateTime submittedAt) {
            this.submittedAt = submittedAt;
            return this;
        }
        
        public Builder status(EInvoiceStatus status) {
            this.status = status;
            return this;
        }
        
        public Builder from(EInvoiceMetadata metadata) {
            this.digitalSignature = metadata.digitalSignature;
            this.hashChain = metadata.hashChain;
            this.ublXml = metadata.ublXml;
            this.submittedAt = metadata.submittedAt;
            this.status = metadata.status;
            return this;
        }
        
        public EInvoiceMetadata build() {
            return new EInvoiceMetadata(this);
        }
    }
}

