package com.bizsecure.portal.module.invoice.infrastructure.web.controller;

import com.bizsecure.portal.module.invoice.application.dto.*;
import com.bizsecure.portal.module.invoice.application.port.primary.CreditNoteUseCase;
import com.bizsecure.portal.module.invoice.domain.entity.CreditNote;
import com.bizsecure.portal.module.invoice.domain.valueobject.CreditNoteStatus;
import com.bizsecure.portal.module.invoice.domain.valueobject.CreditNoteType;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

/**
 * REST Controller for Credit Note operations.
 * Provides endpoints for managing credit notes (avoirs) in the invoice system.
 */
@RestController
@RequestMapping("credit-notes")
@Tag(name = "Credit Notes", description = "API for managing credit notes (avoirs)")
@CrossOrigin(origins = "*", maxAge = 3600)
public class CreditNoteController {

    private static final Logger logger = LoggerFactory.getLogger(CreditNoteController.class);

    @Autowired
    private CreditNoteUseCase creditNoteUseCase;

    // ===== CRUD Operations =====

    @PostMapping
    @Operation(summary = "Create a new credit note", description = "Creates a new credit note from an invoice")
    @ApiResponses(value = {
        @ApiResponse(responseCode = "201", description = "Credit note created successfully"),
        @ApiResponse(responseCode = "400", description = "Invalid request data"),
        @ApiResponse(responseCode = "401", description = "Unauthorized"),
        @ApiResponse(responseCode = "403", description = "Forbidden"),
        @ApiResponse(responseCode = "500", description = "Internal server error")
    })
    @PreAuthorize("hasRole('ADMIN') or hasRole('SUPERADMIN')")
    public ResponseEntity<CreditNoteResponse> createCreditNote(
            @Valid @RequestBody CreateCreditNoteRequest request) {
        logger.info("Creating credit note for business: {} and invoice: {}", 
                   request.getBusinessId(), request.getOriginalInvoiceId());
        
        try {
            CreditNote creditNote = creditNoteUseCase.createCreditNote(request);
            CreditNoteResponse response = mapToResponse(creditNote);
            return ResponseEntity.status(HttpStatus.CREATED).body(response);
        } catch (Exception e) {
            logger.error("Error creating credit note", e);
            throw e;
        }
    }

    @PutMapping("/{creditNoteId}")
    @Operation(summary = "Update a credit note", description = "Updates an existing credit note")
    @ApiResponses(value = {
        @ApiResponse(responseCode = "200", description = "Credit note updated successfully"),
        @ApiResponse(responseCode = "400", description = "Invalid request data"),
        @ApiResponse(responseCode = "401", description = "Unauthorized"),
        @ApiResponse(responseCode = "403", description = "Forbidden"),
        @ApiResponse(responseCode = "404", description = "Credit note not found"),
        @ApiResponse(responseCode = "500", description = "Internal server error")
    })
    @PreAuthorize("hasRole('ADMIN') or hasRole('SUPERADMIN')")
    public ResponseEntity<CreditNoteResponse> updateCreditNote(
            @Parameter(description = "Credit note ID") @PathVariable UUID creditNoteId,
            @Valid @RequestBody UpdateCreditNoteRequest request) {
        logger.info("Updating credit note: {} for business: {}", creditNoteId, request.getBusinessId());
        
        try {
            CreditNote creditNote = creditNoteUseCase.updateCreditNote(creditNoteId, request);
            CreditNoteResponse response = mapToResponse(creditNote);
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            logger.error("Error updating credit note: {}", creditNoteId, e);
            throw e;
        }
    }

    @GetMapping("/{creditNoteId}")
    @Operation(summary = "Get credit note by ID", description = "Retrieves a credit note by its ID")
    @ApiResponses(value = {
        @ApiResponse(responseCode = "200", description = "Credit note found"),
        @ApiResponse(responseCode = "401", description = "Unauthorized"),
        @ApiResponse(responseCode = "403", description = "Forbidden"),
        @ApiResponse(responseCode = "404", description = "Credit note not found"),
        @ApiResponse(responseCode = "500", description = "Internal server error")
    })
    @PreAuthorize("hasRole('USER') or hasRole('ADMIN') or hasRole('SUPERADMIN')")
    public ResponseEntity<CreditNoteResponse> getCreditNoteById(
            @Parameter(description = "Credit note ID") @PathVariable UUID creditNoteId,
            @Parameter(description = "Business ID") @RequestParam UUID businessId) {
        logger.debug("Getting credit note: {} for business: {}", creditNoteId, businessId);
        
        try {
            CreditNote creditNote = creditNoteUseCase.getCreditNoteById(creditNoteId, businessId);
            CreditNoteResponse response = mapToResponse(creditNote);
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            logger.error("Error getting credit note: {}", creditNoteId, e);
            throw e;
        }
    }

