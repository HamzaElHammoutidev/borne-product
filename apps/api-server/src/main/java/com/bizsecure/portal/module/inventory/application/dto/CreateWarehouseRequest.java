package com.bizsecure.portal.module.inventory.application.dto;

import jakarta.validation.constraints.*;

import java.util.UUID;

/**
 * DTO for creating a new warehouse location
 */
public class CreateWarehouseRequest {
    
    @NotBlank(message = "Warehouse name is required")
    @Size(min = 2, max = 255, message = "Warehouse name must be between 2 and 255 characters")
    private String name;
    
    @NotBlank(message = "Warehouse code is required")
    @Pattern(regexp = "^[A-Z0-9-]{2,50}$", message = "Warehouse code must be 2-50 characters (A-Z, 0-9, hyphen)")
    private String code;
    
    private String address;
    
    private String city;
    
    private String postalCode;
    
    private String country;
    
    private Boolean isPrimary;
    
    @Min(value = 1, message = "Capacity must be greater than zero")
    private Integer capacity;
    
    private UUID managerId;
    
    // Constructors
    public CreateWarehouseRequest() {}
    
    public CreateWarehouseRequest(String name, String code) {
        this.name = name;
        this.code = code;
    }
    
    // Getters and Setters
    public String getName() {
        return name;
    }
    
    public void setName(String name) {
        this.name = name;
    }
    
    public String getCode() {
        return code;
    }
    
    public void setCode(String code) {
        this.code = code;
    }
    
    public String getAddress() {
        return address;
    }
    
    public void setAddress(String address) {
        this.address = address;
    }
    
    public String getCity() {
        return city;
    }
    
    public void setCity(String city) {
        this.city = city;
    }
    
    public String getPostalCode() {
        return postalCode;
    }
    
    public void setPostalCode(String postalCode) {
        this.postalCode = postalCode;
    }
    
    public String getCountry() {
        return country;
    }
    
    public void setCountry(String country) {
        this.country = country;
    }
    
    public Boolean getIsPrimary() {
        return isPrimary;
    }
    
    public void setIsPrimary(Boolean isPrimary) {
        this.isPrimary = isPrimary;
    }
    
    public Integer getCapacity() {
        return capacity;
    }
    
    public void setCapacity(Integer capacity) {
        this.capacity = capacity;
    }
    
    public UUID getManagerId() {
        return managerId;
    }
    
    public void setManagerId(UUID managerId) {
        this.managerId = managerId;
    }
}

