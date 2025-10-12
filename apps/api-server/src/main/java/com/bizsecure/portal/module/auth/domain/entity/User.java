package com.bizsecure.portal.module.auth.domain.entity;

import com.bizsecure.portal.module.auth.domain.valueobject.Email;
import com.bizsecure.portal.module.auth.domain.valueobject.Password;
import com.bizsecure.portal.module.auth.domain.valueobject.UserRole;
import com.bizsecure.portal.module.auth.domain.valueobject.UserStatus;

import java.time.LocalDateTime;
import java.util.Objects;
import java.util.UUID;

public class User {
    private UUID id;
    private Email email;
    private Password password;
    private String name;
    private UserRole role;
    private UserStatus status;
    private UUID businessId;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    private LocalDateTime lastLogin;
    
    // Public constructor for JPA and adapters
    public User() {}
    
    public User(Email email, Password password, String name, UserRole role) {
        this.id = UUID.randomUUID();
        this.email = email;
        this.password = password;
        this.name = name;
        this.role = role;
        this.status = UserStatus.ACTIVE;
        this.createdAt = LocalDateTime.now();
        this.updatedAt = LocalDateTime.now();
    }
    
    public User(Email email, Password password, String name, UserRole role, UUID businessId) {
        this(email, password, name, role);
        this.businessId = businessId;
    }
    
    // Business methods
    public void updatePassword(Password newPassword) {
        this.password = newPassword;
        this.updatedAt = LocalDateTime.now();
    }
    
    public void updateProfile(String name) {
        if (name != null && !name.trim().isEmpty()) {
            this.name = name.trim();
            this.updatedAt = LocalDateTime.now();
        }
    }
    
    public void updateEmail(Email newEmail) {
        this.email = newEmail;
        this.updatedAt = LocalDateTime.now();
    }
    
    public void recordLogin() {
        this.lastLogin = LocalDateTime.now();
        this.updatedAt = LocalDateTime.now();
    }
    
    public void changeRole(UserRole newRole) {
        this.role = newRole;
        this.updatedAt = LocalDateTime.now();
    }
    
    public boolean hasBusiness() {
        return businessId != null;
    }
    
    public boolean isSuperAdmin() {
        return role.isSuperAdmin();
    }
    
    public boolean isAdmin() {
        return role.isAdmin();
    }
    
    public boolean canAccessBusiness(UUID businessId) {
        return isSuperAdmin() || isAdmin() || Objects.equals(this.businessId, businessId);
    }
    
    public void activate() {
        this.status = UserStatus.ACTIVE;
        this.updatedAt = LocalDateTime.now();
    }
    
    public void deactivate() {
        this.status = UserStatus.INACTIVE;
        this.updatedAt = LocalDateTime.now();
    }
    
    public void lock() {
        this.status = UserStatus.LOCKED;
        this.updatedAt = LocalDateTime.now();
    }
    
    public void unlock() {
        this.status = UserStatus.ACTIVE;
        this.updatedAt = LocalDateTime.now();
    }
    
    public boolean canLogin() {
        return status != null && status.canLogin();
    }
    
    // Getters
    public UUID getId() {
        return id;
    }
    
    public Email getEmail() {
        return email;
    }
    
    public Password getPassword() {
        return password;
    }
    
    public String getName() {
        return name;
    }
    
    public UserRole getRole() {
        return role;
    }
    
    public UserStatus getStatus() {
        return status;
    }
    
    public UUID getBusinessId() {
        return businessId;
    }
    
    public LocalDateTime getCreatedAt() {
        return createdAt;
    }
    
    public LocalDateTime getUpdatedAt() {
        return updatedAt;
    }
    
    public LocalDateTime getLastLogin() {
        return lastLogin;
    }
    
    // Setters for JPA
    public void setId(UUID id) {
        this.id = id;
    }
    
    public void setEmail(Email email) {
        this.email = email;
    }
    
    public void setPassword(Password password) {
        this.password = password;
    }
    
    public void setName(String name) {
        this.name = name;
    }
    
    public void setRole(UserRole role) {
        this.role = role;
    }
    
    public void setStatus(UserStatus status) {
        this.status = status;
    }
    
    public void setBusinessId(UUID businessId) {
        this.businessId = businessId;
    }
    
    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }
    
    public void setUpdatedAt(LocalDateTime updatedAt) {
        this.updatedAt = updatedAt;
    }
    
    public void setLastLogin(LocalDateTime lastLogin) {
        this.lastLogin = lastLogin;
    }
    
    @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (o == null || getClass() != o.getClass()) return false;
        User user = (User) o;
        return Objects.equals(id, user.id);
    }
    
    @Override
    public int hashCode() {
        return Objects.hash(id);
    }
    
    @Override
    public String toString() {
        return "User{" +
                "id=" + id +
                ", email=" + email +
                ", name='" + name + '\'' +
                ", role=" + role +
                ", businessId=" + businessId +
                '}';
    }
}
