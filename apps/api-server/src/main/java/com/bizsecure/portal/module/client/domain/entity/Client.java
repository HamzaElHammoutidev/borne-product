package com.bizsecure.portal.module.client.domain.entity;

import java.time.LocalDateTime;
import java.util.UUID;

public class Client {
    
    private UUID id;
    private UUID businessId;
    private String name;
    private String ice;
    private String rc;
    private String address;
    private String email;
    private String phone;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    
    // Constructors
    public Client() {}
    
    public Client(UUID businessId, String name) {
        this.businessId = businessId;
        this.name = name;
        this.createdAt = LocalDateTime.now();
        this.updatedAt = LocalDateTime.now();
    }
    
    public Client(UUID id, UUID businessId, String name, String ice, String rc, 
                 String address, String email, String phone, 
                 LocalDateTime createdAt, LocalDateTime updatedAt) {
        this.id = id;
        this.businessId = businessId;
        this.name = name;
        this.ice = ice;
        this.rc = rc;
        this.address = address;
        this.email = email;
        this.phone = phone;
        this.createdAt = createdAt;
        this.updatedAt = updatedAt;
    }
    
    // Business methods
    public void updateInfo(String name, String ice, String rc, String address, String email, String phone) {
        if (name != null && !name.trim().isEmpty()) {
            this.name = name;
        }
        this.ice = ice;
        this.rc = rc;
        this.address = address;
        this.email = email;
        this.phone = phone;
        this.updatedAt = LocalDateTime.now();
    }
    
    public boolean hasValidEmail() {
        return email != null && email.contains("@");
    }
    
    public boolean hasValidPhone() {
        return phone != null && !phone.trim().isEmpty();
    }
    
    // Getters and Setters
    public UUID getId() {
        return id;
    }
    
    public void setId(UUID id) {
        this.id = id;
    }
    
    public UUID getBusinessId() {
        return businessId;
    }
    
    public void setBusinessId(UUID businessId) {
        this.businessId = businessId;
    }
    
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
    
    public LocalDateTime getCreatedAt() {
        return createdAt;
    }
    
    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }
    
    public LocalDateTime getUpdatedAt() {
        return updatedAt;
    }
    
    public void setUpdatedAt(LocalDateTime updatedAt) {
        this.updatedAt = updatedAt;
    }
}

