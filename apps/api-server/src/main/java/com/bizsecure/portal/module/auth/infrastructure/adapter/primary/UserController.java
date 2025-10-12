package com.bizsecure.portal.module.auth.infrastructure.adapter.primary;

import com.bizsecure.portal.common.ApiResponse;
import com.bizsecure.portal.common.BaseController;
import com.bizsecure.portal.module.auth.application.dto.ChangePasswordRequest;
import com.bizsecure.portal.module.auth.application.dto.UpdateProfileRequest;
import com.bizsecure.portal.module.auth.application.dto.UserResponseDto;
import com.bizsecure.portal.module.auth.application.dto.AdminPasswordResetRequest;
import com.bizsecure.portal.module.auth.application.port.primary.ProfileUseCase;
import com.bizsecure.portal.module.auth.domain.entity.User;
import com.bizsecure.portal.security.SecurityUtils;
import jakarta.validation.Valid;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/users")
@Tag(name = "User Management", description = "User profile and management operations")
@SecurityRequirement(name = "bearerAuth")
public class UserController extends BaseController {
    
    private static final Logger logger = LoggerFactory.getLogger(UserController.class);
    
    private final ProfileUseCase profileUseCase;
    private final SecurityUtils securityUtils;
    
    @Autowired
    public UserController(ProfileUseCase profileUseCase, SecurityUtils securityUtils) {
        this.profileUseCase = profileUseCase;
        this.securityUtils = securityUtils;
    }
    
    @GetMapping("/profile")
    @Operation(
        summary = "Get User Profile",
        description = "Retrieve the current user's profile information"
    )
    @ApiResponses(value = {
        @io.swagger.v3.oas.annotations.responses.ApiResponse(
            responseCode = "200", 
            description = "Profile retrieved successfully",
            content = @Content(
                mediaType = "application/json",
                schema = @Schema(implementation = com.bizsecure.portal.common.ApiResponse.class)
            )
        ),
        @io.swagger.v3.oas.annotations.responses.ApiResponse(
            responseCode = "401", 
            description = "Unauthorized - Invalid or missing token",
            content = @Content(
                mediaType = "application/json",
                schema = @Schema(implementation = com.bizsecure.portal.common.ApiResponse.class)
            )
        )
    })
    public ResponseEntity<ApiResponse<UserResponseDto>> getProfile() {
        try {
            UUID userId = securityUtils.getCurrentUserId();
            logger.info("Getting profile for user: {}", userId);
            
            User user = profileUseCase.getProfile(userId);
            UserResponseDto userDto = UserResponseDto.from(user);
            return successResponse("Profile retrieved successfully", userDto);
        } catch (Exception e) {
            logger.error("Failed to get profile", e);
            return errorResponse("Failed to retrieve profile: " + e.getMessage());
        }
    }
    
    @PatchMapping("/profile")
    @Operation(
        summary = "Update User Profile",
        description = "Update the current user's profile information"
    )
    @ApiResponses(value = {
        @io.swagger.v3.oas.annotations.responses.ApiResponse(
            responseCode = "200", 
            description = "Profile updated successfully",
            content = @Content(
                mediaType = "application/json",
                schema = @Schema(implementation = com.bizsecure.portal.common.ApiResponse.class)
            )
        ),
        @io.swagger.v3.oas.annotations.responses.ApiResponse(
            responseCode = "400", 
            description = "Invalid input data or validation error",
            content = @Content(
                mediaType = "application/json",
                schema = @Schema(implementation = com.bizsecure.portal.common.ApiResponse.class)
            )
        ),
        @io.swagger.v3.oas.annotations.responses.ApiResponse(
            responseCode = "401", 
            description = "Unauthorized - Invalid or missing token",
            content = @Content(
                mediaType = "application/json",
                schema = @Schema(implementation = com.bizsecure.portal.common.ApiResponse.class)
            )
        )
    })
    public ResponseEntity<ApiResponse<UserResponseDto>> updateProfile(
            @Valid @RequestBody UpdateProfileRequest request) {
        try {
            UUID userId = securityUtils.getCurrentUserId();
            logger.info("Updating profile for user: {}", userId);
            
            User updatedUser = profileUseCase.updateProfile(userId, request);
            UserResponseDto userDto = UserResponseDto.from(updatedUser);
            return successResponse("Profile updated successfully", userDto);
        } catch (IllegalArgumentException e) {
            logger.warn("Profile update validation failed", e);
            return errorResponse(e.getMessage());
        } catch (Exception e) {
            logger.error("Failed to update profile", e);
            return errorResponse("Failed to update profile: " + e.getMessage());
        }
    }
    
