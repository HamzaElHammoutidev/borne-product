package com.bizsecure.portal.module.client.infrastructure.adapter.primary;

import com.bizsecure.portal.common.ApiResponse;
import com.bizsecure.portal.common.BaseController;
import com.bizsecure.portal.common.idempotency.Idempotent;
import com.bizsecure.portal.module.client.application.dto.ContactResponse;
import com.bizsecure.portal.module.client.application.dto.CreateContactRequest;
import com.bizsecure.portal.module.client.application.dto.UpdateContactRequest;
import com.bizsecure.portal.module.client.application.port.primary.ContactUseCase;
import com.bizsecure.portal.module.client.domain.exception.ClientNotFoundException;
import com.bizsecure.portal.module.client.domain.exception.ClientValidationException;
import com.bizsecure.portal.module.client.domain.exception.ContactNotFoundException;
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
 * Contact REST Controller
 * 
 * Handles HTTP requests for contact management.
 * Nested under clients: /clients/{clientId}/contacts
 * 
 * Enterprise features:
 * - Idempotency support for create/update operations
 * - RFC-7807 error responses (via GlobalExceptionHandler)
 * - Multi-tenant isolation via clientId validation
 * - Comprehensive logging with traceId
 * - Domain event publishing
 * 
 * @author BizSecure Engineering Team
 */
@RestController
@RequestMapping("/v1/clients/{clientId}/contacts")
@RequiredArgsConstructor
@Slf4j
@Tag(name = "Client Contacts", description = "APIs for managing client contact persons")
public class ContactController extends BaseController {
    
    private final ContactUseCase contactUseCase;
    private final SecurityUtils securityUtils;
    