    @DeleteMapping("/{creditNoteId}")
    @Operation(summary = "Delete a credit note", description = "Deletes a credit note")
    @ApiResponses(value = {
        @ApiResponse(responseCode = "204", description = "Credit note deleted successfully"),
        @ApiResponse(responseCode = "401", description = "Unauthorized"),
        @ApiResponse(responseCode = "403", description = "Forbidden"),
        @ApiResponse(responseCode = "404", description = "Credit note not found"),
        @ApiResponse(responseCode = "500", description = "Internal server error")
    })
    @PreAuthorize("hasRole('ADMIN') or hasRole('SUPERADMIN')")
    public ResponseEntity<Void> deleteCreditNote(
            @Parameter(description = "Credit note ID") @PathVariable UUID creditNoteId,
            @Parameter(description = "Business ID") @RequestParam UUID businessId) {
        logger.info("Deleting credit note: {} for business: {}", creditNoteId, businessId);
        
        try {
            creditNoteUseCase.deleteCreditNote(creditNoteId, businessId);
            return ResponseEntity.noContent().build();
        } catch (Exception e) {
            logger.error("Error deleting credit note: {}", creditNoteId, e);
            throw e;
        }
    }

    // ===== Status Management =====

    @PutMapping("/{creditNoteId}/status")
    @Operation(summary = "Update credit note status", description = "Updates the status of a credit note")
    @ApiResponses(value = {
        @ApiResponse(responseCode = "200", description = "Status updated successfully"),
        @ApiResponse(responseCode = "400", description = "Invalid status transition"),
        @ApiResponse(responseCode = "401", description = "Unauthorized"),
        @ApiResponse(responseCode = "403", description = "Forbidden"),
        @ApiResponse(responseCode = "404", description = "Credit note not found"),
        @ApiResponse(responseCode = "500", description = "Internal server error")
    })
    @PreAuthorize("hasRole('ADMIN') or hasRole('SUPERADMIN')")
    public ResponseEntity<CreditNoteResponse> updateCreditNoteStatus(
            @Parameter(description = "Credit note ID") @PathVariable UUID creditNoteId,
            @Parameter(description = "Business ID") @RequestParam UUID businessId,
            @Parameter(description = "New status") @RequestParam CreditNoteStatus newStatus,
            @Parameter(description = "User ID") @RequestParam UUID userId) {
        logger.info("Updating credit note status: {} to {} for business: {}", creditNoteId, newStatus, businessId);
        
        try {
            CreditNote creditNote = creditNoteUseCase.updateCreditNoteStatus(creditNoteId, businessId, newStatus, userId);
            CreditNoteResponse response = mapToResponse(creditNote);
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            logger.error("Error updating credit note status: {}", creditNoteId, e);
            throw e;
        }
    }

    @PutMapping("/{creditNoteId}/validate")
    @Operation(summary = "Validate a credit note", description = "Validates a credit note (moves from DRAFT to VALIDATED)")
    @ApiResponses(value = {
        @ApiResponse(responseCode = "200", description = "Credit note validated successfully"),
        @ApiResponse(responseCode = "400", description = "Invalid validation request"),
        @ApiResponse(responseCode = "401", description = "Unauthorized"),
        @ApiResponse(responseCode = "403", description = "Forbidden"),
        @ApiResponse(responseCode = "404", description = "Credit note not found"),
        @ApiResponse(responseCode = "500", description = "Internal server error")
    })
    @PreAuthorize("hasRole('ADMIN') or hasRole('SUPERADMIN')")
    public ResponseEntity<CreditNoteResponse> validateCreditNote(
            @Parameter(description = "Credit note ID") @PathVariable UUID creditNoteId,
            @Parameter(description = "Business ID") @RequestParam UUID businessId,
            @Parameter(description = "User ID") @RequestParam UUID userId) {
        logger.info("Validating credit note: {} for business: {}", creditNoteId, businessId);
        
        try {
            CreditNote creditNote = creditNoteUseCase.validateCreditNote(creditNoteId, businessId, userId);
            CreditNoteResponse response = mapToResponse(creditNote);
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            logger.error("Error validating credit note: {}", creditNoteId, e);
            throw e;
        }
    }

