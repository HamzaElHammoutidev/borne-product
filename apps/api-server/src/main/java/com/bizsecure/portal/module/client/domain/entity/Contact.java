package com.bizsecure.portal.module.client.domain.entity;

import java.time.LocalDateTime;
import java.util.UUID;

/**
 * Contact Domain Entity
 * 
 * Represents a contact person associated with a client.
 * Enables managing multiple contacts per client (primary, secondary, billing, technical, etc.)
 * 
 * Business Rules:
 * - Each contact must be associated with exactly one client
 * - At least one contact per client should be marked as primary
 * - Email and phone are optional but at least one should be provided
 * - Position/title is optional but recommended for professional contacts
 * 
 * @author BizSecure Engineering Team
 */
public class Contact {
    
    private UUID id;
    private UUID clientId;
    private String fullName;
    private String email;
    private String phone;
    private String position; // Job title / role (e.g., "CEO", "Accountant", "Purchasing Manager")
    private Boolean isPrimary; // Is this the primary contact for the client?
    private Boolean isActive; // Soft delete support
    private String notes; // Additional notes about this contact
    
    // Audit fields
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    private UUID createdBy;
    private UUID updatedBy;
    
    // Constructors
    
    public Contact() {
        this.isActive = true;
        this.isPrimary = false;
        this.createdAt = LocalDateTime.now();
        this.updatedAt = LocalDateTime.now();
    }
    
    public Contact(UUID clientId, String fullName) {
        this();
        this.clientId = clientId;
        this.fullName = fullName;
    }
    
    public Contact(UUID id, UUID clientId, String fullName, String email, String phone, 
                   String position, Boolean isPrimary, Boolean isActive, String notes,
                   LocalDateTime createdAt, LocalDateTime updatedAt, 
                   UUID createdBy, UUID updatedBy) {
        this.id = id;
        this.clientId = clientId;
        this.fullName = fullName;
        this.email = email;
        this.phone = phone;
        this.position = position;
        this.isPrimary = isPrimary != null ? isPrimary : false;
        this.isActive = isActive != null ? isActive : true;
        this.notes = notes;
        this.createdAt = createdAt;
        this.updatedAt = updatedAt;
        this.createdBy = createdBy;
        this.updatedBy = updatedBy;
    }
    
    // Business Methods
    
    /**
     * Update contact information
     * 
     * @param fullName New full name (required)
     * @param email New email (optional)
     * @param phone New phone (optional)
     * @param position New position/title (optional)
     * @param notes New notes (optional)
     */
    public void updateInfo(String fullName, String email, String phone, String position, String notes) {
        if (fullName != null && !fullName.trim().isEmpty()) {
            this.fullName = fullName.trim();
        }
        this.email = email;
        this.phone = phone;
        this.position = position;
        this.notes = notes;
        this.updatedAt = LocalDateTime.now();
    }
    
    /**
     * Mark this contact as primary
     * Note: Caller should ensure only one primary contact per client
     */
    public void markAsPrimary() {
        this.isPrimary = true;
        this.updatedAt = LocalDateTime.now();
    }
    
    /**
     * Mark this contact as non-primary
     */
    public void markAsNonPrimary() {
        this.isPrimary = false;
        this.updatedAt = LocalDateTime.now();
    }
    
    /**
     * Activate this contact (undo soft delete)
     */
    public void activate() {
        this.isActive = true;
        this.updatedAt = LocalDateTime.now();
    }
    
    /**
     * Deactivate this contact (soft delete)
     */
    public void deactivate() {
        this.isActive = false;
        this.updatedAt = LocalDateTime.now();
    }
    
    /**
     * Validate contact has at least email or phone
     */
    public boolean hasContactMethod() {
        return (email != null && !email.trim().isEmpty()) || 
               (phone != null && !phone.trim().isEmpty());
    }
    
    /**
     * Check if contact has valid email
     */
    public boolean hasValidEmail() {
        return email != null && email.contains("@");
    }
    
    /**
     * Check if contact has phone number
     */
    public boolean hasPhone() {
        return phone != null && !phone.trim().isEmpty();
    }
    
    // Getters and Setters
    
    public UUID getId() {
        return id;
    }
    
    public void setId(UUID id) {
        this.id = id;
    }
    
    public UUID getClientId() {
        return clientId;
    }
    
    public void setClientId(UUID clientId) {
        this.clientId = clientId;
    }
    
    public String getFullName() {
        return fullName;
    }
    
    public void setFullName(String fullName) {
        this.fullName = fullName;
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
    
    public String getPosition() {
        return position;
    }
    
    public void setPosition(String position) {
        this.position = position;
    }
    
    public Boolean getIsPrimary() {
        return isPrimary;
    }
    
    public void setIsPrimary(Boolean isPrimary) {
        this.isPrimary = isPrimary;
    }
    
    public Boolean getIsActive() {
        return isActive;
    }
    
    public void setIsActive(Boolean isActive) {
        this.isActive = isActive;
    }
    
    public String getNotes() {
        return notes;
    }
    
    public void setNotes(String notes) {
        this.notes = notes;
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
    
    public UUID getCreatedBy() {
        return createdBy;
    }
    
    public void setCreatedBy(UUID createdBy) {
        this.createdBy = createdBy;
    }
    
    public UUID getUpdatedBy() {
        return updatedBy;
    }
    
    public void setUpdatedBy(UUID updatedBy) {
        this.updatedBy = updatedBy;
    }
}

