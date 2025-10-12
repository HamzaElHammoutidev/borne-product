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
 * Simple API tests to validate core functionality step by step
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Import({TestSecurityConfig.class})
@Transactional
public class SimpleAuthTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    public void testHealthEndpoint() throws Exception {
        mockMvc.perform(get("/auth/health"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.message").value("Auth service is healthy"));
    }

    @Test 
    public void testUserRegistration() throws Exception {
        RegisterRequest registerRequest = new RegisterRequest(
                "simple@test.com", 
                "TestPassword123!", 
                "Simple User", 
                null
        );
        
        MvcResult result = mockMvc.perform(post("/auth/register")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(registerRequest)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.user.email").value("simple@test.com"))
                .andExpect(jsonPath("$.data.user.name").value("Simple User"))
                .andExpect(jsonPath("$.data.token").exists())
                .andReturn();
                
        System.out.println("Registration Response: " + result.getResponse().getContentAsString());
    }

    @Test
    public void testUserLogin() throws Exception {
        // First register a user
        RegisterRequest registerRequest = new RegisterRequest(
                "login@test.com",
                "TestPassword123!",
                "Login User",
                null
        );
        
        mockMvc.perform(post("/auth/register")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(registerRequest)))
                .andExpect(status().isCreated());

        // Then login with same credentials
        LoginRequest loginRequest = new LoginRequest("login@test.com", "TestPassword123!");
        
        MvcResult result = mockMvc.perform(post("/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(loginRequest)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.user.email").value("login@test.com"))
                .andExpect(jsonPath("$.data.token").exists())
                .andReturn();
                
        System.out.println("Login Response: " + result.getResponse().getContentAsString());
    }

    @Test
    public void testInvalidLogin() throws Exception {
        LoginRequest invalidLogin = new LoginRequest("invalid@test.com", "WrongPassword");
        
        MvcResult result = mockMvc.perform(post("/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(invalidLogin)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.success").value(false))
                .andReturn();
                
        System.out.println("Invalid Login Response: " + result.getResponse().getContentAsString());
    }

    @Test
    public void testDuplicateRegistration() throws Exception {
        String email = "duplicate@test.com";
        RegisterRequest registerRequest = new RegisterRequest(email, "TestPassword123!", "Test User", null);
        
        // First registration should succeed
        mockMvc.perform(post("/auth/register")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(registerRequest)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.success").value(true));

        // Second registration should fail
        MvcResult result = mockMvc.perform(post("/auth/register")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(registerRequest)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.success").value(false))
                .andReturn();
                
        System.out.println("Duplicate Registration Response: " + result.getResponse().getContentAsString());
    }
}