    @PutMapping("/{creditNoteId}/cancel")
    @Operation(summary = "Cancel a credit note", description = "Cancels a credit note")
    @ApiResponses(value = {
        @ApiResponse(responseCode = "200", description = "Credit note cancelled successfully"),
        @ApiResponse(responseCode = "400", description = "Invalid cancellation request"),
        @ApiResponse(responseCode = "401", description = "Unauthorized"),
        @ApiResponse(responseCode = "403", description = "Forbidden"),
        @ApiResponse(responseCode = "404", description = "Credit note not found"),
        @ApiResponse(responseCode = "500", description = "Internal server error")
    })
    @PreAuthorize("hasRole('ADMIN') or hasRole('SUPERADMIN')")
    public ResponseEntity<CreditNoteResponse> cancelCreditNote(
            @Parameter(description = "Credit note ID") @PathVariable UUID creditNoteId,
            @Parameter(description = "Business ID") @RequestParam UUID businessId,
            @Parameter(description = "User ID") @RequestParam UUID userId) {
        logger.info("Cancelling credit note: {} for business: {}", creditNoteId, businessId);
        
        try {
            CreditNote creditNote = creditNoteUseCase.cancelCreditNote(creditNoteId, businessId, userId);
            CreditNoteResponse response = mapToResponse(creditNote);
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            logger.error("Error cancelling credit note: {}", creditNoteId, e);
            throw e;
        }
    }

    // ===== Line Item Management =====

    @PostMapping("/{creditNoteId}/lines")
    @Operation(summary = "Add line to credit note", description = "Adds a line item to a credit note")
    @ApiResponses(value = {
        @ApiResponse(responseCode = "200", description = "Line added successfully"),
        @ApiResponse(responseCode = "400", description = "Invalid line data"),
        @ApiResponse(responseCode = "401", description = "Unauthorized"),
        @ApiResponse(responseCode = "403", description = "Forbidden"),
        @ApiResponse(responseCode = "404", description = "Credit note not found"),
        @ApiResponse(responseCode = "500", description = "Internal server error")
    })
    @PreAuthorize("hasRole('ADMIN') or hasRole('SUPERADMIN')")
    public ResponseEntity<CreditNoteResponse> addCreditNoteLine(
            @Parameter(description = "Credit note ID") @PathVariable UUID creditNoteId,
            @Parameter(description = "Business ID") @RequestParam UUID businessId,
            @Valid @RequestBody CreateCreditNoteLineRequest request) {
        logger.info("Adding line to credit note: {} for business: {}", creditNoteId, businessId);
        
        try {
            CreditNote creditNote = creditNoteUseCase.addCreditNoteLine(creditNoteId, businessId, request);
            CreditNoteResponse response = mapToResponse(creditNote);
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            logger.error("Error adding line to credit note: {}", creditNoteId, e);
            throw e;
        }
    }

    @PutMapping("/{creditNoteId}/lines/{lineId}")
    @Operation(summary = "Update credit note line", description = "Updates a line item in a credit note")
    @ApiResponses(value = {
        @ApiResponse(responseCode = "200", description = "Line updated successfully"),
        @ApiResponse(responseCode = "400", description = "Invalid line data"),
        @ApiResponse(responseCode = "401", description = "Unauthorized"),
        @ApiResponse(responseCode = "403", description = "Forbidden"),
        @ApiResponse(responseCode = "404", description = "Credit note or line not found"),
        @ApiResponse(responseCode = "500", description = "Internal server error")
    })
    @PreAuthorize("hasRole('ADMIN') or hasRole('SUPERADMIN')")
    public ResponseEntity<CreditNoteResponse> updateCreditNoteLine(
            @Parameter(description = "Credit note ID") @PathVariable UUID creditNoteId,
            @Parameter(description = "Line ID") @PathVariable UUID lineId,
            @Parameter(description = "Business ID") @RequestParam UUID businessId,
            @Valid @RequestBody UpdateCreditNoteLineRequest request) {
        logger.info("Updating line: {} in credit note: {} for business: {}", lineId, creditNoteId, businessId);
        
        try {
            CreditNote creditNote = creditNoteUseCase.updateCreditNoteLine(creditNoteId, lineId, businessId, request);
            CreditNoteResponse response = mapToResponse(creditNote);
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            logger.error("Error updating line: {} in credit note: {}", lineId, creditNoteId, e);
            throw e;
        }
    }

