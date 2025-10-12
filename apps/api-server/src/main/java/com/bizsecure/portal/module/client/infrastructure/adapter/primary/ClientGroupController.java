package com.bizsecure.portal.module.client.infrastructure.adapter.primary;

import com.bizsecure.portal.common.ApiResponse;
import com.bizsecure.portal.common.BaseController;
import com.bizsecure.portal.common.idempotency.Idempotent;
import com.bizsecure.portal.module.client.application.dto.*;
import com.bizsecure.portal.module.client.application.port.primary.ClientGroupUseCase;
import com.bizsecure.portal.module.client.domain.exception.ClientGroupNotFoundException;
import com.bizsecure.portal.module.client.domain.exception.ClientNotFoundException;
import com.bizsecure.portal.module.client.domain.exception.ClientValidationException;
import com.bizsecure.portal.security.SecurityUtils;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

/**
 * ClientGroup REST Controller
 * 
 * Handles HTTP requests for client group and segmentation management.
 * Base path: /clients/groups
 * 
 * Enterprise features:
 * - Idempotency support for create/update operations
 * - RFC-7807 error responses (via GlobalExceptionHandler)
 * - Multi-tenant isolation
 * - Comprehensive logging with traceId
 * - Domain event publishing
 * - Member management (add/remove clients)
 * 
 * @author BizSecure Engineering Team
 */
@RestController
@RequestMapping("/v1/clients/groups")
@RequiredArgsConstructor
@Slf4j
@Tag(name = "Client Groups", description = "APIs for managing client groups and segmentation")
public class ClientGroupController extends BaseController {
    
    private final ClientGroupUseCase groupUseCase;
    private final SecurityUtils securityUtils;
    
