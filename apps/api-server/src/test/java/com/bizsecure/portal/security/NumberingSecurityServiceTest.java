package com.bizsecure.portal.security;

import com.bizsecure.portal.entity.NumberingSequence;
import com.bizsecure.portal.module.auth.infrastructure.persistence.entity.UserEntity;
import com.bizsecure.portal.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;

import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

/**
 * Comprehensive test suite for NumberingSecurityService.
 * Tests role-based access control and permission validation.
 */
@ExtendWith(MockitoExtension.class)
class NumberingSecurityServiceTest {

    @Mock
    private UserRepository userRepository;
    
    @Mock
    private Authentication authentication;
    
    @Mock
    private SecurityContext securityContext;
    
    @InjectMocks
    private NumberingSecurityService securityService;
    
    private UserEntity testUser;
    private UUID testBusinessId;
    private NumberingSequence testSequence;
    
    @BeforeEach
    void setUp() {
        testBusinessId = UUID.randomUUID();
        
        // Create test user
        testUser = new UserEntity();
        testUser.setId(UUID.randomUUID());
        testUser.setEmail("test@example.com");
        testUser.setBusinessId(testBusinessId);
        testUser.setRole("admin");
        
        // Create test sequence
        testSequence = new NumberingSequence();
        testSequence.setId(UUID.randomUUID());
        testSequence.setBusinessId(testBusinessId);
        testSequence.setSequenceType(NumberingSequence.SequenceType.INVOICE);
        
        // Setup security context
        SecurityContextHolder.setContext(securityContext);
    }
    
    @Test
    void testHasPermission_AdminUser() {
        // Arrange
        when(securityContext.getAuthentication()).thenReturn(authentication);
        when(authentication.isAuthenticated()).thenReturn(true);
        when(authentication.getName()).thenReturn("test@example.com");
        when(userRepository.findByEmail("test@example.com")).thenReturn(Optional.of(testUser));
        
        // Act & Assert
        assertTrue(securityService.hasPermission(NumberingSecurityService.NumberingPermission.VIEW_SEQUENCES));
        assertTrue(securityService.hasPermission(NumberingSecurityService.NumberingPermission.CREATE_SEQUENCES));
        assertTrue(securityService.hasPermission(NumberingSecurityService.NumberingPermission.UPDATE_SEQUENCES));
        assertTrue(securityService.hasPermission(NumberingSecurityService.NumberingPermission.DELETE_SEQUENCES));
        assertTrue(securityService.hasPermission(NumberingSecurityService.NumberingPermission.GENERATE_NUMBERS));
        assertTrue(securityService.hasPermission(NumberingSecurityService.NumberingPermission.MANAGE_SETTINGS));
    }
    
    @Test
    void testHasPermission_ManagerUser() {
        // Arrange
        testUser.setRole("manager");
        when(securityContext.getAuthentication()).thenReturn(authentication);
        when(authentication.isAuthenticated()).thenReturn(true);
        when(authentication.getName()).thenReturn("test@example.com");
        when(userRepository.findByEmail("test@example.com")).thenReturn(Optional.of(testUser));
        
        // Act & Assert
        assertTrue(securityService.hasPermission(NumberingSecurityService.NumberingPermission.VIEW_SEQUENCES));
        assertTrue(securityService.hasPermission(NumberingSecurityService.NumberingPermission.CREATE_SEQUENCES));
        assertTrue(securityService.hasPermission(NumberingSecurityService.NumberingPermission.UPDATE_SEQUENCES));
        assertFalse(securityService.hasPermission(NumberingSecurityService.NumberingPermission.DELETE_SEQUENCES));
        assertTrue(securityService.hasPermission(NumberingSecurityService.NumberingPermission.GENERATE_NUMBERS));
        assertFalse(securityService.hasPermission(NumberingSecurityService.NumberingPermission.MANAGE_SETTINGS));
    }
    
    @Test
    void testHasPermission_RegularUser() {
        // Arrange
        testUser.setRole("user");
        when(securityContext.getAuthentication()).thenReturn(authentication);
        when(authentication.isAuthenticated()).thenReturn(true);
        when(authentication.getName()).thenReturn("test@example.com");
        when(userRepository.findByEmail("test@example.com")).thenReturn(Optional.of(testUser));
        
        // Act & Assert
        assertTrue(securityService.hasPermission(NumberingSecurityService.NumberingPermission.VIEW_SEQUENCES));
        assertFalse(securityService.hasPermission(NumberingSecurityService.NumberingPermission.CREATE_SEQUENCES));
        assertFalse(securityService.hasPermission(NumberingSecurityService.NumberingPermission.UPDATE_SEQUENCES));
        assertFalse(securityService.hasPermission(NumberingSecurityService.NumberingPermission.DELETE_SEQUENCES));
        assertTrue(securityService.hasPermission(NumberingSecurityService.NumberingPermission.GENERATE_NUMBERS));
        assertFalse(securityService.hasPermission(NumberingSecurityService.NumberingPermission.MANAGE_SETTINGS));
    }
    