    @DeleteMapping("/{creditNoteId}/lines/{lineId}")
    @Operation(summary = "Remove credit note line", description = "Removes a line item from a credit note")
    @ApiResponses(value = {
        @ApiResponse(responseCode = "200", description = "Line removed successfully"),
        @ApiResponse(responseCode = "401", description = "Unauthorized"),
        @ApiResponse(responseCode = "403", description = "Forbidden"),
        @ApiResponse(responseCode = "404", description = "Credit note or line not found"),
        @ApiResponse(responseCode = "500", description = "Internal server error")
    })
    @PreAuthorize("hasRole('ADMIN') or hasRole('SUPERADMIN')")
    public ResponseEntity<CreditNoteResponse> removeCreditNoteLine(
            @Parameter(description = "Credit note ID") @PathVariable UUID creditNoteId,
            @Parameter(description = "Line ID") @PathVariable UUID lineId,
            @Parameter(description = "Business ID") @RequestParam UUID businessId) {
        logger.info("Removing line: {} from credit note: {} for business: {}", lineId, creditNoteId, businessId);
        
        try {
            CreditNote creditNote = creditNoteUseCase.removeCreditNoteLine(creditNoteId, lineId, businessId);
            CreditNoteResponse response = mapToResponse(creditNote);
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            logger.error("Error removing line: {} from credit note: {}", lineId, creditNoteId, e);
            throw e;
        }
    }

    // ===== Query Operations =====

    @GetMapping
    @Operation(summary = "Get all credit notes", description = "Retrieves all credit notes for a business with optional pagination")
    @ApiResponses(value = {
        @ApiResponse(responseCode = "200", description = "Credit notes retrieved successfully"),
        @ApiResponse(responseCode = "401", description = "Unauthorized"),
        @ApiResponse(responseCode = "403", description = "Forbidden"),
        @ApiResponse(responseCode = "500", description = "Internal server error")
    })
    @PreAuthorize("hasRole('USER') or hasRole('ADMIN') or hasRole('SUPERADMIN')")
    public ResponseEntity<Page<CreditNoteResponse>> getAllCreditNotes(
            @Parameter(description = "Business ID") @RequestParam UUID businessId,
            Pageable pageable) {
        logger.debug("Getting all credit notes for business: {} with pagination", businessId);
        
        try {
            Page<CreditNote> creditNotes = creditNoteUseCase.getAllCreditNotes(businessId, pageable);
            Page<CreditNoteResponse> response = creditNotes.map(this::mapToResponse);
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            logger.error("Error getting credit notes for business: {}", businessId, e);
            throw e;
        }
    }

    @GetMapping("/by-status")
    @Operation(summary = "Get credit notes by status", description = "Retrieves credit notes filtered by status")
    @ApiResponses(value = {
        @ApiResponse(responseCode = "200", description = "Credit notes retrieved successfully"),
        @ApiResponse(responseCode = "401", description = "Unauthorized"),
        @ApiResponse(responseCode = "403", description = "Forbidden"),
        @ApiResponse(responseCode = "500", description = "Internal server error")
    })
    @PreAuthorize("hasRole('USER') or hasRole('ADMIN') or hasRole('SUPERADMIN')")
    public ResponseEntity<Page<CreditNoteResponse>> getCreditNotesByStatus(
            @Parameter(description = "Business ID") @RequestParam UUID businessId,
            @Parameter(description = "Credit note status") @RequestParam CreditNoteStatus status,
            Pageable pageable) {
        logger.debug("Getting credit notes by status: {} for business: {}", status, businessId);
        
        try {
            Page<CreditNote> creditNotes = creditNoteUseCase.getCreditNotesByStatus(businessId, status, pageable);
            Page<CreditNoteResponse> response = creditNotes.map(this::mapToResponse);
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            logger.error("Error getting credit notes by status: {} for business: {}", status, businessId, e);
            throw e;
        }
    }

