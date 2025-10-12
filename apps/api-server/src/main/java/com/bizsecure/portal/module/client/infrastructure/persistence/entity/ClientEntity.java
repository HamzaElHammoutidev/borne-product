package com.bizsecure.portal.module.client.infrastructure.persistence.entity;

import com.bizsecure.portal.entity.BaseEntity;
import jakarta.persistence.*;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.HashSet;
import java.util.Set;
import java.util.UUID;

/**
 * Client JPA Entity (Enhanced)
 * 
 * Maps to the clients table with full support for all database fields.
 * Enhanced with segmentation, categorization, and financial tracking.
 * 
 * @author BizSecure Engineering Team
 */
@Entity
@Table(name = "clients", indexes = {
        @Index(name = "idx_clients_business_id", columnList = "business_id"),
        @Index(name = "idx_clients_email", columnList = "email"),
        @Index(name = "idx_clients_ice", columnList = "ice"),
        @Index(name = "idx_clients_active", columnList = "is_active"),
        @Index(name = "idx_clients_client_type", columnList = "client_type")
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class ClientEntity extends BaseEntity {

    @Column(name = "business_id", nullable = false)
    private UUID businessId;

    @NotBlank(message = "Client name is required")
    @Size(max = 255, message = "Client name must not exceed 255 characters")
    @Column(name = "name", nullable = false)
    private String name;

    @Size(max = 50, message = "ICE must not exceed 50 characters")
    @Column(name = "ice", length = 50)
    private String ice;

    @Size(max = 50, message = "RC must not exceed 50 characters")
    @Column(name = "rc", length = 50)
    private String rc;

    @Column(name = "address", columnDefinition = "TEXT")
    private String address;

    @Email(message = "Please enter a valid email")
    @Size(max = 255, message = "Email must not exceed 255 characters")
    @Column(name = "email", length = 255)
    private String email;

    @Size(max = 20, message = "Phone must not exceed 20 characters")
    @Column(name = "phone", length = 20)
    private String phone;
    
    // Advanced address fields
    @Column(name = "city", length = 100)
    private String city;
    
    @Column(name = "postal_code", length = 20)
    private String postalCode;
    
    @Column(name = "country", length = 100)
    private String country;
    
    // Additional contact information
    @Column(name = "contact_person", length = 255)
    private String contactPerson;
    
    @Column(name = "website", length = 255)
    private String website;
    
    // Client categorization
    @Column(name = "client_type", length = 50)
    private String clientType = "INDIVIDUAL";
    
    @Column(name = "industry", length = 100)
    private String industry;
    
    // Tags for segmentation (PostgreSQL array type / H2 VARCHAR ARRAY)
    @Column(name = "tags", columnDefinition = "VARCHAR ARRAY")
    private String[] tags;
    
    @Column(name = "notes", columnDefinition = "TEXT")
    private String notes;
    
    // Payment terms
    @Column(name = "payment_terms")
    private Integer paymentTerms;
    
    @Column(name = "credit_limit", precision = 15, scale = 2)
    private BigDecimal creditLimit;
    
    @Column(name = "tax_exempt")
    private Boolean taxExempt = false;
    
    // Financial tracking (updated by triggers)
    @Column(name = "last_invoice_date")
    private LocalDate lastInvoiceDate;
    
    @Column(name = "total_invoiced", precision = 15, scale = 2)
    private BigDecimal totalInvoiced = BigDecimal.ZERO;
    
    @Column(name = "total_paid", precision = 15, scale = 2)
    private BigDecimal totalPaid = BigDecimal.ZERO;
    
    @Column(name = "outstanding_balance", precision = 15, scale = 2)
    private BigDecimal outstandingBalance = BigDecimal.ZERO;
    
    // Encryption metadata
    @Column(name = "is_encrypted")
    private Boolean isEncrypted = false;
    
    @Column(name = "encryption_version", length = 20)
    private String encryptionVersion;
    
    // Status
    @Column(name = "is_active", nullable = false)
    private Boolean isActive = true;
    
    // Audit fields
    @Column(name = "created_by")
    private UUID createdBy;
    
    @Column(name = "updated_by")
    private UUID updatedBy;

    // Constructors with required fields
    public ClientEntity(UUID businessId, String name) {
        this.businessId = businessId;
        this.name = name;
        this.clientType = "INDIVIDUAL";
        this.isActive = true;
        this.taxExempt = false;
        this.totalInvoiced = BigDecimal.ZERO;
        this.totalPaid = BigDecimal.ZERO;
        this.outstandingBalance = BigDecimal.ZERO;
    }
    
    /**
     * Convert String[] to Set<String> for domain layer
     */
    public Set<String> getTagsAsSet() {
        if (tags == null || tags.length == 0) {
            return new HashSet<>();
        }
        return new HashSet<>(java.util.Arrays.asList(tags));
    }
    
    /**
     * Set tags from Set<String> (for domain layer)
     */
    public void setTagsFromSet(Set<String> tagSet) {
        if (tagSet == null || tagSet.isEmpty()) {
            this.tags = new String[0];
        } else {
            this.tags = tagSet.toArray(new String[0]);
        }
    }
}
