package com.bizsecure.portal.module.business.application.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public class BusinessSettingsRequest {
    
    @NotBlank(message = "Business name is required")
    @Size(min = 2, max = 255, message = "Business name must be between 2 and 255 characters")
    private String businessName;
    
    @NotBlank(message = "Address is required")
    @Size(min = 5, max = 500, message = "Address must be between 5 and 500 characters")
    private String address;
    
    private String taxId;
    
    private String phone;
    
    @Email(message = "Please enter a valid email address")
    private String email;
    
    private String website;
    
    private String logo;
    
    // Default constructor for JSON deserialization
    public BusinessSettingsRequest() {}
    
    public BusinessSettingsRequest(String businessName, String address, String taxId, 
                                 String phone, String email, String website, String logo) {
        this.businessName = businessName;
        this.address = address;
        this.taxId = taxId;
        this.phone = phone;
        this.email = email;
        this.website = website;
        this.logo = logo;
    }
    
    // Getters and Setters
    public String getBusinessName() {
        return businessName;
    }
    
    public void setBusinessName(String businessName) {
        this.businessName = businessName;
    }
    
    public String getAddress() {
        return address;
    }
    
    public void setAddress(String address) {
        this.address = address;
    }
    
    public String getTaxId() {
        return taxId;
    }
    
    public void setTaxId(String taxId) {
        this.taxId = taxId;
    }
    
    public String getPhone() {
        return phone;
    }
    
    public void setPhone(String phone) {
        this.phone = phone;
    }
    
    public String getEmail() {
        return email;
    }
    
    public void setEmail(String email) {
        this.email = email;
    }
    
    public String getWebsite() {
        return website;
    }
    
    public void setWebsite(String website) {
        this.website = website;
    }
    
    public String getLogo() {
        return logo;
    }
    
    public void setLogo(String logo) {
        this.logo = logo;
    }
    
    @Override
    public String toString() {
        return "BusinessSettingsRequest{" +
                "businessName='" + businessName + '\'' +
                ", address='" + address + '\'' +
                ", taxId='" + taxId + '\'' +
                ", phone='" + phone + '\'' +
                ", email='" + email + '\'' +
                ", website='" + website + '\'' +
                '}';
    }
}
