package com.bizsecure.portal.module.quote.infrastructure.adapter.primary;

import com.bizsecure.portal.common.ApiResponse;
import com.bizsecure.portal.common.BaseController;
import com.bizsecure.portal.module.quote.application.dto.*;
import com.bizsecure.portal.module.quote.application.service.QuoteService;
import com.bizsecure.portal.module.quote.domain.entity.Quote;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/quotes")
@RequiredArgsConstructor
@Slf4j
@Tag(name = "Quote Management", description = "APIs for managing quotes and proposals")
public class QuoteController extends BaseController {

    private final QuoteService quoteService;

    /**
     * Create a new quote
     */
    @PostMapping
    @PreAuthorize("hasRole('ADMIN') or hasRole('SUPERADMIN')")
    @Operation(summary = "Create new quote", description = "Creates a new quote with items")
    public ResponseEntity<ApiResponse<QuoteResponse>> createQuote(
            @Valid @RequestBody CreateQuoteRequest request) {
        try {
            log.info("Creating quote for client: {}", request.getClientId());
            QuoteResponse quote = quoteService.createQuote(request);
            log.info("Quote created successfully with ID: {}", quote.getId());
            return createdResponse("Quote created successfully", quote);
        } catch (Exception e) {
            log.error("Error creating quote: {}", e.getMessage(), e);
            return errorResponse("Failed to create quote: " + e.getMessage());
        }
    }

    /**
     * Get a quote by ID
     */
    @GetMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN') or hasRole('SUPERADMIN') or hasRole('USER')")
    @Operation(summary = "Get quote by ID", description = "Retrieves a quote by its ID")
    public ResponseEntity<ApiResponse<QuoteResponse>> getQuote(
            @Parameter(description = "Quote ID") @PathVariable UUID id) {
        try {
            log.info("Retrieving quote with ID: {}", id);
            QuoteResponse quote = quoteService.getQuoteById(id);
            return successResponse("Quote retrieved successfully", quote);
        } catch (Exception e) {
            log.error("Error retrieving quote: {}", e.getMessage(), e);
            return errorResponse("Failed to retrieve quote: " + e.getMessage());
        }
    }

    /**
     * Update a quote
     */
    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN') or hasRole('SUPERADMIN')")
    @Operation(summary = "Update quote", description = "Updates an existing quote")
    public ResponseEntity<ApiResponse<QuoteResponse>> updateQuote(
            @Parameter(description = "Quote ID") @PathVariable UUID id,
            @Valid @RequestBody UpdateQuoteRequest request) {
        try {
            log.info("Updating quote with ID: {}", id);
            QuoteResponse quote = quoteService.updateQuote(id, request);
            log.info("Quote updated successfully");
            return successResponse("Quote updated successfully", quote);
        } catch (Exception e) {
            log.error("Error updating quote: {}", e.getMessage(), e);
            return errorResponse("Failed to update quote: " + e.getMessage());
        }
    }

    /**
     * Delete a quote
     */
    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN') or hasRole('SUPERADMIN')")
    @Operation(summary = "Delete quote", description = "Deletes a quote")
    public ResponseEntity<ApiResponse<Void>> deleteQuote(
            @Parameter(description = "Quote ID") @PathVariable UUID id) {
        try {
            log.info("Deleting quote with ID: {}", id);
            quoteService.deleteQuote(id);
            log.info("Quote deleted successfully");
            return successResponse("Quote deleted successfully");
        } catch (Exception e) {
            log.error("Error deleting quote: {}", e.getMessage(), e);
            return errorResponse("Failed to delete quote: " + e.getMessage());
        }
    }

    /**
     * List all quotes with pagination
     */
    @GetMapping
    @PreAuthorize("hasRole('ADMIN') or hasRole('SUPERADMIN') or hasRole('USER')")
    @Operation(summary = "List all quotes", description = "Retrieves a paginated list of all quotes")
    public ResponseEntity<ApiResponse<QuoteListResponse>> listQuotes(
            @Parameter(description = "Page number (0-based)") @RequestParam(defaultValue = "0") int page,
            @Parameter(description = "Page size") @RequestParam(defaultValue = "20") int size,
            @Parameter(description = "Sort field") @RequestParam(defaultValue = "issueDate") String sortBy,
            @Parameter(description = "Sort direction") @RequestParam(defaultValue = "desc") String sortDirection) {
        try {
            log.info("Listing quotes - page: {}, size: {}, sort: {} {}", page, size, sortBy, sortDirection);
            Sort sort = Sort.by(Sort.Direction.fromString(sortDirection), sortBy);
            Pageable pageable = PageRequest.of(page, size, sort);
            QuoteListResponse response = quoteService.listQuotes(pageable);
            return successResponse("Quotes retrieved successfully", response);
        } catch (Exception e) {
            log.error("Error listing quotes: {}", e.getMessage(), e);
            return errorResponse("Failed to retrieve quotes: " + e.getMessage());
        }
    }

