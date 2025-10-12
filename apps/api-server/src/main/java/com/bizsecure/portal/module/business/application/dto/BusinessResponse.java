package com.bizsecure.portal.module.business.application.dto;

import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;
import lombok.Builder;

import java.time.LocalDateTime;
import java.util.UUID;

/**
 * Response DTO for Business entity
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class BusinessResponse {
    
    private UUID id;
    private String businessName;
    private String address;
    private String city;
    private String postalCode;
    private String country;
    private String taxId;
    private String phone;
    private String email;
    private String website;
    private String logo;
    
    // Moroccan business identifiers
    private String ice;
    private String rc;
    private String cnss;
    private String ifField;
    private String patent;
    
    // Business metadata
    private UUID ownerId;
    private String industry;
    private String companySize;
    private Integer fiscalYearEnd;
    private String timezone;
    private String locale;
    
    // Status and subscription
    private Boolean isActive;
    private String subscriptionStatus;
    private String subscriptionPlan;
    private LocalDateTime subscriptionExpiresAt;
    
    // Computed fields
    private String fullAddress;
    private Boolean hasValidICE;
    private Boolean isSubscriptionExpired;
    
    // Timestamps
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}