    @PatchMapping("/change-password")
    @Operation(
        summary = "Change Password",
        description = "Change the current user's password"
    )
    @ApiResponses(value = {
        @io.swagger.v3.oas.annotations.responses.ApiResponse(
            responseCode = "200", 
            description = "Password changed successfully",
            content = @Content(
                mediaType = "application/json",
                schema = @Schema(implementation = com.bizsecure.portal.common.ApiResponse.class)
            )
        ),
        @io.swagger.v3.oas.annotations.responses.ApiResponse(
            responseCode = "400", 
            description = "Invalid current password or validation error",
            content = @Content(
                mediaType = "application/json",
                schema = @Schema(implementation = com.bizsecure.portal.common.ApiResponse.class)
            )
        ),
        @io.swagger.v3.oas.annotations.responses.ApiResponse(
            responseCode = "401", 
            description = "Unauthorized - Invalid or missing token",
            content = @Content(
                mediaType = "application/json",
                schema = @Schema(implementation = com.bizsecure.portal.common.ApiResponse.class)
            )
        )
    })
    public ResponseEntity<ApiResponse<String>> changePassword(
            @Valid @RequestBody ChangePasswordRequest request) {
        try {
            UUID userId = securityUtils.getCurrentUserId();
            logger.info("Changing password for user: {}", userId);
            
            profileUseCase.changePassword(userId, request);
            return successResponse("Password changed successfully");
        } catch (IllegalArgumentException e) {
            logger.warn("Password change validation failed", e);
            return errorResponse(e.getMessage());
        } catch (Exception e) {
            logger.error("Failed to change password", e);
            return errorResponse("Failed to change password: " + e.getMessage());
        }
    }
    
    @DeleteMapping("/profile")
    @Operation(
        summary = "Delete User Profile",
        description = "Delete the current user's profile and account"
    )
    @ApiResponses(value = {
        @io.swagger.v3.oas.annotations.responses.ApiResponse(
            responseCode = "200", 
            description = "Profile deleted successfully",
            content = @Content(
                mediaType = "application/json",
                schema = @Schema(implementation = com.bizsecure.portal.common.ApiResponse.class)
            )
        ),
        @io.swagger.v3.oas.annotations.responses.ApiResponse(
            responseCode = "401", 
            description = "Unauthorized - Invalid or missing token",
            content = @Content(
                mediaType = "application/json",
                schema = @Schema(implementation = com.bizsecure.portal.common.ApiResponse.class)
            )
        )
    })
    public ResponseEntity<ApiResponse<String>> deleteProfile() {
        try {
            UUID userId = securityUtils.getCurrentUserId();
            logger.info("Deleting profile for user: {}", userId);
            
            profileUseCase.deleteProfile(userId);
            return successResponse("Profile deleted successfully");
        } catch (IllegalArgumentException e) {
            logger.warn("Profile deletion validation failed", e);
            return errorResponse(e.getMessage());
        } catch (Exception e) {
            logger.error("Failed to delete profile", e);
            return errorResponse("Failed to delete profile: " + e.getMessage());
        }
    }
    
    @GetMapping
    @Operation(
        summary = "Get All Users",
        description = "Get all users in the system (Admin/SuperAdmin only)"
    )
    @PreAuthorize("hasRole('SUPERADMIN') or hasRole('ADMIN')")
    @ApiResponses(value = {
        @io.swagger.v3.oas.annotations.responses.ApiResponse(
            responseCode = "200", 
            description = "Users retrieved successfully",
            content = @Content(
                mediaType = "application/json",
                schema = @Schema(implementation = com.bizsecure.portal.common.ApiResponse.class)
            )
        ),
        @io.swagger.v3.oas.annotations.responses.ApiResponse(
            responseCode = "403", 
            description = "Forbidden - Insufficient permissions",
            content = @Content(
                mediaType = "application/json",
                schema = @Schema(implementation = com.bizsecure.portal.common.ApiResponse.class)
            )
        )
    })
    public ResponseEntity<ApiResponse<List<UserResponseDto>>> getAllUsers() {
        try {
            logger.info("Getting all users (admin request)");
            
            List<User> users = profileUseCase.getAllUsers();
            List<UserResponseDto> userDtos = users.stream()
                    .map(UserResponseDto::from)
                    .toList();
            return successResponse("Users retrieved successfully", userDtos);
        } catch (Exception e) {
            logger.error("Failed to get all users", e);
            return errorResponse("Failed to retrieve users: " + e.getMessage());
        }
    }
    