    /**
     * Search quotes with filters
     */
    @PostMapping("/search")
    @PreAuthorize("hasRole('ADMIN') or hasRole('SUPERADMIN') or hasRole('USER')")
    @Operation(summary = "Search quotes", description = "Searches quotes with advanced filters")
    public ResponseEntity<ApiResponse<QuoteListResponse>> searchQuotes(
            @Valid @RequestBody QuoteSearchRequest searchRequest) {
        try {
            log.info("Searching quotes with filters: {}", searchRequest);
            QuoteListResponse response = quoteService.searchQuotes(searchRequest);
            return successResponse("Quote search completed successfully", response);
        } catch (Exception e) {
            log.error("Error searching quotes: {}", e.getMessage(), e);
            return errorResponse("Failed to search quotes: " + e.getMessage());
        }
    }

    /**
     * Get quotes by client
     */
    @GetMapping("/client/{clientId}")
    @PreAuthorize("hasRole('ADMIN') or hasRole('SUPERADMIN') or hasRole('USER')")
    @Operation(summary = "Get quotes by client", description = "Retrieves quotes for a specific client")
    public ResponseEntity<ApiResponse<QuoteListResponse>> getQuotesByClient(
            @Parameter(description = "Client ID") @PathVariable UUID clientId,
            @Parameter(description = "Page number") @RequestParam(defaultValue = "0") int page,
            @Parameter(description = "Page size") @RequestParam(defaultValue = "20") int size,
            @Parameter(description = "Sort field") @RequestParam(defaultValue = "issueDate") String sortBy,
            @Parameter(description = "Sort direction") @RequestParam(defaultValue = "desc") String sortDirection) {
        try {
            log.info("Getting quotes for client: {}", clientId);
            Sort sort = Sort.by(Sort.Direction.fromString(sortDirection), sortBy);
            Pageable pageable = PageRequest.of(page, size, sort);
            QuoteListResponse response = quoteService.getQuotesByClient(clientId, pageable);
            return successResponse("Client quotes retrieved successfully", response);
        } catch (Exception e) {
            log.error("Error getting quotes by client: {}", e.getMessage(), e);
            return errorResponse("Failed to retrieve client quotes: " + e.getMessage());
        }
    }

    /**
     * Get quotes by status
     */
    @GetMapping("/status/{status}")
    @PreAuthorize("hasRole('ADMIN') or hasRole('SUPERADMIN') or hasRole('USER')")
    @Operation(summary = "Get quotes by status", description = "Retrieves quotes with a specific status")
    public ResponseEntity<ApiResponse<QuoteListResponse>> getQuotesByStatus(
            @Parameter(description = "Quote status") @PathVariable Quote.QuoteStatus status,
            @Parameter(description = "Page number") @RequestParam(defaultValue = "0") int page,
            @Parameter(description = "Page size") @RequestParam(defaultValue = "20") int size,
            @Parameter(description = "Sort field") @RequestParam(defaultValue = "issueDate") String sortBy,
            @Parameter(description = "Sort direction") @RequestParam(defaultValue = "desc") String sortDirection) {
        try {
            log.info("Getting quotes by status: {}", status);
            Sort sort = Sort.by(Sort.Direction.fromString(sortDirection), sortBy);
            Pageable pageable = PageRequest.of(page, size, sort);
            QuoteListResponse response = quoteService.getQuotesByStatus(status, pageable);
            return successResponse("Quotes by status retrieved successfully", response);
        } catch (Exception e) {
            log.error("Error getting quotes by status: {}", e.getMessage(), e);
            return errorResponse("Failed to retrieve quotes by status: " + e.getMessage());
        }
    }

    /**
     * Get quote statistics
     */
    @GetMapping("/stats")
    @PreAuthorize("hasRole('ADMIN') or hasRole('SUPERADMIN')")
    @Operation(summary = "Get quote statistics", description = "Retrieves quote statistics and analytics")
    public ResponseEntity<ApiResponse<QuoteStatsResponse>> getQuoteStats() {
        try {
            log.info("Retrieving quote statistics");
            QuoteStatsResponse stats = quoteService.getQuoteStats();
            return successResponse("Quote statistics retrieved successfully", stats);
        } catch (Exception e) {
            log.error("Error retrieving quote statistics: {}", e.getMessage(), e);
            return errorResponse("Failed to retrieve quote statistics: " + e.getMessage());
        }
    }

