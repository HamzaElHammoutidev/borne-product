package com.bizsecure.portal.module.business.infrastructure.adapter.primary;

import com.bizsecure.portal.module.business.application.dto.BusinessSettingsRequest;
import com.bizsecure.portal.module.business.application.port.secondary.BusinessRepositoryPort;
import com.bizsecure.portal.module.business.domain.entity.Business;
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
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
class BusinessControllerIntegrationTest {
    
    @Autowired
    private MockMvc mockMvc;
    
    @Autowired
    private ObjectMapper objectMapper;
    
    @Autowired
    private BusinessRepositoryPort businessRepository;
    
    private Business testBusiness;
    private UUID testOwnerId;
    
    @BeforeEach
    void setUp() {
        // Clean up any existing test data first
        businessRepository.deleteAll();
        
        testOwnerId = UUID.fromString("123e4567-e89b-12d3-a456-426614174000");
        testBusiness = new Business("Test Business", "123 Test Street", testOwnerId);
        testBusiness.setId(UUID.randomUUID());
        testBusiness.setCreatedAt(LocalDateTime.now());
        testBusiness.setUpdatedAt(LocalDateTime.now());
        businessRepository.save(testBusiness);
    }
    
    @Test
    @WithMockUser(username = "123e4567-e89b-12d3-a456-426614174000")
    void getBusinessSettings_WhenAuthenticated_ShouldReturnBusinessSettings() throws Exception {
        mockMvc.perform(get("/business/settings")
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.id").exists())
                .andExpect(jsonPath("$.data.businessName").exists())
                .andExpect(jsonPath("$.data.address").exists())
                .andExpect(jsonPath("$.data.ownerId").exists());
    }
    
    @Test
    void getBusinessSettings_WhenNotAuthenticated_ShouldReturnUnauthorized() throws Exception {
        mockMvc.perform(get("/business/settings")
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON))
                .andExpect(status().isForbidden());
    }
    
    @Test
    @WithMockUser(username = "123e4567-e89b-12d3-a456-426614174000")
    void updateBusinessSettings_WhenValidRequest_ShouldUpdateBusinessSettings() throws Exception {
        BusinessSettingsRequest request = new BusinessSettingsRequest(
            "Updated Business Name",
            "456 Updated Street",
            "TAX123456789",
            "+1-555-9999",
            "updated@business.com",
            "https://updatedbusiness.com",
            "logo-url"
        );
        
        mockMvc.perform(patch("/business/settings")
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.message").value("Business settings updated successfully"));
    }
    
    @Test
    @WithMockUser(username = "123e4567-e89b-12d3-a456-426614174000")
    void updateBusinessSettings_WhenInvalidRequest_ShouldReturnBadRequest() throws Exception {
        BusinessSettingsRequest request = new BusinessSettingsRequest(
            "", // Empty business name
            "Short", // Too short address
            "TAX123456789",
            "+1-555-9999",
            "invalid-email", // Invalid email
            "not-a-url", // Invalid URL
            "logo-url"
        );
        
        mockMvc.perform(patch("/business/settings")
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isBadRequest());
    }
    
    @Test
    @WithMockUser(username = "123e4567-e89b-12d3-a456-426614174000")
    void updateBusinessSettings_WithPartialData_ShouldUpdateOnlyProvidedFields() throws Exception {
        BusinessSettingsRequest request = new BusinessSettingsRequest(
            "Updated Business Name",
            "456 Updated Street",
            null, // taxId not provided
            null, // phone not provided
            null, // email not provided
            null, // website not provided
            null  // logo not provided
        );
        
        mockMvc.perform(patch("/business/settings")
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.message").value("Business settings updated successfully"));
    }
    
    @Test
    @WithMockUser(username = "123e4567-e89b-12d3-a456-426614174000")
    void health_ShouldReturnHealthy() throws Exception {
        mockMvc.perform(get("/business/health")
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.message").value("Business service is healthy"));
    }
}