    @GetMapping("/business/{businessId}")
    @Operation(
        summary = "Get Users by Business ID",
        description = "Get all users for a specific business (Admin/SuperAdmin/Business Owner only)"
    )
    @PreAuthorize("hasRole('SUPERADMIN') or hasRole('ADMIN') or @securityUtils.isBusinessOwner(#businessId)")
    @ApiResponses(value = {
        @io.swagger.v3.oas.annotations.responses.ApiResponse(
            responseCode = "200", 
            description = "Business users retrieved successfully",
            content = @Content(
                mediaType = "application/json",
                schema = @Schema(implementation = com.bizsecure.portal.common.ApiResponse.class)
            )
        ),
        @io.swagger.v3.oas.annotations.responses.ApiResponse(
            responseCode = "403", 
            description = "Forbidden - Insufficient permissions",
            content = @Content(
                mediaType = "application/json",
                schema = @Schema(implementation = com.bizsecure.portal.common.ApiResponse.class)
            )
        )
    })
    public ResponseEntity<ApiResponse<List<UserResponseDto>>> getUsersByBusinessId(@PathVariable UUID businessId) {
        try {
            logger.info("Getting users for business: {}", businessId);
            
            List<User> users = profileUseCase.getUsersByBusinessId(businessId);
            List<UserResponseDto> userDtos = users.stream()
                    .map(UserResponseDto::from)
                    .toList();
            return successResponse("Business users retrieved successfully", userDtos);
        } catch (IllegalArgumentException e) {
            logger.warn("Business users retrieval validation failed", e);
            return errorResponse(e.getMessage());
        } catch (Exception e) {
            logger.error("Failed to get business users", e);
            return errorResponse("Failed to retrieve business users: " + e.getMessage());
        }
    }
    
    @GetMapping("/{userId}")
    @Operation(
        summary = "Get User by ID",
        description = "Get user details by user ID (Admin/SuperAdmin or own profile only)"
    )
    @PreAuthorize("hasRole('SUPERADMIN') or hasRole('ADMIN') or @securityUtils.canAccessUser(#userId)")
    @ApiResponses(value = {
        @io.swagger.v3.oas.annotations.responses.ApiResponse(
            responseCode = "200", 
            description = "User retrieved successfully",
            content = @Content(
                mediaType = "application/json",
                schema = @Schema(implementation = com.bizsecure.portal.common.ApiResponse.class)
            )
        ),
        @io.swagger.v3.oas.annotations.responses.ApiResponse(
            responseCode = "403", 
            description = "Forbidden - Insufficient permissions",
            content = @Content(
                mediaType = "application/json",
                schema = @Schema(implementation = com.bizsecure.portal.common.ApiResponse.class)
            )
        )
    })
    public ResponseEntity<ApiResponse<UserResponseDto>> getUserById(@PathVariable UUID userId) {
        try {
            logger.info("Getting user by ID: {}", userId);
            
            User user = profileUseCase.getUserById(userId);
            UserResponseDto userDto = UserResponseDto.from(user);
            return successResponse("User retrieved successfully", userDto);
        } catch (IllegalArgumentException e) {
            logger.warn("User retrieval validation failed", e);
            return errorResponse(e.getMessage());
        } catch (Exception e) {
            logger.error("Failed to get user by ID", e);
            return errorResponse("Failed to retrieve user: " + e.getMessage());
        }
    }
    
