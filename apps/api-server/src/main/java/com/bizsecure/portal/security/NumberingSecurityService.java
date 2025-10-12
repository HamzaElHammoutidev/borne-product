package com.bizsecure.portal.security;

import com.bizsecure.portal.entity.NumberingSequence;
import com.bizsecure.portal.module.auth.infrastructure.persistence.entity.UserEntity;
import com.bizsecure.portal.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;

import java.util.UUID;

/**
 * Security service for numbering system operations.
 * Provides role-based access control for numbering management.
 * 
 * @author BizSecure Portal Team
 * @version 1.0
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class NumberingSecurityService {

    private final UserRepository userRepository;
    
    /**
     * Enum defining numbering system permissions
     */
    public enum NumberingPermission {
        VIEW_SEQUENCES("VIEW_SEQUENCES", "View numbering sequences"),
        CREATE_SEQUENCES("CREATE_SEQUENCES", "Create new numbering sequences"),
        UPDATE_SEQUENCES("UPDATE_SEQUENCES", "Update existing numbering sequences"),
        DELETE_SEQUENCES("DELETE_SEQUENCES", "Delete numbering sequences"),
        GENERATE_NUMBERS("GENERATE_NUMBERS", "Generate document numbers"),
        RESERVE_NUMBERS("RESERVE_NUMBERS", "Reserve document numbers"),
        CONFIRM_NUMBERS("CONFIRM_NUMBERS", "Confirm reserved numbers"),
        CANCEL_NUMBERS("CANCEL_NUMBERS", "Cancel reserved numbers"),
        RESET_SEQUENCES("RESET_SEQUENCES", "Reset numbering sequences"),
        VIEW_AUDIT("VIEW_AUDIT", "View numbering audit logs"),
        MANAGE_SETTINGS("MANAGE_SETTINGS", "Manage numbering system settings");
        
        private final String code;
        private final String description;
        
        NumberingPermission(String code, String description) {
            this.code = code;
            this.description = description;
        }
        
        public String getCode() {
            return code;
        }
        
        public String getDescription() {
            return description;
        }
    }
    
    /**
     * Enum defining user roles for numbering system
     */
    public enum NumberingRole {
        SUPER_ADMIN("SUPER_ADMIN", "Full access to all numbering operations"),
        ADMIN("ADMIN", "Full access within business scope"),
        MANAGER("MANAGER", "Manage sequences and generate numbers"),
        USER("USER", "Generate and view numbers only"),
        VIEWER("VIEWER", "View-only access");
        
        private final String code;
        private final String description;
        
        NumberingRole(String code, String description) {
            this.code = code;
            this.description = description;
        }
        
        public String getCode() {
            return code;
        }
        
        public String getDescription() {
            return description;
        }
    }
    
    /**
     * Check if the current user has a specific permission
     */
    public boolean hasPermission(NumberingPermission permission) {
        try {
            Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
            if (authentication == null || !authentication.isAuthenticated()) {
                log.warn("User not authenticated for permission check: {}", permission.getCode());
                return false;
            }
            
            String username = authentication.getName();
            UserEntity user = userRepository.findByEmail(username)
                .orElseThrow(() -> new SecurityException("User not found: " + username));
            
            return hasPermission(user, permission);
            
        } catch (Exception e) {
            log.error("Error checking permission {}: {}", permission.getCode(), e.getMessage());
            return false;
        }
    }
    
    /**
     * Check if a user has a specific permission
     */
    public boolean hasPermission(UserEntity user, NumberingPermission permission) {
        if (user == null) {
            return false;
        }
        
        NumberingRole userRole = getUserNumberingRole(user);
        return hasRolePermission(userRole, permission);
    }
    
    /**
     * Check if the current user can access a specific business
     */
    public boolean canAccessBusiness(UUID businessId) {
        try {
            Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
            if (authentication == null || !authentication.isAuthenticated()) {
                return false;
            }
            
            String username = authentication.getName();
            UserEntity user = userRepository.findByEmail(username)
                .orElseThrow(() -> new SecurityException("User not found: " + username));
            
            return canAccessBusiness(user, businessId);
            
        } catch (Exception e) {
            log.error("Error checking business access for businessId {}: {}", businessId, e.getMessage());
            return false;
        }
    }
    
    /**
     * Check if a user can access a specific business
     */
    public boolean canAccessBusiness(UserEntity user, UUID businessId) {
        if (user == null || businessId == null) {
            return false;
        }
        
        // Super admin can access all businesses
        if (isSuperAdmin(user)) {
            return true;
        }
        
        // Regular users can only access their own business
        return businessId.equals(user.getBusinessId());
    }
    
    /**
     * Check if the current user can perform an operation on a sequence
     */
    public boolean canAccessSequence(NumberingSequence sequence) {
        try {
            Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
            if (authentication == null || !authentication.isAuthenticated()) {
                return false;
            }
            
            String username = authentication.getName();
            UserEntity user = userRepository.findByEmail(username)
                .orElseThrow(() -> new SecurityException("User not found: " + username));
            
            return canAccessSequence(user, sequence);
            
        } catch (Exception e) {
            log.error("Error checking sequence access: {}", e.getMessage());
            return false;
        }
    }
    
    /**
     * Check if a user can access a sequence
     */
    public boolean canAccessSequence(UserEntity user, NumberingSequence sequence) {
        if (user == null || sequence == null) {
            return false;
        }
        
        return canAccessBusiness(user, sequence.getBusinessId());
    }
    
    /**
     * Get the current user's numbering role
     */
    public NumberingRole getCurrentUserRole() {
        try {
            Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
            if (authentication == null || !authentication.isAuthenticated()) {
                return NumberingRole.VIEWER;
            }
            
            String username = authentication.getName();
            UserEntity user = userRepository.findByEmail(username)
                .orElseThrow(() -> new SecurityException("User not found: " + username));
            
            return getUserNumberingRole(user);
            
        } catch (Exception e) {
            log.error("Error getting current user role: {}", e.getMessage());
            return NumberingRole.VIEWER;
        }
    }
    
    /**
     * Get a user's numbering role based on their system role
     */
    public NumberingRole getUserNumberingRole(UserEntity user) {
        if (user == null) {
            return NumberingRole.VIEWER;
        }
        
        String systemRole = user.getRole();
        if (systemRole == null) {
            return NumberingRole.VIEWER;
        }
        
        return switch (systemRole.toLowerCase()) {
            case "superadmin" -> NumberingRole.SUPER_ADMIN;
            case "admin" -> NumberingRole.ADMIN;
            case "manager" -> NumberingRole.MANAGER;
            case "user" -> NumberingRole.USER;
            default -> NumberingRole.VIEWER;
        };
    }
    
    /**
     * Check if a role has a specific permission
     */
    private boolean hasRolePermission(NumberingRole role, NumberingPermission permission) {
        return switch (role) {
            case SUPER_ADMIN -> true; // Super admin has all permissions
            case ADMIN -> hasAdminPermission(permission);
            case MANAGER -> hasManagerPermission(permission);
            case USER -> hasUserPermission(permission);
            case VIEWER -> hasViewerPermission(permission);
        };
    }
    
    /**
     * Check admin permissions
     */
    private boolean hasAdminPermission(NumberingPermission permission) {
        return switch (permission) {
            case VIEW_SEQUENCES, CREATE_SEQUENCES, UPDATE_SEQUENCES, DELETE_SEQUENCES,
                 GENERATE_NUMBERS, RESERVE_NUMBERS, CONFIRM_NUMBERS, CANCEL_NUMBERS,
                 RESET_SEQUENCES, VIEW_AUDIT, MANAGE_SETTINGS -> true;
        };
    }
    
    /**
     * Check manager permissions
     */
    private boolean hasManagerPermission(NumberingPermission permission) {
        return switch (permission) {
            case VIEW_SEQUENCES, CREATE_SEQUENCES, UPDATE_SEQUENCES,
                 GENERATE_NUMBERS, RESERVE_NUMBERS, CONFIRM_NUMBERS, CANCEL_NUMBERS,
                 RESET_SEQUENCES, VIEW_AUDIT -> true;
            case DELETE_SEQUENCES, MANAGE_SETTINGS -> false;
        };
    }
    
    /**
     * Check user permissions
     */
    private boolean hasUserPermission(NumberingPermission permission) {
        return switch (permission) {
            case VIEW_SEQUENCES, GENERATE_NUMBERS, RESERVE_NUMBERS, CONFIRM_NUMBERS, CANCEL_NUMBERS -> true;
            case CREATE_SEQUENCES, UPDATE_SEQUENCES, DELETE_SEQUENCES, RESET_SEQUENCES, VIEW_AUDIT, MANAGE_SETTINGS -> false;
        };
    }
    
    /**
     * Check viewer permissions
     */
    private boolean hasViewerPermission(NumberingPermission permission) {
        return switch (permission) {
            case VIEW_SEQUENCES, VIEW_AUDIT -> true;
            case CREATE_SEQUENCES, UPDATE_SEQUENCES, DELETE_SEQUENCES, GENERATE_NUMBERS,
                 RESERVE_NUMBERS, CONFIRM_NUMBERS, CANCEL_NUMBERS, RESET_SEQUENCES, MANAGE_SETTINGS -> false;
        };
    }
    
    /**
     * Check if user is super admin
     */
    public boolean isSuperAdmin(UserEntity user) {
        return user != null && "superadmin".equalsIgnoreCase(user.getRole());
    }
    
    /**
     * Check if current user is super admin
     */
    public boolean isCurrentUserSuperAdmin() {
        try {
            Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
            if (authentication == null || !authentication.isAuthenticated()) {
                return false;
            }
            
            String username = authentication.getName();
            UserEntity user = userRepository.findByEmail(username)
                .orElseThrow(() -> new SecurityException("User not found: " + username));
            
            return isSuperAdmin(user);
            
        } catch (Exception e) {
            log.error("Error checking super admin status: {}", e.getMessage());
            return false;
        }
    }
    
    /**
     * Get current user's business ID
     */
    public UUID getCurrentUserBusinessId() {
        try {
            Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
            if (authentication == null || !authentication.isAuthenticated()) {
                throw new SecurityException("User not authenticated");
            }
            
            String username = authentication.getName();
            UserEntity user = userRepository.findByEmail(username)
                .orElseThrow(() -> new SecurityException("User not found: " + username));
            
            // Super admin can operate without business context
            if (isSuperAdmin(user)) {
                return null; // Super admin has no business restriction
            }
            
            return user.getBusinessId();
            
        } catch (Exception e) {
            log.error("Error getting current user business ID: {}", e.getMessage());
            throw new SecurityException("Unable to determine user business context");
        }
    }
    
    /**
     * Validate that the current user can perform an operation
     */
    public void validatePermission(NumberingPermission permission) {
        if (!hasPermission(permission)) {
            throw new SecurityException("Insufficient permissions for operation: " + permission.getCode());
        }
    }
    
    /**
     * Validate that the current user can access a business
     */
    public void validateBusinessAccess(UUID businessId) {
        if (!canAccessBusiness(businessId)) {
            throw new SecurityException("Access denied to business: " + businessId);
        }
    }
    
    /**
     * Validate that the current user can access a sequence
     */
    public void validateSequenceAccess(NumberingSequence sequence) {
        if (!canAccessSequence(sequence)) {
            throw new SecurityException("Access denied to sequence: " + sequence.getId());
        }
    }
}