    @GetMapping("/by-type")
    @Operation(summary = "Get credit notes by type", description = "Retrieves credit notes filtered by type")
    @ApiResponses(value = {
        @ApiResponse(responseCode = "200", description = "Credit notes retrieved successfully"),
        @ApiResponse(responseCode = "401", description = "Unauthorized"),
        @ApiResponse(responseCode = "403", description = "Forbidden"),
        @ApiResponse(responseCode = "500", description = "Internal server error")
    })
    @PreAuthorize("hasRole('USER') or hasRole('ADMIN') or hasRole('SUPERADMIN')")
    public ResponseEntity<List<CreditNoteResponse>> getCreditNotesByType(
            @Parameter(description = "Business ID") @RequestParam UUID businessId,
            @Parameter(description = "Credit note type") @RequestParam CreditNoteType creditType) {
        logger.debug("Getting credit notes by type: {} for business: {}", creditType, businessId);
        
        try {
            List<CreditNote> creditNotes = creditNoteUseCase.getCreditNotesByType(businessId, creditType);
            List<CreditNoteResponse> response = creditNotes.stream()
                    .map(this::mapToResponse)
                    .toList();
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            logger.error("Error getting credit notes by type: {} for business: {}", creditType, businessId, e);
            throw e;
        }
    }

    @GetMapping("/by-invoice/{invoiceId}")
    @Operation(summary = "Get credit notes by invoice", description = "Retrieves all credit notes for a specific invoice")
    @ApiResponses(value = {
        @ApiResponse(responseCode = "200", description = "Credit notes retrieved successfully"),
        @ApiResponse(responseCode = "401", description = "Unauthorized"),
        @ApiResponse(responseCode = "403", description = "Forbidden"),
        @ApiResponse(responseCode = "500", description = "Internal server error")
    })
    @PreAuthorize("hasRole('USER') or hasRole('ADMIN') or hasRole('SUPERADMIN')")
    public ResponseEntity<List<CreditNoteResponse>> getCreditNotesByInvoice(
            @Parameter(description = "Business ID") @RequestParam UUID businessId,
            @Parameter(description = "Invoice ID") @PathVariable UUID invoiceId) {
        logger.debug("Getting credit notes for invoice: {} and business: {}", invoiceId, businessId);
        
        try {
            List<CreditNote> creditNotes = creditNoteUseCase.getCreditNotesByInvoice(businessId, invoiceId);
            List<CreditNoteResponse> response = creditNotes.stream()
                    .map(this::mapToResponse)
                    .toList();
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            logger.error("Error getting credit notes for invoice: {} and business: {}", invoiceId, businessId, e);
            throw e;
        }
    }

    @GetMapping("/by-date-range")
    @Operation(summary = "Get credit notes by date range", description = "Retrieves credit notes within a date range")
    @ApiResponses(value = {
        @ApiResponse(responseCode = "200", description = "Credit notes retrieved successfully"),
        @ApiResponse(responseCode = "401", description = "Unauthorized"),
        @ApiResponse(responseCode = "403", description = "Forbidden"),
        @ApiResponse(responseCode = "500", description = "Internal server error")
    })
    @PreAuthorize("hasRole('USER') or hasRole('ADMIN') or hasRole('SUPERADMIN')")
    public ResponseEntity<Page<CreditNoteResponse>> getCreditNotesByDateRange(
            @Parameter(description = "Business ID") @RequestParam UUID businessId,
            @Parameter(description = "Start date") @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @Parameter(description = "End date") @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate,
            Pageable pageable) {
        logger.debug("Getting credit notes by date range: {} to {} for business: {}", startDate, endDate, businessId);
        
        try {
            Page<CreditNote> creditNotes = creditNoteUseCase.getCreditNotesByDateRange(businessId, startDate, endDate, pageable);
            Page<CreditNoteResponse> response = creditNotes.map(this::mapToResponse);
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            logger.error("Error getting credit notes by date range for business: {}", businessId, e);
            throw e;
        }
    }

