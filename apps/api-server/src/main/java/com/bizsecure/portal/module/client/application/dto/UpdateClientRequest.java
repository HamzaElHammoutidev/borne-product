package com.bizsecure.portal.module.client.application.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Size;

public class UpdateClientRequest {
    
    @Size(max = 255, message = "Client name must not exceed 255 characters")
    private String name;
    
    @Size(max = 50, message = "ICE must not exceed 50 characters")
    private String ice;
    
    @Size(max = 50, message = "RC must not exceed 50 characters")
    private String rc;
    
    private String address;
    
    @Email(message = "Please enter a valid email")
    @Size(max = 255, message = "Email must not exceed 255 characters")
    private String email;
    
    @Size(max = 20, message = "Phone must not exceed 20 characters")
    private String phone;
    
    // Constructors
    public UpdateClientRequest() {}
    
    public UpdateClientRequest(String name, String ice, String rc, String address, String email, String phone) {
        this.name = name;
        this.ice = ice;
        this.rc = rc;
        this.address = address;
        this.email = email;
        this.phone = phone;
    }
    
    // Getters and Setters
    public String getName() {
        return name;
    }
    
    public void setName(String name) {
        this.name = name;
    }
    
    public String getIce() {
        return ice;
    }
    
    public void setIce(String ice) {
        this.ice = ice;
    }
    
    public String getRc() {
        return rc;
    }
    
    public void setRc(String rc) {
        this.rc = rc;
    }
    
    public String getAddress() {
        return address;
    }
    
    public void setAddress(String address) {
        this.address = address;
    }
    
    public String getEmail() {
        return email;
    }
    
    public void setEmail(String email) {
        this.email = email;
    }
    
    public String getPhone() {
        return phone;
    }
    
    public void setPhone(String phone) {
        this.phone = phone;
    }
}