    /**
     * Create a new client group
     * 
     * Idempotency: Supports Idempotency-Key header for safe retries
     * Security: Requires authenticated user
     * Domain Events: Publishes clientgroup.created event
     */
    @PostMapping
    @Idempotent(required = true, ttlHours = 24)
    @PreAuthorize("isAuthenticated()")
    @Operation(
            summary = "Create client group",
            description = "Creates a new client group for organizing and segmenting clients. " +
                    "Requires Idempotency-Key header."
    )
    public ResponseEntity<ApiResponse<ClientGroupResponse>> createGroup(
            @Parameter(description = "Group creation request", required = true)
            @Valid @RequestBody CreateClientGroupRequest request) {
        try {
            UUID businessId = securityUtils.getCurrentUserBusinessId();
            log.info("Creating client group: {} for business: {}", request.getName(), businessId);
            
            ClientGroupResponse group = groupUseCase.createGroup(businessId, request);
            
            log.info("Client group created successfully: id={}, name={}", group.getId(), group.getName());
            return createdResponse("Client group created successfully", group);
            
        } catch (ClientValidationException e) {
            log.warn("Validation error creating group: {}", e.getMessage());
            return errorResponse(e.getMessage());
        } catch (Exception e) {
            log.error("Error creating client group", e);
            return errorResponse("Failed to create client group", org.springframework.http.HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }
    
    /**
     * Get all client groups
     * 
     * Returns all groups for the current business tenant
     */
    @GetMapping
    @PreAuthorize("isAuthenticated()")
    @Operation(
            summary = "List client groups",
            description = "Returns all client groups for the current business"
    )
    public ResponseEntity<ApiResponse<List<ClientGroupResponse>>> getAllGroups(
            @Parameter(description = "Include inactive groups", required = false)
            @RequestParam(required = false, defaultValue = "false") boolean includeInactive) {
        try {
            UUID businessId = securityUtils.getCurrentUserBusinessId();
            log.debug("Fetching client groups for business: {}, includeInactive={}", businessId, includeInactive);
            
            List<ClientGroupResponse> groups = includeInactive
                    ? groupUseCase.getAllGroups(businessId)
                    : groupUseCase.getActiveGroups(businessId);
            
            log.debug("Retrieved {} groups for business: {}", groups.size(), businessId);
            return successResponse("Client groups retrieved successfully", groups);
            
        } catch (Exception e) {
            log.error("Error retrieving client groups", e);
            return errorResponse("Failed to retrieve client groups", org.springframework.http.HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }
    
    /**
     * Get client group by ID
     * 
     * Returns single group with full details including member count
     */
    @GetMapping("/{groupId}")
    @PreAuthorize("isAuthenticated()")
    @Operation(
            summary = "Get client group by ID",
            description = "Returns a single client group by ID"
    )
    public ResponseEntity<ApiResponse<ClientGroupResponse>> getGroupById(
            @Parameter(description = "Group ID", required = true)
            @PathVariable UUID groupId) {
        try {
            UUID businessId = securityUtils.getCurrentUserBusinessId();
            log.debug("Fetching client group: id={}, business={}", groupId, businessId);
            
            ClientGroupResponse group = groupUseCase.getGroupById(businessId, groupId);
            
            return successResponse("Client group retrieved successfully", group);
            
        } catch (ClientGroupNotFoundException e) {
            log.warn("Client group not found: id={}", groupId);
            return errorResponse(e.getMessage(), org.springframework.http.HttpStatus.NOT_FOUND);
        } catch (Exception e) {
            log.error("Error retrieving client group: id={}", groupId, e);
            return errorResponse("Failed to retrieve client group", org.springframework.http.HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }
    
    /**
     * Update client group
     * 
     * Idempotency: Supports Idempotency-Key header (optional)
     * Partial update: Only provided fields are updated
     * Domain Events: Publishes clientgroup.updated event
     */
    @PutMapping("/{groupId}")
    @Idempotent(required = false, ttlHours = 24)
    @PreAuthorize("isAuthenticated()")
    @Operation(
            summary = "Update client group",
            description = "Updates a client group. Supports partial updates (PATCH semantics)."
    )
    public ResponseEntity<ApiResponse<ClientGroupResponse>> updateGroup(
            @Parameter(description = "Group ID", required = true)
            @PathVariable UUID groupId,
            @Parameter(description = "Group update request", required = true)
            @Valid @RequestBody UpdateClientGroupRequest request) {
        try {
            UUID businessId = securityUtils.getCurrentUserBusinessId();
            log.info("Updating client group: id={}, business={}", groupId, businessId);
            
            ClientGroupResponse group = groupUseCase.updateGroup(businessId, groupId, request);
            
            log.info("Client group updated successfully: id={}", groupId);
            return successResponse("Client group updated successfully", group);
            
        } catch (ClientGroupNotFoundException e) {
            log.warn("Client group not found: id={}", groupId);
            return errorResponse(e.getMessage(), org.springframework.http.HttpStatus.NOT_FOUND);
        } catch (ClientValidationException e) {
            log.warn("Validation error updating group: {}", e.getMessage());
            return errorResponse(e.getMessage());
        } catch (Exception e) {
            log.error("Error updating client group: id={}", groupId, e);
            return errorResponse("Failed to update client group", org.springframework.http.HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }
    
    /**
     * Delete client group
     * 
     * Soft delete - marks group as inactive
     * Removes all client memberships
     * Domain Events: Publishes clientgroup.deleted event
     */
    @DeleteMapping("/{groupId}")
    @PreAuthorize("isAuthenticated()")
    @Operation(
            summary = "Delete client group",
            description = "Deletes a client group. Removes all client memberships."
    )
    public ResponseEntity<ApiResponse<Void>> deleteGroup(
            @Parameter(description = "Group ID", required = true)
            @PathVariable UUID groupId) {
        try {
            UUID businessId = securityUtils.getCurrentUserBusinessId();
            log.info("Deleting client group: id={}, business={}", groupId, businessId);
            
            groupUseCase.deleteGroup(businessId, groupId);
            
            log.info("Client group deleted successfully: id={}", groupId);
            return successResponse("Client group deleted successfully");
            
        } catch (ClientGroupNotFoundException e) {
            log.warn("Client group not found for deletion: id={}", groupId);
            return errorResponse(e.getMessage(), org.springframework.http.HttpStatus.NOT_FOUND);
        } catch (Exception e) {
            log.error("Error deleting client group: id={}", groupId, e);
            return errorResponse("Failed to delete client group", org.springframework.http.HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }
    
    /**
     * Get all members of a group
     * 
     * Returns list of clients belonging to this group
     */
    @GetMapping("/{groupId}/members")
    @PreAuthorize("isAuthenticated()")
    @Operation(
            summary = "Get group members",
            description = "Returns all clients that are members of this group"
    )
    public ResponseEntity<ApiResponse<List<ClientResponse>>> getGroupMembers(
            @Parameter(description = "Group ID", required = true)
            @PathVariable UUID groupId) {
        try {
            UUID businessId = securityUtils.getCurrentUserBusinessId();
            log.debug("Fetching members for group: id={}, business={}", groupId, businessId);
            
            List<ClientResponse> members = groupUseCase.getGroupMembers(businessId, groupId);
            
            log.debug("Retrieved {} members for group: {}", members.size(), groupId);
            return successResponse("Group members retrieved successfully", members);
            
        } catch (ClientGroupNotFoundException e) {
            log.warn("Client group not found: id={}", groupId);
            return errorResponse(e.getMessage(), org.springframework.http.HttpStatus.NOT_FOUND);
        } catch (Exception e) {
            log.error("Error retrieving group members: groupId={}", groupId, e);
            return errorResponse("Failed to retrieve group members", org.springframework.http.HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }
    
    /**
     * Add clients to a group
     * 
     * Bulk operation to add multiple clients to a group
     * Domain Events: Publishes clientgroup.member.added event
     */
    @PostMapping("/{groupId}/members")
    @PreAuthorize("isAuthenticated()")
    @Operation(
            summary = "Add clients to group",
            description = "Adds one or more clients to a group. Ignores clients that don't exist."
    )
    public ResponseEntity<ApiResponse<ClientGroupResponse>> addClientsToGroup(
            @Parameter(description = "Group ID", required = true)
            @PathVariable UUID groupId,
            @Parameter(description = "Request with client IDs to add", required = true)
            @Valid @RequestBody AddClientsToGroupRequest request) {
        try {
            UUID businessId = securityUtils.getCurrentUserBusinessId();
            log.info("Adding {} clients to group: {}, business: {}", 
                    request.getClientIds().size(), groupId, businessId);
            
            ClientGroupResponse group = groupUseCase.addClientsToGroup(businessId, groupId, request);
            
            log.info("Clients added to group successfully: groupId={}, count={}", 
                    groupId, request.getClientIds().size());
            return successResponse("Clients added to group successfully", group);
            
        } catch (ClientGroupNotFoundException e) {
            log.warn("Client group not found: id={}", groupId);
            return errorResponse(e.getMessage(), org.springframework.http.HttpStatus.NOT_FOUND);
        } catch (ClientNotFoundException e) {
            log.warn("Client validation error: {}", e.getMessage());
            return errorResponse(e.getMessage(), org.springframework.http.HttpStatus.NOT_FOUND);
        } catch (Exception e) {
            log.error("Error adding clients to group: groupId={}", groupId, e);
            return errorResponse("Failed to add clients to group", org.springframework.http.HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }
    
    /**
     * Remove clients from a group
     * 
     * Bulk operation to remove multiple clients from a group
     * Domain Events: Publishes clientgroup.member.removed event
     */
    @DeleteMapping("/{groupId}/members")
    @PreAuthorize("isAuthenticated()")
    @Operation(
            summary = "Remove clients from group",
            description = "Removes one or more clients from a group"
    )
    public ResponseEntity<ApiResponse<ClientGroupResponse>> removeClientsFromGroup(
            @Parameter(description = "Group ID", required = true)
            @PathVariable UUID groupId,
            @Parameter(description = "Request with client IDs to remove", required = true)
            @Valid @RequestBody RemoveClientsFromGroupRequest request) {
        try {
            UUID businessId = securityUtils.getCurrentUserBusinessId();
            log.info("Removing {} clients from group: {}, business: {}", 
                    request.getClientIds().size(), groupId, businessId);
            
            ClientGroupResponse group = groupUseCase.removeClientsFromGroup(businessId, groupId, request);
            
            log.info("Clients removed from group successfully: groupId={}, count={}", 
                    groupId, request.getClientIds().size());
            return successResponse("Clients removed from group successfully", group);
            
        } catch (ClientGroupNotFoundException e) {
            log.warn("Client group not found: id={}", groupId);
            return errorResponse(e.getMessage(), org.springframework.http.HttpStatus.NOT_FOUND);
        } catch (Exception e) {
            log.error("Error removing clients from group: groupId={}", groupId, e);
            return errorResponse("Failed to remove clients from group", org.springframework.http.HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }
}

