package com.bizsecure.portal.module.client.application.dto;

import com.bizsecure.portal.common.validation.ValidEmail;
import com.bizsecure.portal.common.validation.ValidName;
import com.bizsecure.portal.common.validation.ValidPhone;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.UUID;

/**
 * Create Contact Request DTO
 * 
 * Validation Rules:
 * - fullName is required (validated by @ValidName)
 * - At least one of email or phone must be provided
 * - email must be valid format if provided
 * - phone must be valid format if provided
 * - isPrimary defaults to false
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CreateContactRequest {
    
    /**
     * Client ID this contact belongs to (set by controller from path)
     * Note: Not validated here since it's set programmatically by the controller
     */
    private UUID clientId;
    
    /**
     * Full name of the contact person
     */
    @ValidName
    private String fullName;
    
    /**
     * Email address (optional but recommended)
     */
    @ValidEmail
    private String email;
    
    /**
     * Phone number (optional but recommended)
     */
    @ValidPhone
    private String phone;
    
    /**
     * Position/title/role (e.g., "CEO", "Accountant", "Purchasing Manager")
     */
    @Size(max = 100, message = "Position must not exceed 100 characters")
    private String position;
    
    /**
     * Is this the primary contact for the client?
     */
    @Builder.Default
    private Boolean isPrimary = false;
    
    /**
     * Additional notes about this contact
     */
    @Size(max = 500, message = "Notes must not exceed 500 characters")
    private String notes;
}