    @Test
    void testHasPermission_ViewerUser() {
        // Arrange
        testUser.setRole("viewer");
        when(securityContext.getAuthentication()).thenReturn(authentication);
        when(authentication.isAuthenticated()).thenReturn(true);
        when(authentication.getName()).thenReturn("test@example.com");
        when(userRepository.findByEmail("test@example.com")).thenReturn(Optional.of(testUser));
        
        // Act & Assert
        assertTrue(securityService.hasPermission(NumberingSecurityService.NumberingPermission.VIEW_SEQUENCES));
        assertFalse(securityService.hasPermission(NumberingSecurityService.NumberingPermission.CREATE_SEQUENCES));
        assertFalse(securityService.hasPermission(NumberingSecurityService.NumberingPermission.UPDATE_SEQUENCES));
        assertFalse(securityService.hasPermission(NumberingSecurityService.NumberingPermission.DELETE_SEQUENCES));
        assertFalse(securityService.hasPermission(NumberingSecurityService.NumberingPermission.GENERATE_NUMBERS));
        assertFalse(securityService.hasPermission(NumberingSecurityService.NumberingPermission.MANAGE_SETTINGS));
    }
    
    @Test
    void testHasPermission_SuperAdminUser() {
        // Arrange
        testUser.setRole("superadmin");
        when(securityContext.getAuthentication()).thenReturn(authentication);
        when(authentication.isAuthenticated()).thenReturn(true);
        when(authentication.getName()).thenReturn("test@example.com");
        when(userRepository.findByEmail("test@example.com")).thenReturn(Optional.of(testUser));
        
        // Act & Assert
        assertTrue(securityService.hasPermission(NumberingSecurityService.NumberingPermission.VIEW_SEQUENCES));
        assertTrue(securityService.hasPermission(NumberingSecurityService.NumberingPermission.CREATE_SEQUENCES));
        assertTrue(securityService.hasPermission(NumberingSecurityService.NumberingPermission.UPDATE_SEQUENCES));
        assertTrue(securityService.hasPermission(NumberingSecurityService.NumberingPermission.DELETE_SEQUENCES));
        assertTrue(securityService.hasPermission(NumberingSecurityService.NumberingPermission.GENERATE_NUMBERS));
        assertTrue(securityService.hasPermission(NumberingSecurityService.NumberingPermission.MANAGE_SETTINGS));
    }
    
    @Test
    void testCanAccessBusiness_SameBusiness() {
        // Arrange
        when(securityContext.getAuthentication()).thenReturn(authentication);
        when(authentication.isAuthenticated()).thenReturn(true);
        when(authentication.getName()).thenReturn("test@example.com");
        when(userRepository.findByEmail("test@example.com")).thenReturn(Optional.of(testUser));
        
        // Act & Assert
        assertTrue(securityService.canAccessBusiness(testBusinessId));
    }
    
    @Test
    void testCanAccessBusiness_DifferentBusiness() {
        // Arrange
        UUID differentBusinessId = UUID.randomUUID();
        when(securityContext.getAuthentication()).thenReturn(authentication);
        when(authentication.isAuthenticated()).thenReturn(true);
        when(authentication.getName()).thenReturn("test@example.com");
        when(userRepository.findByEmail("test@example.com")).thenReturn(Optional.of(testUser));
        
        // Act & Assert
        assertFalse(securityService.canAccessBusiness(differentBusinessId));
    }
    
    @Test
    void testCanAccessBusiness_SuperAdmin() {
        // Arrange
        testUser.setRole("superadmin");
        UUID differentBusinessId = UUID.randomUUID();
        when(securityContext.getAuthentication()).thenReturn(authentication);
        when(authentication.isAuthenticated()).thenReturn(true);
        when(authentication.getName()).thenReturn("test@example.com");
        when(userRepository.findByEmail("test@example.com")).thenReturn(Optional.of(testUser));
        
        // Act & Assert
        assertTrue(securityService.canAccessBusiness(differentBusinessId));
    }
    
    @Test
    void testCanAccessSequence_Authorized() {
        // Arrange
        when(securityContext.getAuthentication()).thenReturn(authentication);
        when(authentication.isAuthenticated()).thenReturn(true);
        when(authentication.getName()).thenReturn("test@example.com");
        when(userRepository.findByEmail("test@example.com")).thenReturn(Optional.of(testUser));
        
        // Act & Assert
        assertTrue(securityService.canAccessSequence(testSequence));
    }
    
