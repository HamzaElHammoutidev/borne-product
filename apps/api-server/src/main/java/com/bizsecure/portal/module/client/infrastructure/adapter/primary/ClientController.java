package com.bizsecure.portal.module.client.infrastructure.adapter.primary;

import com.bizsecure.portal.common.ApiResponse;
import com.bizsecure.portal.common.BaseController;
import com.bizsecure.portal.common.idempotency.Idempotent;
import com.bizsecure.portal.module.client.application.dto.CreateClientRequest;
import com.bizsecure.portal.module.client.application.dto.UpdateClientRequest;
import com.bizsecure.portal.module.client.application.dto.ClientResponse;
import com.bizsecure.portal.module.client.application.dto.ClientStatsResponse;
import com.bizsecure.portal.module.client.application.dto.ClientFilterRequest;
import com.bizsecure.portal.module.client.application.dto.PagedClientResponse;
import com.bizsecure.portal.module.client.application.port.primary.ClientUseCase;
import com.bizsecure.portal.module.client.domain.exception.ClientNotFoundException;
import com.bizsecure.portal.module.client.domain.exception.ClientValidationException;
import com.bizsecure.portal.security.SecurityUtils;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

/**
 * Client REST Controller
 * Handles HTTP requests for client management
 * 
 * Enterprise features:
 * - Idempotency support for create/update operations
 * - RFC-7807 error responses (via GlobalExceptionHandler)
 * - Multi-tenant isolation
 * - Comprehensive logging with traceId
 * - Domain event publishing
 * 
 * @author BizSecure Engineering Team
 */
@RestController
@RequestMapping("/v1/clients")
@Slf4j
@Tag(name = "Clients", description = "APIs for managing clients and customer records")
public class ClientController extends BaseController {
    
    private final ClientUseCase clientUseCase;
    private final SecurityUtils securityUtils;
    
    public ClientController(ClientUseCase clientUseCase, SecurityUtils securityUtils) {
        this.clientUseCase = clientUseCase;
        this.securityUtils = securityUtils;
    }
    
