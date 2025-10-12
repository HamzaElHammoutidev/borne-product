package com.bizsecure.portal.module.client.application.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Update Contact Request DTO
 * 
 * All fields are optional for partial updates (PATCH semantics)
 * At least one field should be provided for a meaningful update
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class UpdateContactRequest {
    
    /**
     * Full name of the contact person
     */
    @Size(max = 255, message = "Full name must not exceed 255 characters")
    private String fullName;
    
    /**
     * Email address
     */
    @Email(message = "Please enter a valid email")
    @Size(max = 255, message = "Email must not exceed 255 characters")
    private String email;
    
    /**
     * Phone number
     */
    @Size(max = 20, message = "Phone must not exceed 20 characters")
    private String phone;
    
    /**
     * Position/title/role
     */
    @Size(max = 100, message = "Position must not exceed 100 characters")
    private String position;
    
    /**
     * Is this the primary contact?
     * Note: Setting this to true may unset other contacts as primary
     */
    private Boolean isPrimary;
    
    /**
     * Additional notes about this contact
     */
    @Size(max = 500, message = "Notes must not exceed 500 characters")
    private String notes;
}