    @GetMapping("/search")
    @Operation(summary = "Search credit notes", description = "Searches credit notes with various criteria")
    @ApiResponses(value = {
        @ApiResponse(responseCode = "200", description = "Search completed successfully"),
        @ApiResponse(responseCode = "401", description = "Unauthorized"),
        @ApiResponse(responseCode = "403", description = "Forbidden"),
        @ApiResponse(responseCode = "500", description = "Internal server error")
    })
    @PreAuthorize("hasRole('USER') or hasRole('ADMIN') or hasRole('SUPERADMIN')")
    public ResponseEntity<Page<CreditNoteResponse>> searchCreditNotes(
            @Parameter(description = "Business ID") @RequestParam UUID businessId,
            @Parameter(description = "Search term") @RequestParam(required = false) String searchTerm,
            @Parameter(description = "Status filter") @RequestParam(required = false) CreditNoteStatus status,
            @Parameter(description = "Type filter") @RequestParam(required = false) CreditNoteType creditType,
            @Parameter(description = "Start date") @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @Parameter(description = "End date") @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate,
            Pageable pageable) {
        logger.debug("Searching credit notes for business: {} with term: {}", businessId, searchTerm);
        
        try {
            Page<CreditNote> creditNotes = creditNoteUseCase.searchCreditNotes(
                    businessId, searchTerm, status, creditType, startDate, endDate, pageable);
            Page<CreditNoteResponse> response = creditNotes.map(this::mapToResponse);
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            logger.error("Error searching credit notes for business: {}", businessId, e);
            throw e;
        }
    }

    // ===== Statistics and Analytics =====

    @GetMapping("/statistics")
    @Operation(summary = "Get credit note statistics", description = "Retrieves statistics for credit notes")
    @ApiResponses(value = {
        @ApiResponse(responseCode = "200", description = "Statistics retrieved successfully"),
        @ApiResponse(responseCode = "401", description = "Unauthorized"),
        @ApiResponse(responseCode = "403", description = "Forbidden"),
        @ApiResponse(responseCode = "500", description = "Internal server error")
    })
    @PreAuthorize("hasRole('USER') or hasRole('ADMIN') or hasRole('SUPERADMIN')")
    public ResponseEntity<CreditNoteStatistics> getCreditNoteStatistics(
            @Parameter(description = "Business ID") @RequestParam UUID businessId) {
        logger.debug("Getting credit note statistics for business: {}", businessId);
        
        try {
            CreditNoteStatistics statistics = creditNoteUseCase.getCreditNoteStatistics(businessId);
            return ResponseEntity.ok(statistics);
        } catch (Exception e) {
            logger.error("Error getting credit note statistics for business: {}", businessId, e);
            throw e;
        }
    }

    @GetMapping("/statistics/date-range")
    @Operation(summary = "Get credit note statistics by date range", description = "Retrieves statistics for credit notes within a date range")
    @ApiResponses(value = {
        @ApiResponse(responseCode = "200", description = "Statistics retrieved successfully"),
        @ApiResponse(responseCode = "401", description = "Unauthorized"),
        @ApiResponse(responseCode = "403", description = "Forbidden"),
        @ApiResponse(responseCode = "500", description = "Internal server error")
    })
    @PreAuthorize("hasRole('USER') or hasRole('ADMIN') or hasRole('SUPERADMIN')")
    public ResponseEntity<CreditNoteStatistics> getCreditNoteStatisticsByDateRange(
            @Parameter(description = "Business ID") @RequestParam UUID businessId,
            @Parameter(description = "Start date") @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @Parameter(description = "End date") @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate) {
        logger.debug("Getting credit note statistics by date range: {} to {} for business: {}", startDate, endDate, businessId);
        
        try {
            CreditNoteStatistics statistics = creditNoteUseCase.getCreditNoteStatisticsByDateRange(businessId, startDate, endDate);
            return ResponseEntity.ok(statistics);
        } catch (Exception e) {
            logger.error("Error getting credit note statistics by date range for business: {}", businessId, e);
            throw e;
        }
    }

    // ===== Business Logic Operations =====

    @PostMapping("/full")
    @Operation(summary = "Create full credit note", description = "Creates a full credit note for an entire invoice")
    @ApiResponses(value = {
        @ApiResponse(responseCode = "201", description = "Full credit note created successfully"),
        @ApiResponse(responseCode = "400", description = "Invalid request data"),
        @ApiResponse(responseCode = "401", description = "Unauthorized"),
        @ApiResponse(responseCode = "403", description = "Forbidden"),
        @ApiResponse(responseCode = "500", description = "Internal server error")
    })
    @PreAuthorize("hasRole('ADMIN') or hasRole('SUPERADMIN')")
    public ResponseEntity<CreditNoteResponse> createFullCreditNote(
            @Valid @RequestBody CreateFullCreditNoteRequest request) {
        logger.info("Creating full credit note for business: {} and invoice: {}", 
                   request.getBusinessId(), request.getOriginalInvoiceId());
        
        try {
            CreditNote creditNote = creditNoteUseCase.createFullCreditNote(request);
            CreditNoteResponse response = mapToResponse(creditNote);
            return ResponseEntity.status(HttpStatus.CREATED).body(response);
        } catch (Exception e) {
            logger.error("Error creating full credit note", e);
            throw e;
        }
    }

