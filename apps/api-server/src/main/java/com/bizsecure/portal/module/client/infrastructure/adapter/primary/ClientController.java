package com.bizsecure.portal.module.client.infrastructure.adapter.primary;

import com.bizsecure.portal.common.ApiResponse;
import com.bizsecure.portal.common.BaseController;
import com.bizsecure.portal.module.client.application.dto.CreateClientRequest;
import com.bizsecure.portal.module.client.application.dto.UpdateClientRequest;
import com.bizsecure.portal.module.client.application.dto.ClientResponse;
import com.bizsecure.portal.module.client.application.dto.ClientStatsResponse;
import com.bizsecure.portal.module.client.application.port.primary.ClientUseCase;
import com.bizsecure.portal.module.client.domain.exception.ClientNotFoundException;
import com.bizsecure.portal.module.client.domain.exception.ClientValidationException;
import com.bizsecure.portal.security.SecurityUtils;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/clients")
public class ClientController extends BaseController {
    
    private final ClientUseCase clientUseCase;
    private final SecurityUtils securityUtils;
    
    public ClientController(ClientUseCase clientUseCase, SecurityUtils securityUtils) {
        this.clientUseCase = clientUseCase;
        this.securityUtils = securityUtils;
    }
    
    /**
     * Create a new client
     */
    @PostMapping
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<ClientResponse>> createClient(@Valid @RequestBody CreateClientRequest request) {
        try {
            UUID businessId = securityUtils.getCurrentUserBusinessId();
            ClientResponse client = clientUseCase.createClient(businessId, request);
            return createdResponse("Client created successfully", client);
        } catch (ClientValidationException e) {
            return errorResponse(e.getMessage());
        } catch (Exception e) {
            return errorResponse("Failed to create client", org.springframework.http.HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }
    
    /**
     * Get all clients for the current business
     */
    @GetMapping
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<List<ClientResponse>>> getAllClients() {
        try {
            UUID businessId = securityUtils.getCurrentUserBusinessId();
            List<ClientResponse> clients = clientUseCase.getAllClients(businessId);
            return successResponse("Clients retrieved successfully", clients);
        } catch (Exception e) {
            return errorResponse("Failed to retrieve clients", org.springframework.http.HttpStatus.INTERNAL_SERVER_ERROR);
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
     */
    @GetMapping("/{id}")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<ClientResponse>> getClientById(@PathVariable UUID id) {
        try {
            UUID businessId = securityUtils.getCurrentUserBusinessId();
            ClientResponse client = clientUseCase.getClientById(businessId, id);
            return successResponse("Client retrieved successfully", client);
        } catch (ClientNotFoundException e) {
            return errorResponse(e.getMessage(), org.springframework.http.HttpStatus.NOT_FOUND);
        } catch (Exception e) {
            return errorResponse("Failed to retrieve client", org.springframework.http.HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }
    
    /**
     * Update client
     */
    @PutMapping("/{id}")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<ClientResponse>> updateClient(
            @PathVariable UUID id, 
            @Valid @RequestBody UpdateClientRequest request) {
        try {
            UUID businessId = securityUtils.getCurrentUserBusinessId();
            ClientResponse client = clientUseCase.updateClient(businessId, id, request);
            return successResponse("Client updated successfully", client);
        } catch (ClientNotFoundException e) {
            return errorResponse(e.getMessage(), org.springframework.http.HttpStatus.NOT_FOUND);
        } catch (ClientValidationException e) {
            return errorResponse(e.getMessage());
        } catch (Exception e) {
            return errorResponse("Failed to update client", org.springframework.http.HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }
    
    /**
     * Delete client
     */
    @DeleteMapping("/{id}")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<Void>> deleteClient(@PathVariable UUID id) {
        try {
            UUID businessId = securityUtils.getCurrentUserBusinessId();
            clientUseCase.deleteClient(businessId, id);
            return successResponse("Client deleted successfully");
        } catch (ClientNotFoundException e) {
            return errorResponse(e.getMessage(), org.springframework.http.HttpStatus.NOT_FOUND);
        } catch (Exception e) {
            return errorResponse("Failed to delete client", org.springframework.http.HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }
    
    /**
     * Search clients
     */
    @GetMapping("/search")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<List<ClientResponse>>> searchClients(@RequestParam String q) {
        try {
            UUID businessId = securityUtils.getCurrentUserBusinessId();
            List<ClientResponse> clients = clientUseCase.searchClients(businessId, q);
            return successResponse("Search completed successfully", clients);
        } catch (Exception e) {
            return errorResponse("Failed to search clients", org.springframework.http.HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }
    
    /**
     * Get client statistics
     */
    @GetMapping("/stats")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<ClientStatsResponse>> getClientStats() {
        try {
            UUID businessId = securityUtils.getCurrentUserBusinessId();
            ClientStatsResponse stats = clientUseCase.getClientStats(businessId);
            return successResponse("Client statistics retrieved successfully", stats);
        } catch (Exception e) {
            return errorResponse("Failed to retrieve client statistics", org.springframework.http.HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }
}
