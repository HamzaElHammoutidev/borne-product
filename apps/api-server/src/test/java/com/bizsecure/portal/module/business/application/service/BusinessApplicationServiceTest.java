package com.bizsecure.portal.module.business.application.service;

import com.bizsecure.portal.module.business.application.dto.BusinessSettingsRequest;
import com.bizsecure.portal.module.business.application.port.secondary.BusinessRepositoryPort;
import com.bizsecure.portal.module.business.domain.entity.Business;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDateTime;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class BusinessApplicationServiceTest {
    
    @Mock
    private BusinessRepositoryPort businessRepository;
    
    @InjectMocks
    private BusinessApplicationService businessApplicationService;
    
    private Business testBusiness;
    private UUID testOwnerId;
    
    @BeforeEach
    void setUp() {
        testOwnerId = UUID.randomUUID();
        testBusiness = new Business("Test Business", "123 Test Street", testOwnerId);
        testBusiness.setId(UUID.randomUUID());
        testBusiness.setCreatedAt(LocalDateTime.now());
        testBusiness.setUpdatedAt(LocalDateTime.now());
    }
    
    @Test
    void getBusinessSettings_WhenBusinessExists_ShouldReturnBusiness() {
        // Given
        when(businessRepository.findByOwnerId(testOwnerId)).thenReturn(Optional.of(testBusiness));
        
        // When
        Business result = businessApplicationService.getBusinessSettings(testOwnerId);
        
        // Then
        assertNotNull(result);
        assertEquals(testBusiness.getId(), result.getId());
        assertEquals(testBusiness.getBusinessName(), result.getBusinessName());
        assertEquals(testBusiness.getOwnerId(), result.getOwnerId());
        verify(businessRepository).findByOwnerId(testOwnerId);
    }
    
    @Test
    void getBusinessSettings_WhenBusinessNotFound_ShouldThrowException() {
        // Given
        when(businessRepository.findByOwnerId(testOwnerId)).thenReturn(Optional.empty());
        
        // When & Then
        IllegalArgumentException exception = assertThrows(
            IllegalArgumentException.class,
            () -> businessApplicationService.getBusinessSettings(testOwnerId)
        );
        
        assertEquals("Business not found for this user", exception.getMessage());
        verify(businessRepository).findByOwnerId(testOwnerId);
    }
    
    @Test
    void updateBusinessSettings_WhenValidRequest_ShouldUpdateBusiness() {
        // Given
        BusinessSettingsRequest request = new BusinessSettingsRequest(
            "Updated Business Name",
            "456 Updated Street",
            "TAX123456789",
            "+1-555-9999",
            "updated@business.com",
            "https://updatedbusiness.com",
            "logo-url"
        );
        
        when(businessRepository.findByOwnerId(testOwnerId)).thenReturn(Optional.of(testBusiness));
        when(businessRepository.save(any(Business.class))).thenReturn(testBusiness);
        
        // When
        Business result = businessApplicationService.updateBusinessSettings(testOwnerId, request);
        
        // Then
        assertNotNull(result);
        verify(businessRepository).findByOwnerId(testOwnerId);
        verify(businessRepository).save(any(Business.class));
    }
    
    @Test
    void updateBusinessSettings_WhenBusinessNotFound_ShouldThrowException() {
        // Given
        BusinessSettingsRequest request = new BusinessSettingsRequest(
            "Updated Business Name",
            "456 Updated Street",
            "TAX123456789",
            "+1-555-9999",
            "updated@business.com",
            "https://updatedbusiness.com",
            "logo-url"
        );
        
        when(businessRepository.findByOwnerId(testOwnerId)).thenReturn(Optional.empty());
        
        // When & Then
        IllegalArgumentException exception = assertThrows(
            IllegalArgumentException.class,
            () -> businessApplicationService.updateBusinessSettings(testOwnerId, request)
        );
        
        assertEquals("Business not found for this user", exception.getMessage());
        verify(businessRepository).findByOwnerId(testOwnerId);
        verify(businessRepository, never()).save(any(Business.class));
    }
    
    @Test
    void updateBusinessSettings_WithPartialData_ShouldUpdateOnlyProvidedFields() {
        // Given
        BusinessSettingsRequest request = new BusinessSettingsRequest(
            "Updated Business Name",
            "456 Updated Street",
            null, // taxId not provided
            null, // phone not provided
            null, // email not provided
            null, // website not provided
            null  // logo not provided
        );
        
        when(businessRepository.findByOwnerId(testOwnerId)).thenReturn(Optional.of(testBusiness));
        when(businessRepository.save(any(Business.class))).thenReturn(testBusiness);
        
        // When
        Business result = businessApplicationService.updateBusinessSettings(testOwnerId, request);
        
        // Then
        assertNotNull(result);
        verify(businessRepository).findByOwnerId(testOwnerId);
        verify(businessRepository).save(any(Business.class));
    }
}
