package com.bizsecure.portal.module.auth.infrastructure.adapter.primary;

import com.bizsecure.portal.module.auth.application.dto.ChangePasswordRequest;
import com.bizsecure.portal.module.auth.application.dto.RegisterRequest;
import com.bizsecure.portal.module.auth.application.dto.UpdateProfileRequest;
import com.bizsecure.portal.module.auth.application.port.secondary.UserRepositoryPort;
import com.bizsecure.portal.module.auth.domain.entity.User;
import com.bizsecure.portal.module.auth.domain.valueobject.Email;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.UUID;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class UserControllerIntegrationTest {
    
    @Autowired
    private MockMvc mockMvc;
    
    @Autowired
    private ObjectMapper objectMapper;
    
    @Autowired
    private UserRepositoryPort userRepository;
    
    private User testUser;
    private UUID testUserId;
    
    @BeforeEach
    void setUp() throws Exception {
        // Clean up any existing test data first
        userRepository.deleteAll();
        
        // Register a user through the actual registration endpoint to ensure proper persistence
        RegisterRequest registerRequest = new RegisterRequest(
            "test@example.com",
            "TestPassword123",
            "Test User",
            null // No business name for this test user
        );
        
        // Perform registration to create a real user
        var result = mockMvc.perform(post("/auth/register")
            .contentType(MediaType.APPLICATION_JSON)
            .content(objectMapper.writeValueAsString(registerRequest)))
            .andExpect(status().isCreated())
            .andReturn();
        
        // Extract the user ID from the response
        String responseContent = result.getResponse().getContentAsString();
        var responseJson = objectMapper.readTree(responseContent);
        String userIdString = responseJson.get("data").get("user").get("id").asText();
        testUserId = UUID.fromString(userIdString);
        
        // Get the user from repository to use in tests
        testUser = userRepository.findById(testUserId)
            .orElseThrow(() -> new RuntimeException("Failed to find registered test user"));
    }
    
    @Test
    void getProfile_WhenAuthenticated_ShouldReturnUserProfile() throws Exception {
        mockMvc.perform(get("/users/profile")
                .with(csrf())
                .with(user(testUserId.toString()))
                .contentType(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.id").exists())
                .andExpect(jsonPath("$.data.email").exists())
                .andExpect(jsonPath("$.data.name").exists())
                .andExpect(jsonPath("$.data.role").exists());
    }
    
    @Test
    void getProfile_WhenNotAuthenticated_ShouldReturnUnauthorized() throws Exception {
        mockMvc.perform(get("/users/profile")
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON))
                .andExpect(status().isForbidden());
    }
    
    @Test
    void updateProfile_WhenValidRequest_ShouldUpdateProfile() throws Exception {
        UpdateProfileRequest request = new UpdateProfileRequest("Updated Name", "updated@example.com");
        
        mockMvc.perform(patch("/users/profile")
                .with(csrf())
                .with(user(testUserId.toString()))
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.message").value("Profile updated successfully"));
    }
    
    @Test
    void updateProfile_WhenInvalidRequest_ShouldReturnBadRequest() throws Exception {
        UpdateProfileRequest request = new UpdateProfileRequest("", "invalid-email");
        
        mockMvc.perform(patch("/users/profile")
                .with(csrf())
                .with(user(testUserId.toString()))
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isBadRequest());
    }
    
    @Test
    void changePassword_WhenValidRequest_ShouldChangePassword() throws Exception {
        ChangePasswordRequest request = new ChangePasswordRequest(
            "TestPassword123",
            "NewPassword123",
            "NewPassword123"
        );
        
        mockMvc.perform(patch("/users/change-password")
                .with(csrf())
                .with(user(testUserId.toString()))
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.message").value("Password changed successfully"));
    }
    
    @Test
    void changePassword_WhenPasswordsDoNotMatch_ShouldReturnBadRequest() throws Exception {
        ChangePasswordRequest request = new ChangePasswordRequest(
            "TestPassword123",
            "NewPassword123",
            "DifferentPassword123"
        );
        
        mockMvc.perform(patch("/users/change-password")
                .with(csrf())
                .with(user(testUserId.toString()))
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.message").value(org.hamcrest.Matchers.containsString("do not match")));
    }
    
    @Test
    void changePassword_WhenCurrentPasswordIncorrect_ShouldReturnBadRequest() throws Exception {
        ChangePasswordRequest request = new ChangePasswordRequest(
            "WrongPassword",
            "NewPassword123",
            "NewPassword123"
        );
        
        mockMvc.perform(patch("/users/change-password")
                .with(csrf())
                .with(user(testUserId.toString()))
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.message").value(org.hamcrest.Matchers.containsString("incorrect")));
    }
    
    @Test
    void health_ShouldReturnHealthy() throws Exception {
        mockMvc.perform(get("/users/health")
                .with(csrf())
                .with(user(testUserId.toString()))
                .contentType(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.message").value("User service is healthy"));
    }
}