    /**
     * Create a new client
     * 
     * Idempotency: Supports Idempotency-Key header for safe retries
     * Duplicate requests with the same key return cached response (24h TTL)
     * 
     * Security: Requires authenticated user with business context
     * Tenant Isolation: Automatically enforced via SecurityUtils
     * 
     * Domain Events: Publishes client.created event for downstream consumers
     */
    @PostMapping
    @Idempotent(required = false, ttlHours = 24)
    @PreAuthorize("isAuthenticated()")
    @Operation(
            summary = "Create client",
            description = "Creates a new client with optional idempotency support. " +
                    "Idempotency-Key header is optional but recommended for safe retries."
    )
    public ResponseEntity<ApiResponse<ClientResponse>> createClient(
            @Parameter(description = "Client creation request", required = true)
            @Valid @RequestBody CreateClientRequest request) {
        try {
            UUID businessId = securityUtils.getCurrentUserBusinessId();
            log.info("Creating client: {} for business: {}", request.getName(), businessId);
            
            ClientResponse client = clientUseCase.createClient(businessId, request);
            
            log.info("Client created successfully: id={}, name={}", client.getId(), client.getName());
            return createdResponse("Client created successfully", client);
            
        } catch (ClientValidationException e) {
            log.warn("Validation error creating client: {}", e.getMessage());
            return errorResponse(e.getMessage());
        } catch (Exception e) {
            log.error("Error creating client", e);
            return errorResponse("Failed to create client", org.springframework.http.HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }
    
    /**
     * Get all clients for the current business
     * 
     * Returns all clients filtered by tenant context
     * Future: Will support pagination, filtering, and sorting
     */
    @GetMapping
    @PreAuthorize("isAuthenticated()")
    @Operation(
            summary = "List clients",
            description = "Returns all clients for the current business tenant"
    )
    public ResponseEntity<ApiResponse<List<ClientResponse>>> getAllClients() {
        try {
            UUID businessId = securityUtils.getCurrentUserBusinessId();
            log.debug("Fetching clients for business: {}", businessId);
            
            List<ClientResponse> clients = clientUseCase.getAllClients(businessId);
            
            log.debug("Retrieved {} clients for business: {}", clients.size(), businessId);
            return successResponse("Clients retrieved successfully", clients);
            
        } catch (Exception e) {
            log.error("Error retrieving clients", e);
            return errorResponse("Failed to retrieve clients", org.springframework.http.HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }
    
    /**
     * Get clients with advanced filtering and pagination
     * 
     * Supports:
     * - Pagination (page, size)
     * - Sorting (sortBy, sortDirection)
     * - Filtering by client type, industry, tags
     * - Balance range filtering
     * - Full-text search
     * 
     * Enterprise Features:
     * - Multi-tenant isolation
     * - Performance optimized with database indexes
     * - Supports large datasets with pagination
     */
    @PostMapping("/filter")
    @PreAuthorize("isAuthenticated()")
    @Operation(
            summary = "Filter and paginate clients",
            description = "Advanced client filtering with pagination and sorting support. " +
                    "Supports filtering by type, industry, tags, balance range, and full-text search."
    )
    public ResponseEntity<ApiResponse<PagedClientResponse>> getClientsWithFilters(
            @Parameter(description = "Filter and pagination parameters")
            @Valid @RequestBody ClientFilterRequest filterRequest) {
        try {
            UUID businessId = securityUtils.getCurrentUserBusinessId();
            log.debug("Filtering clients for business: {} with filters: page={}, size={}, sortBy={}", 
                    businessId, filterRequest.getPage(), filterRequest.getSize(), filterRequest.getSortBy());
            
            PagedClientResponse pagedResponse = clientUseCase.getClientsWithFilters(businessId, filterRequest);
            
            log.debug("Retrieved {} clients (page {} of {}) for business: {}", 
                    pagedResponse.getContent().size(), 
                    pagedResponse.getPageNumber() + 1,
                    pagedResponse.getTotalPages(),
                    businessId);
            
            return successResponse("Clients filtered successfully", pagedResponse);
            
        } catch (Exception e) {
            log.error("Error filtering clients", e);
            return errorResponse("Failed to filter clients", org.springframework.http.HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }
    
    /**
     * Get all clients for a specific enterprise (superadmin only)
     */
    @GetMapping("/enterprise/{enterpriseId}")
    @PreAuthorize("hasRole('SUPERADMIN')")
    public ResponseEntity<ApiResponse<List<ClientResponse>>> getClientsByEnterprise(@PathVariable String enterpriseId) {
        try {
            UUID businessId;
            
            // Handle special case for default-enterprise
            if ("default-enterprise".equals(enterpriseId)) {
                businessId = UUID.fromString("00000000-0000-0000-0000-000000000001");
            } else {
                businessId = UUID.fromString(enterpriseId);
            }
            
            List<ClientResponse> clients = clientUseCase.getAllClients(businessId);
            return successResponse("Clients retrieved successfully for enterprise", clients);
        } catch (IllegalArgumentException e) {
            return errorResponse("Invalid enterprise ID format");
        } catch (Exception e) {
            return errorResponse("Failed to retrieve clients for enterprise", org.springframework.http.HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }
    
    /**
     * Get client by ID
     * 
     * Returns single client by ID with tenant isolation
     * Client must belong to user's business or 404
     */
    @GetMapping("/{id}")
    @PreAuthorize("isAuthenticated()")
    @Operation(
            summary = "Get client by ID",
            description = "Returns a single client by ID. Client must belong to current business."
    )
    public ResponseEntity<ApiResponse<ClientResponse>> getClientById(
            @Parameter(description = "Client ID", required = true)
            @PathVariable UUID id) {
        try {
            UUID businessId = securityUtils.getCurrentUserBusinessId();
            log.debug("Fetching client: id={}, business={}", id, businessId);
            
            ClientResponse client = clientUseCase.getClientById(businessId, id);
            
            return successResponse("Client retrieved successfully", client);
            
        } catch (ClientNotFoundException e) {
            log.warn("Client not found: id={}", id);
            return errorResponse(e.getMessage(), org.springframework.http.HttpStatus.NOT_FOUND);
        } catch (Exception e) {
            log.error("Error retrieving client: id={}", id, e);
            return errorResponse("Failed to retrieve client", org.springframework.http.HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }
    
    /**
     * Update client
     * 
     * Idempotency: Supports Idempotency-Key header for safe retries
     * Multiple updates with same key return cached response
     * 
     * Security: Requires authenticated user with business context
     * Tenant Isolation: Client must belong to user's business
     * 
     * Domain Events: Publishes client.updated event with changed fields
     */
    @PutMapping("/{id}")
    @Idempotent(required = false, ttlHours = 24)
    @PreAuthorize("isAuthenticated()")
    @Operation(
            summary = "Update client",
            description = "Updates an existing client. Supports idempotency via Idempotency-Key header (optional)."
    )
    public ResponseEntity<ApiResponse<ClientResponse>> updateClient(
            @Parameter(description = "Client ID", required = true)
            @PathVariable UUID id,
            @Parameter(description = "Client update request", required = true)
            @Valid @RequestBody UpdateClientRequest request) {
        try {
            UUID businessId = securityUtils.getCurrentUserBusinessId();
            log.info("Updating client: id={}, business={}", id, businessId);
            
            ClientResponse client = clientUseCase.updateClient(businessId, id, request);
            
            log.info("Client updated successfully: id={}", id);
            return successResponse("Client updated successfully", client);
            
        } catch (ClientNotFoundException e) {
            log.warn("Client not found: id={}", id);
            return errorResponse(e.getMessage(), org.springframework.http.HttpStatus.NOT_FOUND);
        } catch (ClientValidationException e) {
            log.warn("Validation error updating client: {}", e.getMessage());
            return errorResponse(e.getMessage());
        } catch (Exception e) {
            log.error("Error updating client: id={}", id, e);
            return errorResponse("Failed to update client", org.springframework.http.HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }
    
    /**
     * Delete client
     * 
     * Soft delete - marks client as inactive
     * Future: Will support hard delete with cascade rules
     * 
     * Domain Events: Publishes client.deleted event
     */
    @DeleteMapping("/{id}")
    @PreAuthorize("isAuthenticated()")
    @Operation(
            summary = "Delete client",
            description = "Deletes a client. Currently performs soft delete."
    )
    public ResponseEntity<ApiResponse<Void>> deleteClient(
            @Parameter(description = "Client ID", required = true)
            @PathVariable UUID id) {
        try {
            UUID businessId = securityUtils.getCurrentUserBusinessId();
            log.info("Deleting client: id={}, business={}", id, businessId);
            
            clientUseCase.deleteClient(businessId, id);
            
            log.info("Client deleted successfully: id={}", id);
            return successResponse("Client deleted successfully");
            
        } catch (ClientNotFoundException e) {
            log.warn("Client not found for deletion: id={}", id);
            return errorResponse(e.getMessage(), org.springframework.http.HttpStatus.NOT_FOUND);
        } catch (Exception e) {
            log.error("Error deleting client: id={}", id, e);
            return errorResponse("Failed to delete client", org.springframework.http.HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }
    
    /**
     * Search clients
     * 
     * Full-text search across name, email, and ICE fields
     * Future: Will support advanced filters (tags, type, industry)
     */
    @GetMapping("/search")
    @PreAuthorize("isAuthenticated()")
    @Operation(
            summary = "Search clients",
            description = "Full-text search across client name, email, and ICE fields"
    )
    public ResponseEntity<ApiResponse<List<ClientResponse>>> searchClients(
            @Parameter(description = "Search query", required = true)
            @RequestParam String q) {
        try {
            UUID businessId = securityUtils.getCurrentUserBusinessId();
            log.debug("Searching clients: query='{}', business={}", q, businessId);
            
            List<ClientResponse> clients = clientUseCase.searchClients(businessId, q);
            
            log.debug("Search returned {} results", clients.size());
            return successResponse("Search completed successfully", clients);
            
        } catch (Exception e) {
            log.error("Error searching clients: query='{}'", q, e);
            return errorResponse("Failed to search clients", org.springframework.http.HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }
    
    /**
     * Get client statistics
     * 
     * Returns aggregate stats: total, active, inactive counts
     * Future: Will include revenue metrics, payment trends
     */
    @GetMapping("/stats")
    @PreAuthorize("isAuthenticated()")
    @Operation(
            summary = "Get client statistics",
            description = "Returns aggregate statistics for clients"
    )
    public ResponseEntity<ApiResponse<ClientStatsResponse>> getClientStats() {
        try {
            UUID businessId = securityUtils.getCurrentUserBusinessId();
            log.debug("Fetching client stats for business: {}", businessId);
            
            ClientStatsResponse stats = clientUseCase.getClientStats(businessId);
            
            return successResponse("Client statistics retrieved successfully", stats);
            
        } catch (Exception e) {
            log.error("Error retrieving client statistics", e);
            return errorResponse("Failed to retrieve client statistics", org.springframework.http.HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }
}