    @Test
    void testCanAccessSequence_Unauthorized() {
        // Arrange
        testSequence.setBusinessId(UUID.randomUUID()); // Different business
        when(securityContext.getAuthentication()).thenReturn(authentication);
        when(authentication.isAuthenticated()).thenReturn(true);
        when(authentication.getName()).thenReturn("test@example.com");
        when(userRepository.findByEmail("test@example.com")).thenReturn(Optional.of(testUser));
        
        // Act & Assert
        assertFalse(securityService.canAccessSequence(testSequence));
    }
    
    @Test
    void testGetCurrentUserRole_Admin() {
        // Arrange
        when(securityContext.getAuthentication()).thenReturn(authentication);
        when(authentication.isAuthenticated()).thenReturn(true);
        when(authentication.getName()).thenReturn("test@example.com");
        when(userRepository.findByEmail("test@example.com")).thenReturn(Optional.of(testUser));
        
        // Act
        NumberingSecurityService.NumberingRole role = securityService.getCurrentUserRole();
        
        // Assert
        assertEquals(NumberingSecurityService.NumberingRole.ADMIN, role);
    }
    
    @Test
    void testGetCurrentUserRole_Manager() {
        // Arrange
        testUser.setRole("manager");
        when(securityContext.getAuthentication()).thenReturn(authentication);
        when(authentication.isAuthenticated()).thenReturn(true);
        when(authentication.getName()).thenReturn("test@example.com");
        when(userRepository.findByEmail("test@example.com")).thenReturn(Optional.of(testUser));
        
        // Act
        NumberingSecurityService.NumberingRole role = securityService.getCurrentUserRole();
        
        // Assert
        assertEquals(NumberingSecurityService.NumberingRole.MANAGER, role);
    }
    
    @Test
    void testGetCurrentUserRole_User() {
        // Arrange
        testUser.setRole("user");
        when(securityContext.getAuthentication()).thenReturn(authentication);
        when(authentication.isAuthenticated()).thenReturn(true);
        when(authentication.getName()).thenReturn("test@example.com");
        when(userRepository.findByEmail("test@example.com")).thenReturn(Optional.of(testUser));
        
        // Act
        NumberingSecurityService.NumberingRole role = securityService.getCurrentUserRole();
        
        // Assert
        assertEquals(NumberingSecurityService.NumberingRole.USER, role);
    }
    
    @Test
    void testGetCurrentUserRole_SuperAdmin() {
        // Arrange
        testUser.setRole("superadmin");
        when(securityContext.getAuthentication()).thenReturn(authentication);
        when(authentication.isAuthenticated()).thenReturn(true);
        when(authentication.getName()).thenReturn("test@example.com");
        when(userRepository.findByEmail("test@example.com")).thenReturn(Optional.of(testUser));
        
        // Act
        NumberingSecurityService.NumberingRole role = securityService.getCurrentUserRole();
        
        // Assert
        assertEquals(NumberingSecurityService.NumberingRole.SUPER_ADMIN, role);
    }
    
    @Test
    void testGetCurrentUserRole_UnknownRole() {
        // Arrange
        testUser.setRole("unknown");
        when(securityContext.getAuthentication()).thenReturn(authentication);
        when(authentication.isAuthenticated()).thenReturn(true);
        when(authentication.getName()).thenReturn("test@example.com");
        when(userRepository.findByEmail("test@example.com")).thenReturn(Optional.of(testUser));
        
        // Act
        NumberingSecurityService.NumberingRole role = securityService.getCurrentUserRole();
        
        // Assert
        assertEquals(NumberingSecurityService.NumberingRole.VIEWER, role);
    }
    
    @Test
    void testIsSuperAdmin_True() {
        // Arrange
        testUser.setRole("superadmin");
        
        // Act & Assert
        assertTrue(securityService.isSuperAdmin(testUser));
    }
    
    @Test
    void testIsSuperAdmin_False() {
        // Arrange
        testUser.setRole("admin");
        
        // Act & Assert
        assertFalse(securityService.isSuperAdmin(testUser));
    }
    
    @Test
    void testGetCurrentUserBusinessId_RegularUser() {
        // Arrange
        when(securityContext.getAuthentication()).thenReturn(authentication);
        when(authentication.isAuthenticated()).thenReturn(true);
        when(authentication.getName()).thenReturn("test@example.com");
        when(userRepository.findByEmail("test@example.com")).thenReturn(Optional.of(testUser));
        
        // Act
        UUID businessId = securityService.getCurrentUserBusinessId();
        
        // Assert
        assertEquals(testBusinessId, businessId);
    }
    
