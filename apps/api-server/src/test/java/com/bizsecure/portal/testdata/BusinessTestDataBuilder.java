package com.bizsecure.portal.testdata;

import com.bizsecure.portal.module.business.domain.entity.Business;

import java.time.LocalDateTime;
import java.util.UUID;

public class BusinessTestDataBuilder {
    
    private UUID id;
    private String businessName;
    private String address;
    private String taxId;
    private String phone;
    private String email;
    private String website;
    private String logo;
    private UUID ownerId;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    
    public BusinessTestDataBuilder() {
        // Default values
        this.id = UUID.randomUUID();
        this.businessName = "Test Business";
        this.address = "123 Test Street, Test City, TC 12345";
        this.taxId = "TC123456789";
        this.phone = "+1-555-0123";
        this.email = "contact@testbusiness.com";
        this.website = "https://testbusiness.com";
        this.logo = "";
        this.ownerId = UUID.randomUUID();
        this.createdAt = LocalDateTime.now();
        this.updatedAt = LocalDateTime.now();
    }
    
    public static BusinessTestDataBuilder aBusiness() {
        return new BusinessTestDataBuilder();
    }
    
    public BusinessTestDataBuilder withId(UUID id) {
        this.id = id;
        return this;
    }
    
    public BusinessTestDataBuilder withBusinessName(String businessName) {
        this.businessName = businessName;
        return this;
    }
    
    public BusinessTestDataBuilder withAddress(String address) {
        this.address = address;
        return this;
    }
    
    public BusinessTestDataBuilder withTaxId(String taxId) {
        this.taxId = taxId;
        return this;
    }
    
    public BusinessTestDataBuilder withPhone(String phone) {
        this.phone = phone;
        return this;
    }
    
    public BusinessTestDataBuilder withEmail(String email) {
        this.email = email;
        return this;
    }
    
    public BusinessTestDataBuilder withWebsite(String website) {
        this.website = website;
        return this;
    }
    
    public BusinessTestDataBuilder withLogo(String logo) {
        this.logo = logo;
        return this;
    }
    
    public BusinessTestDataBuilder withOwnerId(UUID ownerId) {
        this.ownerId = ownerId;
        return this;
    }
    
    public BusinessTestDataBuilder withCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
        return this;
    }
    
    public BusinessTestDataBuilder withUpdatedAt(LocalDateTime updatedAt) {
        this.updatedAt = updatedAt;
        return this;
    }
    
    public BusinessTestDataBuilder withMinimalInfo() {
        this.taxId = null;
        this.phone = null;
        this.email = null;
        this.website = null;
        this.logo = null;
        return this;
    }
    
    public BusinessTestDataBuilder withCompleteInfo() {
        this.taxId = "COMPLETE123456";
        this.phone = "+1-555-9999";
        this.email = "complete@business.com";
        this.website = "https://completebusiness.com";
        this.logo = "https://completebusiness.com/logo.png";
        return this;
    }
    
    public Business build() {
        Business business = new Business(businessName, address, ownerId);
        business.setId(id);
        business.setTaxId(taxId);
        business.setPhone(phone);
        business.setEmail(email);
        business.setWebsite(website);
        business.setLogo(logo);
        business.setCreatedAt(createdAt);
        business.setUpdatedAt(updatedAt);
        return business;
    }
    
    // Convenience methods for common test scenarios
    public static Business createDefaultBusiness() {
        return aBusiness().build();
    }
    
    public static Business createMinimalBusiness() {
        return aBusiness().withMinimalInfo().build();
    }
    
    public static Business createCompleteBusiness() {
        return aBusiness().withCompleteInfo().build();
    }
    
    public static Business createBusinessForOwner(UUID ownerId) {
        return aBusiness().withOwnerId(ownerId).build();
    }
}
