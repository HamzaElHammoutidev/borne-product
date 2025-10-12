package com.bizsecure.portal.module.business.application.dto;

import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;
import lombok.Builder;

import java.time.LocalDateTime;
import java.util.UUID;

/**
 * Response DTO for Business list items (lightweight version)
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class BusinessListResponse {
    
    private UUID id;
    private String businessName;
    private String city;
    private String country;
    private String phone;
    private String email;
    private String ice;
    private String industry;
    private String companySize;
    private Boolean isActive;
    private String subscriptionStatus;
    private String subscriptionPlan;
    private LocalDateTime subscriptionExpiresAt;
    private LocalDateTime createdAt;
    
    // Summary stats
    private Long totalInvoices;
    private Long activeClients;
    private Boolean isSubscriptionExpired;
}

