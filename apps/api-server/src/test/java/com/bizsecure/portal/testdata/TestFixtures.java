package com.bizsecure.portal.testdata;

import com.bizsecure.portal.module.auth.application.dto.ChangePasswordRequest;
import com.bizsecure.portal.module.auth.application.dto.UpdateProfileRequest;
import com.bizsecure.portal.module.business.application.dto.BusinessSettingsRequest;
import com.bizsecure.portal.module.business.domain.entity.Business;
import com.bizsecure.portal.module.auth.domain.entity.User;

import java.util.UUID;

public class TestFixtures {
    
    // User-related fixtures
    public static final UUID DEFAULT_USER_ID = UUID.fromString("123e4567-e89b-12d3-a456-426614174000");
    public static final UUID ADMIN_USER_ID = UUID.fromString("123e4567-e89b-12d3-a456-426614174001");
    public static final UUID BUSINESS_OWNER_ID = UUID.fromString("123e4567-e89b-12d3-a456-426614174002");
    
    public static final String DEFAULT_EMAIL = "test@example.com";
    public static final String ADMIN_EMAIL = "admin@example.com";
    public static final String BUSINESS_OWNER_EMAIL = "owner@example.com";
    
    public static final String DEFAULT_PASSWORD = "TestPassword123";
    public static final String NEW_PASSWORD = "NewPassword123";
    
    // Business-related fixtures
    public static final UUID DEFAULT_BUSINESS_ID = UUID.fromString("987fcdeb-51a2-43d1-b456-426614174000");
    public static final String DEFAULT_BUSINESS_NAME = "Test Business Corp";
    public static final String DEFAULT_BUSINESS_ADDRESS = "123 Business Street, Business City, BC 12345";
    public static final String DEFAULT_TAX_ID = "BC123456789";
    public static final String DEFAULT_PHONE = "+1-555-0123";
    public static final String DEFAULT_BUSINESS_EMAIL = "contact@testbusiness.com";
    public static final String DEFAULT_WEBSITE = "https://testbusiness.com";
    
    // Test data creation methods
    public static User createDefaultUser() {
        return UserTestDataBuilder.aUser()
                .withId(DEFAULT_USER_ID)
                .withEmail(DEFAULT_EMAIL)
                .build();
    }
    
    public static User createAdminUser() {
        return UserTestDataBuilder.aUser()
                .withId(ADMIN_USER_ID)
                .withEmail(ADMIN_EMAIL)
                .asAdmin()
                .build();
    }
    
    public static User createBusinessOwnerUser() {
        return UserTestDataBuilder.aUser()
                .withId(BUSINESS_OWNER_ID)
                .withEmail(BUSINESS_OWNER_EMAIL)
                .withBusiness()
                .build();
    }
    
    public static Business createDefaultBusiness() {
        return BusinessTestDataBuilder.aBusiness()
                .withId(DEFAULT_BUSINESS_ID)
                .withBusinessName(DEFAULT_BUSINESS_NAME)
                .withAddress(DEFAULT_BUSINESS_ADDRESS)
                .withTaxId(DEFAULT_TAX_ID)
                .withPhone(DEFAULT_PHONE)
                .withEmail(DEFAULT_BUSINESS_EMAIL)
                .withWebsite(DEFAULT_WEBSITE)
                .withOwnerId(BUSINESS_OWNER_ID)
                .build();
    }
    
    public static UpdateProfileRequest createValidUpdateProfileRequest() {
        return new UpdateProfileRequest("Updated Name", "updated@example.com");
    }
    
    public static UpdateProfileRequest createInvalidUpdateProfileRequest() {
        return new UpdateProfileRequest("", "invalid-email");
    }
    
    public static ChangePasswordRequest createValidChangePasswordRequest() {
        return new ChangePasswordRequest(DEFAULT_PASSWORD, NEW_PASSWORD, NEW_PASSWORD);
    }
    
    public static ChangePasswordRequest createInvalidChangePasswordRequest() {
        return new ChangePasswordRequest(DEFAULT_PASSWORD, NEW_PASSWORD, "DifferentPassword123");
    }
    
    public static BusinessSettingsRequest createValidBusinessSettingsRequest() {
        return new BusinessSettingsRequest(
                "Updated Business Name",
                "456 Updated Street",
                "TAX987654321",
                "+1-555-9999",
                "updated@business.com",
                "https://updatedbusiness.com",
                "logo-url"
        );
    }
    
    public static BusinessSettingsRequest createInvalidBusinessSettingsRequest() {
        return new BusinessSettingsRequest(
                "", // Empty business name
                "Short", // Too short address
                "TAX123456789",
                "+1-555-9999",
                "invalid-email", // Invalid email
                "not-a-url", // Invalid URL
                "logo-url"
        );
    }
    
    public static BusinessSettingsRequest createMinimalBusinessSettingsRequest() {
        return new BusinessSettingsRequest(
                "Minimal Business",
                "123 Minimal Street",
                null, // taxId not provided
                null, // phone not provided
                null, // email not provided
                null, // website not provided
                null  // logo not provided
        );
    }
}
