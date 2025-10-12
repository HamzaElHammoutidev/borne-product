package com.bizsecure.portal.module.business.application.dto;

import jakarta.validation.constraints.*;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;

import java.util.UUID;

/**
 * Request DTO for creating a new business
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class CreateBusinessRequest {
    
    @NotBlank(message = "Business name is required")
    @Size(min = 2, max = 255, message = "Business name must be between 2 and 255 characters")
    private String businessName;
    
    @Size(max = 1000, message = "Address cannot exceed 1000 characters")
    private String address;
    
    @Size(max = 100, message = "City cannot exceed 100 characters")
    private String city;
    
    @Size(max = 20, message = "Postal code cannot exceed 20 characters")
    private String postalCode;
    
    @Size(max = 100, message = "Country cannot exceed 100 characters")
    private String country = "Morocco";
    
    @Size(max = 50, message = "Tax ID cannot exceed 50 characters")
    private String taxId;
    
    @Pattern(regexp = "^(\\+?212|0)?[5-7][0-9]{8}$", message = "Invalid Moroccan phone number format")
    private String phone;
    
    @Email(message = "Invalid email format")
    @Size(max = 255, message = "Email cannot exceed 255 characters")
    private String email;
    
    @Pattern(regexp = "^https?://.*", message = "Website must start with http:// or https://")
    @Size(max = 255, message = "Website cannot exceed 255 characters")
    private String website;
    
    @Size(max = 500, message = "Logo URL cannot exceed 500 characters")
    private String logo;
    
    // Moroccan business identifiers
    @Pattern(regexp = "^\\d{15}$", message = "ICE must be exactly 15 digits")
    private String ice;
    
    @Size(max = 50, message = "RC cannot exceed 50 characters")
    private String rc;
    
    @Size(max = 50, message = "CNSS cannot exceed 50 characters")
    private String cnss;
    
    @Size(max = 50, message = "IF cannot exceed 50 characters")
    private String ifField;
    
    @Size(max = 50, message = "Patent cannot exceed 50 characters")
    private String patent;
    
    // Business metadata
    @NotNull(message = "Owner ID is required")
    private UUID ownerId;
    
    @Size(max = 100, message = "Industry cannot exceed 100 characters")
    private String industry;
    
    @Size(max = 50, message = "Company size cannot exceed 50 characters")
    private String companySize;
    
    @Min(value = 1, message = "Fiscal year end must be between 1 and 12")
    @Max(value = 12, message = "Fiscal year end must be between 1 and 12")
    private Integer fiscalYearEnd;
    
    @Size(max = 50, message = "Timezone cannot exceed 50 characters")
    private String timezone = "Africa/Casablanca";
    
    @Size(max = 10, message = "Locale cannot exceed 10 characters")
    private String locale = "fr_MA";
}

