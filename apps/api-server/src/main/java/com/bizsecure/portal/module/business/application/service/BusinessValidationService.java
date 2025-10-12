package com.bizsecure.portal.module.business.application.service;

import com.bizsecure.portal.module.business.application.dto.CreateBusinessRequest;
import com.bizsecure.portal.module.business.application.dto.UpdateBusinessRequest;
import com.bizsecure.portal.module.business.infrastructure.persistence.repository.BusinessJpaRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.regex.Pattern;

/**
 * Enterprise-level validation service for Business operations
 * Implements comprehensive business rule validation
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class BusinessValidationService {
    
    private final BusinessJpaRepository businessRepository;
    
    // Validation patterns
    private static final Pattern EMAIL_PATTERN = Pattern.compile(
        "^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Z|a-z]{2,}$"
    );
    private static final Pattern WEBSITE_PATTERN = Pattern.compile(
        "^https?://.*"
    );
    private static final Pattern MOROCCAN_PHONE_PATTERN = Pattern.compile(
        "^(\\+?212|0)?[5-7][0-9]{8}$"
    );
    private static final Pattern ICE_PATTERN = Pattern.compile(
        "^\\d{15}$"
    );
    
    /**
     * Validate create business request
     */
    public List<String> validateCreateRequest(CreateBusinessRequest request) {
        List<String> errors = new ArrayList<>();
        
        // Business name validation
        if (request.getBusinessName() == null || request.getBusinessName().trim().isEmpty()) {
            errors.add("Business name is required");
        } else if (request.getBusinessName().trim().length() < 2) {
            errors.add("Business name must be at least 2 characters");
        } else if (request.getBusinessName().length() > 255) {
            errors.add("Business name cannot exceed 255 characters");
        }
        
        // Owner ID validation
        if (request.getOwnerId() == null) {
            errors.add("Owner ID is required");
        }
        
        // Email validation
        if (request.getEmail() != null && !request.getEmail().trim().isEmpty()) {
            if (!EMAIL_PATTERN.matcher(request.getEmail()).matches()) {
                errors.add("Invalid email format");
            }
        }
        
        // Phone validation
        if (request.getPhone() != null && !request.getPhone().trim().isEmpty()) {
            if (!MOROCCAN_PHONE_PATTERN.matcher(request.getPhone()).matches()) {
                errors.add("Invalid Moroccan phone number format");
            }
        }
        
        // Website validation
        if (request.getWebsite() != null && !request.getWebsite().trim().isEmpty()) {
            if (!WEBSITE_PATTERN.matcher(request.getWebsite()).matches()) {
                errors.add("Website must start with http:// or https://");
            }
        }
        
        // ICE validation
        if (request.getIce() != null && !request.getIce().trim().isEmpty()) {
            if (!ICE_PATTERN.matcher(request.getIce()).matches()) {
                errors.add("ICE must be exactly 15 digits");
            } else {
                // Check if ICE already exists
                if (businessRepository.existsByIce(request.getIce())) {
                    errors.add("A business with this ICE already exists");
                }
            }
        }
        
        // Fiscal year end validation
        if (request.getFiscalYearEnd() != null) {
            if (request.getFiscalYearEnd() < 1 || request.getFiscalYearEnd() > 12) {
                errors.add("Fiscal year end must be between 1 and 12");
            }
        }
        
        return errors;
    }
    
    /**
     * Validate update business request
     */
    public List<String> validateUpdateRequest(UUID businessId, UpdateBusinessRequest request) {
        List<String> errors = new ArrayList<>();
        
        // Business name validation
        if (request.getBusinessName() != null && !request.getBusinessName().trim().isEmpty()) {
            if (request.getBusinessName().trim().length() < 2) {
                errors.add("Business name must be at least 2 characters");
            } else if (request.getBusinessName().length() > 255) {
                errors.add("Business name cannot exceed 255 characters");
            }
        }
        
        // Email validation
        if (request.getEmail() != null && !request.getEmail().trim().isEmpty()) {
            if (!EMAIL_PATTERN.matcher(request.getEmail()).matches()) {
                errors.add("Invalid email format");
            }
        }
        
        // Phone validation
        if (request.getPhone() != null && !request.getPhone().trim().isEmpty()) {
            if (!MOROCCAN_PHONE_PATTERN.matcher(request.getPhone()).matches()) {
                errors.add("Invalid Moroccan phone number format");
            }
        }
        
        // Website validation
        if (request.getWebsite() != null && !request.getWebsite().trim().isEmpty()) {
            if (!WEBSITE_PATTERN.matcher(request.getWebsite()).matches()) {
                errors.add("Website must start with http:// or https://");
            }
        }
        
        // ICE validation
        if (request.getIce() != null && !request.getIce().trim().isEmpty()) {
            if (!ICE_PATTERN.matcher(request.getIce()).matches()) {
                errors.add("ICE must be exactly 15 digits");
            } else {
                // Check if ICE already exists for another business
                businessRepository.findByIce(request.getIce()).ifPresent(existingBusiness -> {
                    if (!existingBusiness.getId().equals(businessId)) {
                        errors.add("A business with this ICE already exists");
                    }
                });
            }
        }
        
        // Fiscal year end validation
        if (request.getFiscalYearEnd() != null) {
            if (request.getFiscalYearEnd() < 1 || request.getFiscalYearEnd() > 12) {
                errors.add("Fiscal year end must be between 1 and 12");
            }
        }
        
        return errors;
    }
    
    /**
     * Validate subscription status
     */
    public boolean isValidSubscriptionStatus(String status) {
        if (status == null) return false;
        return status.equals("ACTIVE") || status.equals("TRIAL") || 
               status.equals("SUSPENDED") || status.equals("CANCELLED") || 
               status.equals("EXPIRED");
    }
    
    /**
     * Validate subscription plan
     */
    public boolean isValidSubscriptionPlan(String plan) {
        if (plan == null) return false;
        return plan.equals("BASIC") || plan.equals("PROFESSIONAL") || 
               plan.equals("ENTERPRISE") || plan.equals("CUSTOM");
    }
    
    /**
     * Check if business name is unique for owner
     */
    public boolean isBusinessNameUniqueForOwner(String businessName, UUID ownerId, UUID excludeBusinessId) {
        return businessRepository.findByBusinessNameAndOwnerId(businessName, ownerId)
            .map(existing -> existing.getId().equals(excludeBusinessId))
            .orElse(true);
    }
    
    /**
     * Validate Moroccan ICE format
     */
    public boolean isValidICE(String ice) {
        if (ice == null || ice.trim().isEmpty()) {
            return false;
        }
        return ICE_PATTERN.matcher(ice).matches();
    }
    
    /**
     * Validate email format
     */
    public boolean isValidEmail(String email) {
        if (email == null || email.trim().isEmpty()) {
            return false;
        }
        return EMAIL_PATTERN.matcher(email).matches();
    }
    
    /**
     * Validate Moroccan phone format
     */
    public boolean isValidMoroccanPhone(String phone) {
        if (phone == null || phone.trim().isEmpty()) {
            return false;
        }
        return MOROCCAN_PHONE_PATTERN.matcher(phone).matches();
    }
    
    /**
     * Validate website URL
     */
    public boolean isValidWebsite(String website) {
        if (website == null || website.trim().isEmpty()) {
            return false;
        }
        return WEBSITE_PATTERN.matcher(website).matches();
    }
}