    @Test
    void testGetCurrentUserBusinessId_SuperAdmin() {
        // Arrange
        testUser.setRole("superadmin");
        when(securityContext.getAuthentication()).thenReturn(authentication);
        when(authentication.isAuthenticated()).thenReturn(true);
        when(authentication.getName()).thenReturn("test@example.com");
        when(userRepository.findByEmail("test@example.com")).thenReturn(Optional.of(testUser));
        
        // Act
        UUID businessId = securityService.getCurrentUserBusinessId();
        
        // Assert
        assertNull(businessId); // Super admin has no business restriction
    }
    
    @Test
    void testValidatePermission_Success() {
        // Arrange
        when(securityContext.getAuthentication()).thenReturn(authentication);
        when(authentication.isAuthenticated()).thenReturn(true);
        when(authentication.getName()).thenReturn("test@example.com");
        when(userRepository.findByEmail("test@example.com")).thenReturn(Optional.of(testUser));
        
        // Act & Assert - Should not throw exception
        assertDoesNotThrow(() -> securityService.validatePermission(
            NumberingSecurityService.NumberingPermission.VIEW_SEQUENCES));
    }
    
    @Test
    void testValidatePermission_Failure() {
        // Arrange
        testUser.setRole("viewer");
        when(securityContext.getAuthentication()).thenReturn(authentication);
        when(authentication.isAuthenticated()).thenReturn(true);
        when(authentication.getName()).thenReturn("test@example.com");
        when(userRepository.findByEmail("test@example.com")).thenReturn(Optional.of(testUser));
        
        // Act & Assert
        assertThrows(SecurityException.class, () -> securityService.validatePermission(
            NumberingSecurityService.NumberingPermission.CREATE_SEQUENCES));
    }
    
    @Test
    void testValidateBusinessAccess_Success() {
        // Arrange
        when(securityContext.getAuthentication()).thenReturn(authentication);
        when(authentication.isAuthenticated()).thenReturn(true);
        when(authentication.getName()).thenReturn("test@example.com");
        when(userRepository.findByEmail("test@example.com")).thenReturn(Optional.of(testUser));
        
        // Act & Assert - Should not throw exception
        assertDoesNotThrow(() -> securityService.validateBusinessAccess(testBusinessId));
    }
    
    @Test
    void testValidateBusinessAccess_Failure() {
        // Arrange
        UUID differentBusinessId = UUID.randomUUID();
        when(securityContext.getAuthentication()).thenReturn(authentication);
        when(authentication.isAuthenticated()).thenReturn(true);
        when(authentication.getName()).thenReturn("test@example.com");
        when(userRepository.findByEmail("test@example.com")).thenReturn(Optional.of(testUser));
        
        // Act & Assert
        assertThrows(SecurityException.class, () -> securityService.validateBusinessAccess(differentBusinessId));
    }
    
    @Test
    void testValidateSequenceAccess_Success() {
        // Arrange
        when(securityContext.getAuthentication()).thenReturn(authentication);
        when(authentication.isAuthenticated()).thenReturn(true);
        when(authentication.getName()).thenReturn("test@example.com");
        when(userRepository.findByEmail("test@example.com")).thenReturn(Optional.of(testUser));
        
        // Act & Assert - Should not throw exception
        assertDoesNotThrow(() -> securityService.validateSequenceAccess(testSequence));
    }
    
    @Test
    void testValidateSequenceAccess_Failure() {
        // Arrange
        testSequence.setBusinessId(UUID.randomUUID()); // Different business
        when(securityContext.getAuthentication()).thenReturn(authentication);
        when(authentication.isAuthenticated()).thenReturn(true);
        when(authentication.getName()).thenReturn("test@example.com");
        when(userRepository.findByEmail("test@example.com")).thenReturn(Optional.of(testUser));
        
        // Act & Assert
        assertThrows(SecurityException.class, () -> securityService.validateSequenceAccess(testSequence));
    }
    
    @Test
    void testHasPermission_NotAuthenticated() {
        // Arrange
        when(securityContext.getAuthentication()).thenReturn(null);
        
        // Act & Assert
        assertFalse(securityService.hasPermission(NumberingSecurityService.NumberingPermission.VIEW_SEQUENCES));
    }
    
    @Test
    void testHasPermission_UserNotFound() {
        // Arrange
        when(securityContext.getAuthentication()).thenReturn(authentication);
        when(authentication.isAuthenticated()).thenReturn(true);
        when(authentication.getName()).thenReturn("nonexistent@example.com");
        when(userRepository.findByEmail("nonexistent@example.com")).thenReturn(Optional.empty());
        
        // Act & Assert
        assertFalse(securityService.hasPermission(NumberingSecurityService.NumberingPermission.VIEW_SEQUENCES));
    }
}

