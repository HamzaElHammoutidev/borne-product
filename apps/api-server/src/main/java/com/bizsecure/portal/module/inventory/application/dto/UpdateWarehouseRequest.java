package com.bizsecure.portal.module.inventory.application.dto;

import jakarta.validation.constraints.*;
import java.util.UUID;

/**
 * DTO for updating a warehouse location
 */
public class UpdateWarehouseRequest {
    
    @Size(min = 2, max = 255, message = "Warehouse name must be between 2 and 255 characters")
    private String name;
    
    private String address;
    private String city;
    private String postalCode;
    private String country;
    
    @Min(value = 1, message = "Capacity must be greater than zero")
    private Integer capacity;
    
    private UUID managerId;
    
    // Constructors
    public UpdateWarehouseRequest() {}
    
    // Getters and Setters
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    
    public String getAddress() { return address; }
    public void setAddress(String address) { this.address = address; }
    
    public String getCity() { return city; }
    public void setCity(String city) { this.city = city; }
    
    public String getPostalCode() { return postalCode; }
    public void setPostalCode(String postalCode) { this.postalCode = postalCode; }
    
    public String getCountry() { return country; }
    public void setCountry(String country) { this.country = country; }
    
    public Integer getCapacity() { return capacity; }
    public void setCapacity(Integer capacity) { this.capacity = capacity; }
    
    public UUID getManagerId() { return managerId; }
    public void setManagerId(UUID managerId) { this.managerId = managerId; }
}

