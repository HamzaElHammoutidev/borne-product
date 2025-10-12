package com.bizsecure.portal.module.client.application.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.UUID;

/**
 * Contact Response DTO
 * 
 * Returned from API endpoints containing complete contact information
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ContactResponse {
    
    /**
     * Contact ID
     */
    private UUID id;
    
    /**
     * Client ID this contact belongs to
     */
    private UUID clientId;
    
    /**
     * Full name of the contact person
     */
    private String fullName;
    
    /**
     * Email address
     */
    private String email;
    
    /**
     * Phone number
     */
    private String phone;
    
    /**
     * Position/title/role
     */
    private String position;
    
    /**
     * Is this the primary contact?
     */
    private Boolean isPrimary;
    
    /**
     * Is this contact active?
     */
    private Boolean isActive;
    
    /**
     * Additional notes
     */
    private String notes;
    
    /**
     * Creation timestamp
     */
    private LocalDateTime createdAt;
    
    /**
     * Last update timestamp
     */
    private LocalDateTime updatedAt;
    
    /**
     * User who created this contact
     */
    private UUID createdBy;
    
    /**
     * User who last updated this contact
     */
    private UUID updatedBy;
}

