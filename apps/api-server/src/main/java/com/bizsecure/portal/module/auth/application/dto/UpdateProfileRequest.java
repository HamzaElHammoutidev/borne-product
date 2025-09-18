package com.bizsecure.portal.module.auth.application.dto;

import com.bizsecure.portal.common.validation.ValidEmail;
import com.bizsecure.portal.common.validation.ValidName;

public class UpdateProfileRequest {
    
    @ValidName
    private String name;
    
    @ValidEmail
    private String email;
    
    // Default constructor for JSON deserialization
    public UpdateProfileRequest() {}
    
    public UpdateProfileRequest(String name, String email) {
        this.name = name;
        this.email = email;
    }
    
    // Getters and Setters
    public String getName() {
        return name;
    }
    
    public void setName(String name) {
        this.name = name;
    }
    
    public String getEmail() {
        return email;
    }
    
    public void setEmail(String email) {
        this.email = email;
    }
    
    @Override
    public String toString() {
        return "UpdateProfileRequest{" +
                "name='" + name + '\'' +
                ", email='" + email + '\'' +
                '}';
    }
}
