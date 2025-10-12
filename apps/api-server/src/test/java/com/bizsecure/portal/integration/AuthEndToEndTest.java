package com.bizsecure.portal.integration;

import com.bizsecure.portal.module.auth.application.dto.LoginRequest;
import com.bizsecure.portal.module.auth.application.dto.RegisterRequest;
import com.bizsecure.portal.TestSecurityConfig;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.transaction.annotation.Transactional;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/**
 * End-to-end integration tests for Authentication APIs
 * These tests use a real H2 database and test the complete flow
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Import({TestSecurityConfig.class})
@Transactional
public class AuthEndToEndTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    public void testCompleteAuthenticationFlow() throws Exception {
        String testEmail = "integration@test.com";
        String testPassword = "TestPassword123!";
        String testName = "Integration Test User";

        // Step 1: Health check
        mockMvc.perform(get("/auth/health"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.message").value("Auth service is healthy"));

        // Step 2: Register a new user
        RegisterRequest registerRequest = new RegisterRequest(testEmail, testPassword, testName, null);
        
        MvcResult registerResult = mockMvc.perform(post("/auth/register")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(registerRequest)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.user.email").value(testEmail))
                .andExpect(jsonPath("$.data.user.name").value(testName))
                .andExpect(jsonPath("$.data.token").exists())
                .andReturn();

        // Extract token from registration response
        String registerResponse = registerResult.getResponse().getContentAsString();
        String token = extractTokenFromResponse(registerResponse);

        // Step 3: Login with the same credentials
        LoginRequest loginRequest = new LoginRequest(testEmail, testPassword);
        
        MvcResult loginResult = mockMvc.perform(post("/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(loginRequest)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.user.email").value(testEmail))
                .andExpect(jsonPath("$.data.token").exists())
                .andReturn();

        // Extract token from login response
        String loginResponse = loginResult.getResponse().getContentAsString();
        String loginToken = extractTokenFromResponse(loginResponse);

        // Step 4: Verify token endpoint
        mockMvc.perform(get("/auth/verify")
                .header("Authorization", "Bearer " + loginToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.email").value(testEmail));

        // Step 5: Get user profile
        mockMvc.perform(get("/users/profile")
                .header("Authorization", "Bearer " + loginToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.email").value(testEmail))
                .andExpect(jsonPath("$.data.name").value(testName));
    }

    @Test
    public void testInvalidCredentials() throws Exception {
        // Test login with non-existent user
        LoginRequest invalidLogin = new LoginRequest("nonexistent@test.com", "WrongPassword");
        
        mockMvc.perform(post("/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(invalidLogin)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.success").value(false));
    }

    @Test
    public void testRegisterDuplicateEmail() throws Exception {
        String email = "duplicate@test.com";
        String password = "TestPassword123!";
        String name = "Test User";

        RegisterRequest firstRegister = new RegisterRequest(email, password, name, null);
        
        // First registration should succeed
        mockMvc.perform(post("/auth/register")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(firstRegister)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.success").value(true));

        // Second registration with same email should fail
        RegisterRequest duplicateRegister = new RegisterRequest(email, password, "Another User", null);
        
        mockMvc.perform(post("/auth/register")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(duplicateRegister)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.success").value(false));
    }

    @Test
    public void testUnauthorizedAccess() throws Exception {
        // Test accessing protected endpoints without token
        mockMvc.perform(get("/users/profile"))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/auth/verify"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.success").value(false));
    }

    @Test
    public void testInvalidToken() throws Exception {
        // Test with invalid token
        String invalidToken = "invalid.jwt.token";
        
        mockMvc.perform(get("/users/profile")
                .header("Authorization", "Bearer " + invalidToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/auth/verify")
                .header("Authorization", "Bearer " + invalidToken))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.success").value(false));
    }

    /**
     * Helper method to extract JWT token from JSON response
     */
    private String extractTokenFromResponse(String jsonResponse) throws Exception {
        com.fasterxml.jackson.databind.JsonNode node = objectMapper.readTree(jsonResponse);
        return node.get("data").get("token").asText();
    }
}
