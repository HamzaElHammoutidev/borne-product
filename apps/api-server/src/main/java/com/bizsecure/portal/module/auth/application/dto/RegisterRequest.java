package com.bizsecure.portal.module.auth.application.dto;

import com.bizsecure.portal.common.validation.ValidEmail;
import com.bizsecure.portal.common.validation.ValidName;
import com.bizsecure.portal.common.validation.ValidPassword;
import jakarta.validation.constraints.Size;

public class RegisterRequest {
    
    @ValidEmail
    private String email;
    
    @ValidPassword
    private String password;
    
    @ValidName
    private String name;
    
    @Size(min = 2, max = 255, message = "Business name must be between 2 and 255 characters")
    private String businessName;

    // Constructors
    public RegisterRequest() {}

    public RegisterRequest(String email, String password, String name, String businessName) {
        this.email = email;
        this.password = password;
        this.name = name;
        this.businessName = businessName;
    }

    // Getters and Setters
    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public String getPassword() {
        return password;
    }

    public void setPassword(String password) {
        this.password = password;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getBusinessName() {
        return businessName;
    }

    public void setBusinessName(String businessName) {
        this.businessName = businessName;
    }
}