    /**
     * Create a new contact for a client
     * 
     * Idempotency: Disabled for H2 development mode (requires idempotency_keys table in production)
     * Security: Requires authenticated user with business context
     * Domain Events: Publishes contact.created event
     */
    @PostMapping
    // @Idempotent(required = false, ttlHours = 24) // Disabled for H2 dev mode
    @PreAuthorize("isAuthenticated()")
    @Operation(
            summary = "Create contact",
            description = "Creates a new contact for a client. Requires Idempotency-Key header."
    )
    public ResponseEntity<ApiResponse<ContactResponse>> createContact(
            @Parameter(description = "Client ID", required = true)
            @PathVariable UUID clientId,
            @Parameter(description = "Contact creation request", required = true)
            @Valid @RequestBody CreateContactRequest request) {
        try {
            UUID businessId = securityUtils.getCurrentUserBusinessId();
            log.info("Creating contact for client: {}, business: {}", clientId, businessId);
            
            // Set clientId from path parameter
            request.setClientId(clientId);
            
            ContactResponse contact = contactUseCase.createContact(businessId, request);
            
            log.info("Contact created successfully: id={}, clientId={}", contact.getId(), clientId);
            return createdResponse("Contact created successfully", contact);
            
        } catch (ClientNotFoundException e) {
            log.warn("Client not found: {}", clientId);
            return errorResponse(e.getMessage(), org.springframework.http.HttpStatus.NOT_FOUND);
        } catch (ClientValidationException e) {
            log.warn("Validation error creating contact: {}", e.getMessage());
            return errorResponse(e.getMessage());
        } catch (Exception e) {
            log.error("Error creating contact for client: {}", clientId, e);
            return errorResponse("Failed to create contact", org.springframework.http.HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }
    
    /**
     * Get all contacts for a client
     * 
     * Returns list of active contacts ordered by creation date
     */
    @GetMapping
    @PreAuthorize("isAuthenticated()")
    @Operation(
            summary = "List client contacts",
            description = "Returns all contacts for a specific client"
    )
    public ResponseEntity<ApiResponse<List<ContactResponse>>> getClientContacts(
            @Parameter(description = "Client ID", required = true)
            @PathVariable UUID clientId) {
        try {
            UUID businessId = securityUtils.getCurrentUserBusinessId();
            log.debug("Fetching contacts for client: {}, business: {}", clientId, businessId);
            
            List<ContactResponse> contacts = contactUseCase.getContactsByClient(businessId, clientId);
            
            log.debug("Retrieved {} contacts for client: {}", contacts.size(), clientId);
            return successResponse("Contacts retrieved successfully", contacts);
            
        } catch (ClientNotFoundException e) {
            log.warn("Client not found: {}", clientId);
            return errorResponse(e.getMessage(), org.springframework.http.HttpStatus.NOT_FOUND);
        } catch (Exception e) {
            log.error("Error retrieving contacts for client: {}", clientId, e);
            return errorResponse("Failed to retrieve contacts", org.springframework.http.HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }
    
    /**
     * Get primary contact for a client
     * 
     * Returns the contact marked as primary, or null if none
     */
    @GetMapping("/primary")
    @PreAuthorize("isAuthenticated()")
    @Operation(
            summary = "Get primary contact",
            description = "Returns the primary contact for a client"
    )
    public ResponseEntity<ApiResponse<ContactResponse>> getPrimaryContact(
            @Parameter(description = "Client ID", required = true)
            @PathVariable UUID clientId) {
        try {
            UUID businessId = securityUtils.getCurrentUserBusinessId();
            log.debug("Fetching primary contact for client: {}, business: {}", clientId, businessId);
            
            ContactResponse contact = contactUseCase.getPrimaryContact(businessId, clientId);
            
            if (contact != null) {
                return successResponse("Primary contact retrieved successfully", contact);
            } else {
                return successResponse("No primary contact found for this client", null);
            }
            
        } catch (ClientNotFoundException e) {
            log.warn("Client not found: {}", clientId);
            return errorResponse(e.getMessage(), org.springframework.http.HttpStatus.NOT_FOUND);
        } catch (Exception e) {
            log.error("Error retrieving primary contact for client: {}", clientId, e);
            return errorResponse("Failed to retrieve primary contact", org.springframework.http.HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }
    
    /**
     * Get contact by ID
     * 
     * Returns single contact with full details
     */
    @GetMapping("/{contactId}")
    @PreAuthorize("isAuthenticated()")
    @Operation(
            summary = "Get contact by ID",
            description = "Returns a single contact by ID. Contact must belong to specified client."
    )
    public ResponseEntity<ApiResponse<ContactResponse>> getContactById(
            @Parameter(description = "Client ID", required = true)
            @PathVariable UUID clientId,
            @Parameter(description = "Contact ID", required = true)
            @PathVariable UUID contactId) {
        try {
            UUID businessId = securityUtils.getCurrentUserBusinessId();
            log.debug("Fetching contact: id={}, clientId={}, business={}", contactId, clientId, businessId);
            
            ContactResponse contact = contactUseCase.getContactById(businessId, clientId, contactId);
            
            return successResponse("Contact retrieved successfully", contact);
            
        } catch (ContactNotFoundException e) {
            log.warn("Contact not found: id={}, clientId={}", contactId, clientId);
            return errorResponse(e.getMessage(), org.springframework.http.HttpStatus.NOT_FOUND);
        } catch (ClientNotFoundException e) {
            log.warn("Client not found: {}", clientId);
            return errorResponse(e.getMessage(), org.springframework.http.HttpStatus.NOT_FOUND);
        } catch (Exception e) {
            log.error("Error retrieving contact: id={}, clientId={}", contactId, clientId, e);
            return errorResponse("Failed to retrieve contact", org.springframework.http.HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }
    
    /**
     * Update contact
     * 
     * Idempotency: Supports Idempotency-Key header (optional)
     * Partial update: Only provided fields are updated
     * Domain Events: Publishes contact.updated event
     */
    @PutMapping("/{contactId}")
    @Idempotent(required = false, ttlHours = 24)
    @PreAuthorize("isAuthenticated()")
    @Operation(
            summary = "Update contact",
            description = "Updates contact information. Supports partial updates (PATCH semantics)."
    )
    public ResponseEntity<ApiResponse<ContactResponse>> updateContact(
            @Parameter(description = "Client ID", required = true)
            @PathVariable UUID clientId,
            @Parameter(description = "Contact ID", required = true)
            @PathVariable UUID contactId,
            @Parameter(description = "Contact update request", required = true)
            @Valid @RequestBody UpdateContactRequest request) {
        try {
            UUID businessId = securityUtils.getCurrentUserBusinessId();
            log.info("Updating contact: id={}, clientId={}, business={}", contactId, clientId, businessId);
            
            ContactResponse contact = contactUseCase.updateContact(businessId, clientId, contactId, request);
            
            log.info("Contact updated successfully: id={}", contactId);
            return successResponse("Contact updated successfully", contact);
            
        } catch (ContactNotFoundException e) {
            log.warn("Contact not found: id={}, clientId={}", contactId, clientId);
            return errorResponse(e.getMessage(), org.springframework.http.HttpStatus.NOT_FOUND);
        } catch (ClientNotFoundException e) {
            log.warn("Client not found: {}", clientId);
            return errorResponse(e.getMessage(), org.springframework.http.HttpStatus.NOT_FOUND);
        } catch (ClientValidationException e) {
            log.warn("Validation error updating contact: {}", e.getMessage());
            return errorResponse(e.getMessage());
        } catch (Exception e) {
            log.error("Error updating contact: id={}, clientId={}", contactId, clientId, e);
            return errorResponse("Failed to update contact", org.springframework.http.HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }
    
    /**
     * Set contact as primary
     * 
     * Marks this contact as primary and unsets other primary contacts
     * Domain Events: Publishes contact.updated events
     */
    @PutMapping("/{contactId}/primary")
    @PreAuthorize("isAuthenticated()")
    @Operation(
            summary = "Set as primary contact",
            description = "Marks this contact as primary. Automatically unsets other primary contacts."
    )
    public ResponseEntity<ApiResponse<ContactResponse>> setPrimaryContact(
            @Parameter(description = "Client ID", required = true)
            @PathVariable UUID clientId,
            @Parameter(description = "Contact ID", required = true)
            @PathVariable UUID contactId) {
        try {
            UUID businessId = securityUtils.getCurrentUserBusinessId();
            log.info("Setting primary contact: id={}, clientId={}, business={}", contactId, clientId, businessId);
            
            ContactResponse contact = contactUseCase.setPrimaryContact(businessId, clientId, contactId);
            
            log.info("Contact set as primary successfully: id={}", contactId);
            return successResponse("Contact set as primary successfully", contact);
            
        } catch (ContactNotFoundException e) {
            log.warn("Contact not found: id={}, clientId={}", contactId, clientId);
            return errorResponse(e.getMessage(), org.springframework.http.HttpStatus.NOT_FOUND);
        } catch (ClientNotFoundException e) {
            log.warn("Client not found: {}", clientId);
            return errorResponse(e.getMessage(), org.springframework.http.HttpStatus.NOT_FOUND);
        } catch (Exception e) {
            log.error("Error setting primary contact: id={}, clientId={}", contactId, clientId, e);
            return errorResponse("Failed to set primary contact", org.springframework.http.HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }
    
    /**
     * Delete contact
     * 
     * Soft delete - marks contact as inactive
     * Domain Events: Publishes contact.deleted event
     */
    @DeleteMapping("/{contactId}")
    @PreAuthorize("isAuthenticated()")
    @Operation(
            summary = "Delete contact",
            description = "Deletes a contact (soft delete)."
    )
    public ResponseEntity<ApiResponse<Void>> deleteContact(
            @Parameter(description = "Client ID", required = true)
            @PathVariable UUID clientId,
            @Parameter(description = "Contact ID", required = true)
            @PathVariable UUID contactId) {
        try {
            UUID businessId = securityUtils.getCurrentUserBusinessId();
            log.info("Deleting contact: id={}, clientId={}, business={}", contactId, clientId, businessId);
            
            contactUseCase.deleteContact(businessId, clientId, contactId);
            
            log.info("Contact deleted successfully: id={}", contactId);
            return successResponse("Contact deleted successfully");
            
        } catch (ContactNotFoundException e) {
            log.warn("Contact not found for deletion: id={}, clientId={}", contactId, clientId);
            return errorResponse(e.getMessage(), org.springframework.http.HttpStatus.NOT_FOUND);
        } catch (ClientNotFoundException e) {
            log.warn("Client not found: {}", clientId);
            return errorResponse(e.getMessage(), org.springframework.http.HttpStatus.NOT_FOUND);
        } catch (Exception e) {
            log.error("Error deleting contact: id={}, clientId={}", contactId, clientId, e);
            return errorResponse("Failed to delete contact", org.springframework.http.HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }
}

