package com.bizsecure.portal.module.client.application.dto;

import com.bizsecure.portal.common.validation.ValidEmail;
import com.bizsecure.portal.common.validation.ValidName;
import com.bizsecure.portal.common.validation.ValidPhone;
import jakarta.validation.constraints.Size;

public class CreateClientRequest {
    
    @ValidName
    private String name;
    
    @Size(max = 50, message = "ICE must not exceed 50 characters")
    private String ice;
    
    @Size(max = 50, message = "RC must not exceed 50 characters")
    private String rc;
    
    @Size(max = 500, message = "Address must not exceed 500 characters")
    private String address;
    
    @ValidEmail
    private String email;
    
    @ValidPhone
    private String phone;
    
    // Constructors
    public CreateClientRequest() {}
    
    public CreateClientRequest(String name, String ice, String rc, String address, String email, String phone) {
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

