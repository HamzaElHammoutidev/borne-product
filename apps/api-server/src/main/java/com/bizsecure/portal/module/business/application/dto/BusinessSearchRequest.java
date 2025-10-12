package com.bizsecure.portal.module.business.application.dto;

import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;
import lombok.Builder;

/**
 * Request DTO for searching businesses
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class BusinessSearchRequest {
    
    private String searchTerm;
    private String industry;
    private String companySize;
    private String country;
    private String city;
    private Boolean isActive;
    private String subscriptionStatus;
    private String subscriptionPlan;
    private Boolean subscriptionExpired;
    
    // Pagination
    private Integer page = 0;
    private Integer size = 20;
    private String sortBy = "businessName";
    private String sortDirection = "ASC";
}