    @DeleteMapping("/{userId}")
    @Operation(
        summary = "Delete User by ID",
        description = "Delete a user by user ID (Admin/SuperAdmin only)"
    )
    @PreAuthorize("hasRole('SUPERADMIN') or hasRole('ADMIN')")
    @ApiResponses(value = {
        @io.swagger.v3.oas.annotations.responses.ApiResponse(
            responseCode = "200", 
            description = "User deleted successfully",
            content = @Content(
                mediaType = "application/json",
                schema = @Schema(implementation = com.bizsecure.portal.common.ApiResponse.class)
            )
        ),
        @io.swagger.v3.oas.annotations.responses.ApiResponse(
            responseCode = "403", 
            description = "Forbidden - Insufficient permissions",
            content = @Content(
                mediaType = "application/json",
                schema = @Schema(implementation = com.bizsecure.portal.common.ApiResponse.class)
            )
        )
    })
    public ResponseEntity<ApiResponse<String>> deleteUserById(@PathVariable UUID userId) {
        try {
            logger.info("Deleting user by ID: {} (admin request)", userId);
            
            profileUseCase.deleteUserById(userId);
            return successResponse("User deleted successfully");
        } catch (IllegalArgumentException e) {
            logger.warn("User deletion validation failed", e);
            return errorResponse(e.getMessage());
        } catch (Exception e) {
            logger.error("Failed to delete user by ID", e);
            return errorResponse("Failed to delete user: " + e.getMessage());
        }
    }
    
    @PatchMapping("/{userId}/activate")
    @Operation(
        summary = "Activate User",
        description = "Activate a user account (Admin/SuperAdmin only)"
    )
    @PreAuthorize("hasRole('SUPERADMIN') or hasRole('ADMIN')")
    @ApiResponses(value = {
        @io.swagger.v3.oas.annotations.responses.ApiResponse(
            responseCode = "200", 
            description = "User activated successfully",
            content = @Content(
                mediaType = "application/json",
                schema = @Schema(implementation = com.bizsecure.portal.common.ApiResponse.class)
            )
        ),
        @io.swagger.v3.oas.annotations.responses.ApiResponse(
            responseCode = "403", 
            description = "Forbidden - Insufficient permissions",
            content = @Content(
                mediaType = "application/json",
                schema = @Schema(implementation = com.bizsecure.portal.common.ApiResponse.class)
            )
        )
    })
    public ResponseEntity<ApiResponse<String>> activateUser(@PathVariable UUID userId) {
        try {
            logger.info("Activating user: {} (admin request)", userId);
            
            profileUseCase.activateUser(userId);
            return successResponse("User activated successfully");
        } catch (IllegalArgumentException e) {
            logger.warn("User activation validation failed", e);
            return errorResponse(e.getMessage());
        } catch (Exception e) {
            logger.error("Failed to activate user", e);
            return errorResponse("Failed to activate user: " + e.getMessage());
        }
    }
    
    @PatchMapping("/{userId}/deactivate")
    @Operation(
        summary = "Deactivate User",
        description = "Deactivate a user account (Admin/SuperAdmin only)"
    )
    @PreAuthorize("hasRole('SUPERADMIN') or hasRole('ADMIN')")
    @ApiResponses(value = {
        @io.swagger.v3.oas.annotations.responses.ApiResponse(
            responseCode = "200", 
            description = "User deactivated successfully",
            content = @Content(
                mediaType = "application/json",
                schema = @Schema(implementation = com.bizsecure.portal.common.ApiResponse.class)
            )
        ),
        @io.swagger.v3.oas.annotations.responses.ApiResponse(
            responseCode = "403", 
            description = "Forbidden - Insufficient permissions",
            content = @Content(
                mediaType = "application/json",
                schema = @Schema(implementation = com.bizsecure.portal.common.ApiResponse.class)
            )
        )
    })
    public ResponseEntity<ApiResponse<String>> deactivateUser(@PathVariable UUID userId) {
        try {
            logger.info("Deactivating user: {} (admin request)", userId);
            
            profileUseCase.deactivateUser(userId);
            return successResponse("User deactivated successfully");
        } catch (IllegalArgumentException e) {
            logger.warn("User deactivation validation failed", e);
            return errorResponse(e.getMessage());
        } catch (Exception e) {
            logger.error("Failed to deactivate user", e);
            return errorResponse("Failed to deactivate user: " + e.getMessage());
        }
    }
    
