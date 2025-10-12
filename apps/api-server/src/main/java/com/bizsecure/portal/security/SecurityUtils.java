package com.bizsecure.portal.security;

import com.bizsecure.portal.module.auth.application.port.secondary.UserRepositoryPort;
import com.bizsecure.portal.module.auth.domain.entity.User;
import com.bizsecure.portal.module.auth.domain.valueobject.Email;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

import java.util.Optional;
import java.util.UUID;

@Component
public class SecurityUtils {

    @Autowired
    private JwtService jwtService;
    
    @Autowired
    private UserRepositoryPort userRepository;

    public UUID getCurrentUserId() {
        try {
            String token = extractTokenFromRequest();
            if (token != null) {
                String userIdString = jwtService.extractUserId(token);
                if (userIdString != null) {
                    return UUID.fromString(userIdString);
                }
            }
        } catch (Exception e) {
            // Log error if needed
        }
        throw new RuntimeException("Unable to extract user ID from authentication context");
    }

    public UUID getCurrentUserBusinessId() {
        try {
            String token = extractTokenFromRequest();
            if (token != null) {
                String businessIdString = jwtService.extractBusinessId(token);
                if (businessIdString != null) {
                    return UUID.fromString(businessIdString);
                }
                
                // Check if user is superadmin - only superadmin can operate without businessId
                String userRole = jwtService.extractUserRole(token);
                if ("superadmin".equals(userRole)) {
                    return UUID.fromString("123e4567-e89b-12d3-a456-426614174000"); // BizSecure Portal business ID
                }
            }
        } catch (Exception e) {
            // Log error if needed
        }
        throw new RuntimeException("Unable to extract business ID from authentication context");
    }
    
    /**
     * Alias for getCurrentUserBusinessId() for consistency with IdempotencyInterceptor
     */
    public UUID getCurrentBusinessId() {
        return getCurrentUserBusinessId();
    }

    private String extractTokenFromRequest() {
        ServletRequestAttributes requestAttributes = (ServletRequestAttributes) RequestContextHolder.getRequestAttributes();
        if (requestAttributes != null) {
            HttpServletRequest request = requestAttributes.getRequest();
            String authHeader = request.getHeader("Authorization");
            if (authHeader != null && authHeader.startsWith("Bearer ")) {
                return authHeader.substring(7);
            }
        }
        return null;
    }
    
    public boolean isBusinessOwner(UUID businessId) {
        try {
            UUID currentUserId = getCurrentUserId();
            Optional<User> userOpt = userRepository.findById(currentUserId);
            
            if (userOpt.isPresent()) {
                User user = userOpt.get();
                // Admin can access any business
                if (user.isAdmin()) {
                    return true;
                }
                // User can access their own business
                return user.hasBusiness() && user.getBusinessId().equals(businessId);
            }
        } catch (Exception e) {
            // Log error if needed
        }
        return false;
    }
    
    public boolean canAccessUser(UUID targetUserId) {
        try {
            UUID currentUserId = getCurrentUserId();
            
            // Users can access their own profile
            if (currentUserId.equals(targetUserId)) {
                return true;
            }
            
            Optional<User> currentUserOpt = userRepository.findById(currentUserId);
            Optional<User> targetUserOpt = userRepository.findById(targetUserId);
            
            if (currentUserOpt.isPresent() && targetUserOpt.isPresent()) {
                User currentUser = currentUserOpt.get();
                User targetUser = targetUserOpt.get();
                
                // SuperAdmin and Admin can access any user
                if (currentUser.isSuperAdmin() || currentUser.isAdmin()) {
                    return true;
                }
                
                // Business owners can access users in their business
                if (currentUser.hasBusiness() && targetUser.hasBusiness()) {
                    return currentUser.getBusinessId().equals(targetUser.getBusinessId());
                }
            }
        } catch (Exception e) {
            // Log error if needed
        }
        return false;
    }
    
    public String getCurrentUserRole() {
        try {
            Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
            if (authentication != null && authentication.getAuthorities() != null) {
                return authentication.getAuthorities().iterator().next().getAuthority();
            }
        } catch (Exception e) {
            // Log error if needed
        }
        return "ROLE_USER";
    }
}



