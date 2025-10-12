package com.bizsecure.portal.module.client.infrastructure.persistence.entity;

import com.bizsecure.portal.entity.BaseEntity;
import jakarta.persistence.*;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.util.UUID;

/**
 * Contact JPA Entity
 * 
 * Maps to the client_contacts table in the database.
 * Represents a contact person associated with a client.
 * 
 * Relationships:
 * - ManyToOne with ClientEntity (via client_id)
 * 
 * @author BizSecure Engineering Team
 */
@Entity
@Table(name = "client_contacts", indexes = {
        @Index(name = "idx_contacts_client_id", columnList = "client_id"),
        @Index(name = "idx_contacts_is_primary", columnList = "is_primary"),
        @Index(name = "idx_contacts_is_active", columnList = "is_active")
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class ContactEntity extends BaseEntity {
    
    /**
     * Client ID this contact belongs to (FK to clients table)
     */
    @NotNull(message = "Client ID is required")
    @Column(name = "client_id", nullable = false)
    private UUID clientId;
    
    /**
     * Full name of the contact person
     */
    @NotBlank(message = "Contact name is required")
    @Size(max = 255, message = "Contact name must not exceed 255 characters")
    @Column(name = "full_name", nullable = false, length = 255)
    private String fullName;
    
    /**
     * Email address
     */
    @Email(message = "Please enter a valid email")
    @Size(max = 255, message = "Email must not exceed 255 characters")
    @Column(name = "email", length = 255)
    private String email;
    
    /**
     * Phone number
     */
    @Size(max = 20, message = "Phone must not exceed 20 characters")
    @Column(name = "phone", length = 20)
    private String phone;
    
    /**
     * Position/title/role (e.g., "CEO", "Accountant", "Purchasing Manager")
     */
    @Size(max = 100, message = "Position must not exceed 100 characters")
    @Column(name = "position", length = 100)
    private String position;
    
    /**
     * Is this the primary contact for the client?
     */
    @Column(name = "is_primary", nullable = false)
    private Boolean isPrimary = false;
    
    /**
     * Is this contact active? (soft delete support)
     */
    @Column(name = "is_active", nullable = false)
    private Boolean isActive = true;
    
    /**
     * Additional notes about this contact
     */
    @Size(max = 500, message = "Notes must not exceed 500 characters")
    @Column(name = "notes", length = 500)
    private String notes;
    
    /**
     * User who created this contact
     */
    @Column(name = "created_by")
    private UUID createdBy;
    
    /**
     * User who last updated this contact
     */
    @Column(name = "updated_by")
    private UUID updatedBy;
    
    /**
     * Many-to-One relationship with Client
     * Note: We use clientId field directly for queries instead of loading the full Client object
     * This avoids lazy loading issues and improves performance
     */
    // @ManyToOne(fetch = FetchType.LAZY)
    // @JoinColumn(name = "client_id", insertable = false, updatable = false)
    // private ClientEntity client;
    
    // Constructor with required fields
    public ContactEntity(UUID clientId, String fullName) {
        this.clientId = clientId;
        this.fullName = fullName;
        this.isPrimary = false;
        this.isActive = true;
    }
}