    @PostMapping("/partial")
    @Operation(summary = "Create partial credit note", description = "Creates a partial credit note for specific invoice items")
    @ApiResponses(value = {
        @ApiResponse(responseCode = "201", description = "Partial credit note created successfully"),
        @ApiResponse(responseCode = "400", description = "Invalid request data"),
        @ApiResponse(responseCode = "401", description = "Unauthorized"),
        @ApiResponse(responseCode = "403", description = "Forbidden"),
        @ApiResponse(responseCode = "500", description = "Internal server error")
    })
    @PreAuthorize("hasRole('ADMIN') or hasRole('SUPERADMIN')")
    public ResponseEntity<CreditNoteResponse> createPartialCreditNote(
            @Valid @RequestBody CreatePartialCreditNoteRequest request) {
        logger.info("Creating partial credit note for business: {} and invoice: {}", 
                   request.getBusinessId(), request.getOriginalInvoiceId());
        
        try {
            CreditNote creditNote = creditNoteUseCase.createPartialCreditNote(request);
            CreditNoteResponse response = mapToResponse(creditNote);
            return ResponseEntity.status(HttpStatus.CREATED).body(response);
        } catch (Exception e) {
            logger.error("Error creating partial credit note", e);
            throw e;
        }
    }

    @PutMapping("/{creditNoteId}/process-stock")
    @Operation(summary = "Process stock restoration", description = "Processes stock restoration for product return credit notes")
    @ApiResponses(value = {
        @ApiResponse(responseCode = "200", description = "Stock restoration processed successfully"),
        @ApiResponse(responseCode = "400", description = "Invalid stock restoration request"),
        @ApiResponse(responseCode = "401", description = "Unauthorized"),
        @ApiResponse(responseCode = "403", description = "Forbidden"),
        @ApiResponse(responseCode = "404", description = "Credit note not found"),
        @ApiResponse(responseCode = "500", description = "Internal server error")
    })
    @PreAuthorize("hasRole('ADMIN') or hasRole('SUPERADMIN')")
    public ResponseEntity<CreditNoteResponse> processStockRestoration(
            @Parameter(description = "Credit note ID") @PathVariable UUID creditNoteId,
            @Parameter(description = "Business ID") @RequestParam UUID businessId,
            @Parameter(description = "User ID") @RequestParam UUID userId) {
        logger.info("Processing stock restoration for credit note: {} and business: {}", creditNoteId, businessId);
        
        try {
            CreditNote creditNote = creditNoteUseCase.processStockRestoration(creditNoteId, businessId, userId);
            CreditNoteResponse response = mapToResponse(creditNote);
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            logger.error("Error processing stock restoration for credit note: {}", creditNoteId, e);
            throw e;
        }
    }

    @PutMapping("/{creditNoteId}/reverse-stock")
    @Operation(summary = "Reverse stock restoration", description = "Reverses stock restoration for cancelled credit notes")
    @ApiResponses(value = {
        @ApiResponse(responseCode = "200", description = "Stock restoration reversed successfully"),
        @ApiResponse(responseCode = "400", description = "Invalid stock reversal request"),
        @ApiResponse(responseCode = "401", description = "Unauthorized"),
        @ApiResponse(responseCode = "403", description = "Forbidden"),
        @ApiResponse(responseCode = "404", description = "Credit note not found"),
        @ApiResponse(responseCode = "500", description = "Internal server error")
    })
    @PreAuthorize("hasRole('ADMIN') or hasRole('SUPERADMIN')")
    public ResponseEntity<CreditNoteResponse> reverseStockRestoration(
            @Parameter(description = "Credit note ID") @PathVariable UUID creditNoteId,
            @Parameter(description = "Business ID") @RequestParam UUID businessId,
            @Parameter(description = "User ID") @RequestParam UUID userId) {
        logger.info("Reversing stock restoration for credit note: {} and business: {}", creditNoteId, businessId);
        
        try {
            CreditNote creditNote = creditNoteUseCase.reverseStockRestoration(creditNoteId, businessId, userId);
            CreditNoteResponse response = mapToResponse(creditNote);
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            logger.error("Error reversing stock restoration for credit note: {}", creditNoteId, e);
            throw e;
        }
    }

