package com.bizsecure.portal.module.business.application.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;

import java.time.LocalDateTime;

/**
 * Request DTO for updating business subscription
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class UpdateSubscriptionRequest {
    
    @NotBlank(message = "Subscription status is required")
    @Pattern(regexp = "ACTIVE|TRIAL|SUSPENDED|CANCELLED|EXPIRED", 
             message = "Invalid subscription status")
    private String subscriptionStatus;
    
    @NotBlank(message = "Subscription plan is required")
    @Pattern(regexp = "BASIC|PROFESSIONAL|ENTERPRISE|CUSTOM", 
             message = "Invalid subscription plan")
    private String subscriptionPlan;
    
    private LocalDateTime expiresAt;
}