    @PatchMapping("/{userId}/lock")
    @Operation(
        summary = "Lock User",
        description = "Lock a user account (Admin/SuperAdmin only)"
    )
    @PreAuthorize("hasRole('SUPERADMIN') or hasRole('ADMIN')")
    @ApiResponses(value = {
        @io.swagger.v3.oas.annotations.responses.ApiResponse(
            responseCode = "200", 
            description = "User locked successfully",
            content = @Content(
                mediaType = "application/json",
                schema = @Schema(implementation = com.bizsecure.portal.common.ApiResponse.class)
            )
        ),
        @io.swagger.v3.oas.annotations.responses.ApiResponse(
            responseCode = "403", 
            description = "Forbidden - Insufficient permissions",
            content = @Content(
                mediaType = "application/json",
                schema = @Schema(implementation = com.bizsecure.portal.common.ApiResponse.class)
            )
        )
    })
    public ResponseEntity<ApiResponse<String>> lockUser(@PathVariable UUID userId) {
        try {
            logger.info("Locking user: {} (admin request)", userId);
            
            profileUseCase.lockUser(userId);
            return successResponse("User locked successfully");
        } catch (IllegalArgumentException e) {
            logger.warn("User lock validation failed", e);
            return errorResponse(e.getMessage());
        } catch (Exception e) {
            logger.error("Failed to lock user", e);
            return errorResponse("Failed to lock user: " + e.getMessage());
        }
    }
    
    @PatchMapping("/{userId}/unlock")
    @Operation(
        summary = "Unlock User",
        description = "Unlock a user account (Admin/SuperAdmin only)"
    )
    @PreAuthorize("hasRole('SUPERADMIN') or hasRole('ADMIN')")
    @ApiResponses(value = {
        @io.swagger.v3.oas.annotations.responses.ApiResponse(
            responseCode = "200", 
            description = "User unlocked successfully",
            content = @Content(
                mediaType = "application/json",
                schema = @Schema(implementation = com.bizsecure.portal.common.ApiResponse.class)
            )
        ),
        @io.swagger.v3.oas.annotations.responses.ApiResponse(
            responseCode = "403", 
            description = "Forbidden - Insufficient permissions",
            content = @Content(
                mediaType = "application/json",
                schema = @Schema(implementation = com.bizsecure.portal.common.ApiResponse.class)
            )
        )
    })
    public ResponseEntity<ApiResponse<String>> unlockUser(@PathVariable UUID userId) {
        try {
            logger.info("Unlocking user: {} (admin request)", userId);
            
            profileUseCase.unlockUser(userId);
            return successResponse("User unlocked successfully");
        } catch (IllegalArgumentException e) {
            logger.warn("User unlock validation failed", e);
            return errorResponse(e.getMessage());
        } catch (Exception e) {
            logger.error("Failed to unlock user", e);
            return errorResponse("Failed to unlock user: " + e.getMessage());
        }
    }

    @PatchMapping("/{userId}/reset-password")
    @Operation(
        summary = "Admin Password Reset",
        description = "Reset a user's password (Admin/SuperAdmin only) - V1 implementation without email"
    )
    @PreAuthorize("hasRole('SUPERADMIN') or hasRole('ADMIN')")
    @ApiResponses(value = {
        @io.swagger.v3.oas.annotations.responses.ApiResponse(
            responseCode = "200", 
            description = "Password reset successfully",
            content = @Content(
                mediaType = "application/json",
                schema = @Schema(implementation = com.bizsecure.portal.common.ApiResponse.class)
            )
        ),
        @io.swagger.v3.oas.annotations.responses.ApiResponse(
            responseCode = "403", 
            description = "Forbidden - Insufficient permissions",
            content = @Content(
                mediaType = "application/json",
                schema = @Schema(implementation = com.bizsecure.portal.common.ApiResponse.class)
            )
        )
    })
    public ResponseEntity<ApiResponse<String>> adminResetPassword(
            @PathVariable UUID userId,
            @Valid @RequestBody AdminPasswordResetRequest request) {
        try {
            logger.info("Admin password reset for user: {} (admin request)", userId);
            
            profileUseCase.adminResetPassword(userId, request);
            return successResponse("Password reset successfully");
        } catch (IllegalArgumentException e) {
            logger.warn("Admin password reset validation failed", e);
            return errorResponse(e.getMessage());
        } catch (Exception e) {
            logger.error("Failed to reset password", e);
            return errorResponse("Failed to reset password: " + e.getMessage());
        }
    }

    @GetMapping("/health")
    @Operation(
        summary = "User Service Health Check",
        description = "Check if the user service is running and healthy"
    )
    @ApiResponses(value = {
        @io.swagger.v3.oas.annotations.responses.ApiResponse(
            responseCode = "200", 
            description = "Service is healthy",
            content = @Content(
                mediaType = "application/json",
                schema = @Schema(implementation = com.bizsecure.portal.common.ApiResponse.class)
            )
        )
    })
    public ResponseEntity<ApiResponse<String>> health() {
        return successResponse("User service is healthy");
    }
}