    /**
     * Update quote status
     */
    @PutMapping("/{id}/status")
    @PreAuthorize("hasRole('ADMIN') or hasRole('SUPERADMIN')")
    @Operation(summary = "Update quote status", description = "Updates the status of a quote")
    public ResponseEntity<ApiResponse<QuoteResponse>> updateQuoteStatus(
            @Parameter(description = "Quote ID") @PathVariable UUID id,
            @Parameter(description = "New status") @RequestParam Quote.QuoteStatus status) {
        try {
            log.info("Updating quote status to: {}", status);
            QuoteResponse quote = quoteService.updateQuoteStatus(id, status);
            log.info("Quote status updated successfully");
            return successResponse("Quote status updated successfully", quote);
        } catch (Exception e) {
            log.error("Error updating quote status: {}", e.getMessage(), e);
            return errorResponse("Failed to update quote status: " + e.getMessage());
        }
    }

    /**
     * Send quote (change status to SENT)
     */
    @PostMapping("/{id}/send")
    @PreAuthorize("hasRole('ADMIN') or hasRole('SUPERADMIN')")
    @Operation(summary = "Send quote", description = "Sends a quote to the client (changes status to SENT)")
    public ResponseEntity<ApiResponse<QuoteResponse>> sendQuote(
            @Parameter(description = "Quote ID") @PathVariable UUID id) {
        try {
            log.info("Sending quote with ID: {}", id);
            QuoteResponse quote = quoteService.updateQuoteStatus(id, Quote.QuoteStatus.SENT);
            log.info("Quote sent successfully");
            return successResponse("Quote sent successfully", quote);
        } catch (Exception e) {
            log.error("Error sending quote: {}", e.getMessage(), e);
            return errorResponse("Failed to send quote: " + e.getMessage());
        }
    }

    /**
     * Accept quote (change status to ACCEPTED)
     */
    @PostMapping("/{id}/accept")
    @PreAuthorize("hasRole('ADMIN') or hasRole('SUPERADMIN')")
    @Operation(summary = "Accept quote", description = "Accepts a quote (changes status to ACCEPTED)")
    public ResponseEntity<ApiResponse<QuoteResponse>> acceptQuote(
            @Parameter(description = "Quote ID") @PathVariable UUID id) {
        try {
            log.info("Accepting quote with ID: {}", id);
            QuoteResponse quote = quoteService.updateQuoteStatus(id, Quote.QuoteStatus.ACCEPTED);
            log.info("Quote accepted successfully");
            return successResponse("Quote accepted successfully", quote);
        } catch (Exception e) {
            log.error("Error accepting quote: {}", e.getMessage(), e);
            return errorResponse("Failed to accept quote: " + e.getMessage());
        }
    }

    /**
     * Reject quote (change status to REJECTED)
     */
    @PostMapping("/{id}/reject")
    @PreAuthorize("hasRole('ADMIN') or hasRole('SUPERADMIN')")
    @Operation(summary = "Reject quote", description = "Rejects a quote (changes status to REJECTED)")
    public ResponseEntity<ApiResponse<QuoteResponse>> rejectQuote(
            @Parameter(description = "Quote ID") @PathVariable UUID id) {
        try {
            log.info("Rejecting quote with ID: {}", id);
            QuoteResponse quote = quoteService.updateQuoteStatus(id, Quote.QuoteStatus.REJECTED);
            log.info("Quote rejected successfully");
            return successResponse("Quote rejected successfully", quote);
        } catch (Exception e) {
            log.error("Error rejecting quote: {}", e.getMessage(), e);
            return errorResponse("Failed to reject quote: " + e.getMessage());
        }
    }

    /**
     * Cancel quote (change status to CANCELLED)
     */
    @PostMapping("/{id}/cancel")
    @PreAuthorize("hasRole('ADMIN') or hasRole('SUPERADMIN')")
    @Operation(summary = "Cancel quote", description = "Cancels a quote (changes status to CANCELLED)")
    public ResponseEntity<ApiResponse<QuoteResponse>> cancelQuote(
            @Parameter(description = "Quote ID") @PathVariable UUID id) {
        try {
            log.info("Cancelling quote with ID: {}", id);
            QuoteResponse quote = quoteService.updateQuoteStatus(id, Quote.QuoteStatus.CANCELLED);
            log.info("Quote cancelled successfully");
            return successResponse("Quote cancelled successfully", quote);
        } catch (Exception e) {
            log.error("Error cancelling quote: {}", e.getMessage(), e);
            return errorResponse("Failed to cancel quote: " + e.getMessage());
        }
    }
}