    // ===== Validation and Business Rules =====

    @GetMapping("/validate-creation")
    @Operation(summary = "Validate credit note creation", description = "Validates if a credit note can be created for an invoice")
    @ApiResponses(value = {
        @ApiResponse(responseCode = "200", description = "Validation completed"),
        @ApiResponse(responseCode = "401", description = "Unauthorized"),
        @ApiResponse(responseCode = "403", description = "Forbidden"),
        @ApiResponse(responseCode = "500", description = "Internal server error")
    })
    @PreAuthorize("hasRole('USER') or hasRole('ADMIN') or hasRole('SUPERADMIN')")
    public ResponseEntity<CreditNoteValidationResult> validateCreditNoteCreation(
            @Parameter(description = "Business ID") @RequestParam UUID businessId,
            @Parameter(description = "Invoice ID") @RequestParam UUID invoiceId) {
        logger.debug("Validating credit note creation for business: {} and invoice: {}", businessId, invoiceId);
        
        try {
            CreditNoteValidationResult result = creditNoteUseCase.validateCreditNoteCreation(businessId, invoiceId);
            return ResponseEntity.ok(result);
        } catch (Exception e) {
            logger.error("Error validating credit note creation for business: {} and invoice: {}", businessId, invoiceId, e);
            throw e;
        }
    }

    // ===== Helper Methods =====

    /**
     * Maps a domain CreditNote entity to a CreditNoteResponse DTO
     */
    private CreditNoteResponse mapToResponse(CreditNote creditNote) {
        CreditNoteResponse response = new CreditNoteResponse();
        response.setId(creditNote.getId());
        response.setBusinessId(creditNote.getBusinessId());
        response.setOriginalInvoiceId(creditNote.getOriginalInvoiceId());
        response.setCreditNoteNumber(creditNote.getCreditNoteNumber().getValue());
        response.setIssueDate(creditNote.getIssueDate());
        response.setReason(creditNote.getReason());
        response.setCreditType(creditNote.getCreditType());
        response.setStatus(creditNote.getStatus());
        response.setTotalAmount(creditNote.getTotalAmount().getAmount());
        response.setTotalVat(creditNote.getTotalVat().getAmount());
        response.setSubtotal(creditNote.getSubtotal().getAmount());
        response.setNotes(creditNote.getNotes());
        response.setCreatedBy(creditNote.getCreatedBy());
        response.setCreatedAt(creditNote.getCreatedAt());
        response.setUpdatedAt(creditNote.getUpdatedAt());
        response.setStatusChangedAt(creditNote.getStatusChangedAt());
        response.setStatusChangedBy(creditNote.getStatusChangedBy());
        
        // Map lines
        List<CreditNoteLineResponse> lineResponses = creditNote.getLines().stream()
                .map(this::mapLineToResponse)
                .toList();
        response.setLines(lineResponses);
        
        return response;
    }

    /**
     * Maps a domain CreditNoteLine entity to a CreditNoteLineResponse DTO
     */
    private CreditNoteLineResponse mapLineToResponse(com.bizsecure.portal.module.invoice.domain.entity.CreditNoteLine line) {
        CreditNoteLineResponse response = new CreditNoteLineResponse();
        response.setId(line.getId());
        response.setCreditNoteId(line.getCreditNoteId());
        response.setOriginalInvoiceItemId(line.getOriginalInvoiceItemId());
        response.setProductId(line.getProductId());
        response.setDescription(line.getDescription());
        response.setQuantity(line.getQuantity());
        response.setUnitPrice(line.getUnitPrice().getAmount());
        response.setVatRate(line.getVatRate());
        response.setLineTotal(line.getLineTotal().getAmount());
        response.setVatAmount(line.getVatAmount().getAmount());
        response.setTotalAmount(line.getTotalAmount().getAmount());
        response.setSortOrder(line.getSortOrder());
        response.setNotes(line.getNotes());
        response.setCreatedAt(line.getCreatedAt());
        response.setUpdatedAt(line.getUpdatedAt());
        return response;
    }
}
