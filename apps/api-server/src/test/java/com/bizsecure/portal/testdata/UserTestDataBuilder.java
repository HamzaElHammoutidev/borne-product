package com.bizsecure.portal.testdata;

import com.bizsecure.portal.module.auth.domain.entity.User;
import com.bizsecure.portal.module.auth.domain.valueobject.Email;
import com.bizsecure.portal.module.auth.domain.valueobject.Password;
import com.bizsecure.portal.module.auth.domain.valueobject.UserRole;

import java.time.LocalDateTime;
import java.util.UUID;

public class UserTestDataBuilder {
    
    private UUID id;
    private Email email;
    private Password password;
    private String name;
    private UserRole role;
    private UUID businessId;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    private LocalDateTime lastLogin;
    
    public UserTestDataBuilder() {
        // Default values
        this.id = UUID.randomUUID();
        this.email = new Email("test@example.com");
        this.password = new Password("TestPassword123");
        this.name = "Test User";
        this.role = UserRole.USER;
        this.businessId = null;
        this.createdAt = LocalDateTime.now();
        this.updatedAt = LocalDateTime.now();
        this.lastLogin = null;
    }
    
    public static UserTestDataBuilder aUser() {
        return new UserTestDataBuilder();
    }
    
    public UserTestDataBuilder withId(UUID id) {
        this.id = id;
        return this;
    }
    
    public UserTestDataBuilder withEmail(String email) {
        this.email = new Email(email);
        return this;
    }
    
    public UserTestDataBuilder withPassword(String password) {
        this.password = new Password(password);
        return this;
    }
    
    public UserTestDataBuilder withName(String name) {
        this.name = name;
        return this;
    }
    
    public UserTestDataBuilder withRole(UserRole role) {
        this.role = role;
        return this;
    }
    
    public UserTestDataBuilder withBusinessId(UUID businessId) {
        this.businessId = businessId;
        return this;
    }
    
    public UserTestDataBuilder withCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
        return this;
    }
    
    public UserTestDataBuilder withUpdatedAt(LocalDateTime updatedAt) {
        this.updatedAt = updatedAt;
        return this;
    }
    
    public UserTestDataBuilder withLastLogin(LocalDateTime lastLogin) {
        this.lastLogin = lastLogin;
        return this;
    }
    
    public UserTestDataBuilder asAdmin() {
        this.role = UserRole.ADMIN;
        return this;
    }
    
    public UserTestDataBuilder withBusiness() {
        this.businessId = UUID.randomUUID();
        return this;
    }
    
    public User build() {
        User user = new User(email, password, name, role);
        user.setId(id);
        user.setBusinessId(businessId);
        user.setCreatedAt(createdAt);
        user.setUpdatedAt(updatedAt);
        user.setLastLogin(lastLogin);
        return user;
    }
    
    // Convenience methods for common test scenarios
    public static User createDefaultUser() {
        return aUser().build();
    }
    
    public static User createAdminUser() {
        return aUser().asAdmin().build();
    }
    
    public static User createUserWithBusiness() {
        return aUser().withBusiness().build();
    }
    
    public static User createUserWithEmail(String email) {
        return aUser().withEmail(email).build();
    }
}
