package com.bizsecure.portal.module.invoice.infrastructure.adapter.primary;

import com.bizsecure.portal.common.ApiResponse;
import com.bizsecure.portal.common.BaseController;
import com.bizsecure.portal.module.invoice.application.dto.*;
import com.bizsecure.portal.module.invoice.application.port.primary.InvoiceUseCase;
import com.bizsecure.portal.module.invoice.application.service.InvoiceExportService;
import com.bizsecure.portal.module.invoice.application.service.InvoiceBulkService;
import com.bizsecure.portal.module.invoice.domain.valueobject.InvoiceStatus;
import com.bizsecure.portal.module.invoice.infrastructure.persistence.seed.BizSecurePortalInvoiceSeeder;
import com.bizsecure.portal.security.SecurityUtils;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/invoices")
@Tag(name = "Invoices", description = "Invoice management endpoints")
public class InvoiceController extends BaseController {
    
    private static final Logger logger = LoggerFactory.getLogger(InvoiceController.class);
    
    private final InvoiceUseCase invoiceUseCase;
    private final SecurityUtils securityUtils;
    private final InvoiceExportService invoiceExportService;
    private final InvoiceBulkService invoiceBulkService;
    private final BizSecurePortalInvoiceSeeder bizSecurePortalInvoiceSeeder;
    private final com.bizsecure.portal.module.invoice.application.service.QuoteToInvoiceConversionService conversionService;
    
    public InvoiceController(InvoiceUseCase invoiceUseCase, SecurityUtils securityUtils, 
                           InvoiceExportService invoiceExportService, InvoiceBulkService invoiceBulkService,
                           BizSecurePortalInvoiceSeeder bizSecurePortalInvoiceSeeder,
                           com.bizsecure.portal.module.invoice.application.service.QuoteToInvoiceConversionService conversionService) {
        this.invoiceUseCase = invoiceUseCase;
        this.securityUtils = securityUtils;
        this.invoiceExportService = invoiceExportService;
        this.invoiceBulkService = invoiceBulkService;
        this.bizSecurePortalInvoiceSeeder = bizSecurePortalInvoiceSeeder;
        this.conversionService = conversionService;
    }
    
    @GetMapping("/health")
    @Operation(summary = "Health check", description = "Check if invoice service is running")
    public ResponseEntity<ApiResponse<String>> health() {
        return successResponse("Invoice service is healthy", "OK");
    }
    
    @PostMapping("/debug/seed-bizsecure-data")
    @Operation(summary = "Seed BizSecurePortal invoice data", description = "Manually trigger seeding of BizSecurePortal invoice data (superadmin only)")
    @PreAuthorize("hasRole('SUPERADMIN')")
    public ResponseEntity<ApiResponse<Map<String, Object>>> seedBizSecureData() {
        try {
            Map<String, Object> result = new HashMap<>();
            
            // Get current count before seeding
            UUID bizsecureBusinessId = UUID.fromString("123e4567-e89b-12d3-a456-426614174000");
            long countBefore = invoiceUseCase.getInvoiceCountByBusinessId(bizsecureBusinessId);
            
            // Trigger the BizSecurePortal seeder
            bizSecurePortalInvoiceSeeder.seedBasicData();
            
            // Get count after seeding
            long countAfter = invoiceUseCase.getInvoiceCountByBusinessId(bizsecureBusinessId);
            
            result.put("countBefore", countBefore);
            result.put("countAfter", countAfter);
            result.put("invoicesAdded", countAfter - countBefore);
            result.put("message", "BizSecurePortal invoice seeding completed successfully");
            result.put("businessId", bizsecureBusinessId);
            
            return successResponse("BizSecurePortal seeding completed", result);
            
        } catch (Exception e) {
            logger.error("Failed to seed BizSecurePortal data", e);
            return errorResponse("Failed to seed BizSecurePortal data: " + e.getMessage());
        }
    }
    
    @GetMapping("/debug/database-state")
    @Operation(summary = "Debug database state", description = "Get comprehensive database state information for debugging (superadmin only)")
    @PreAuthorize("hasRole('SUPERADMIN')")
    public ResponseEntity<ApiResponse<Map<String, Object>>> getDatabaseState() {
        try {
            Map<String, Object> debugInfo = new HashMap<>();
            
            // Get total invoice count
            long totalInvoices = invoiceUseCase.getTotalInvoiceCount();
            debugInfo.put("totalInvoices", totalInvoices);
            
            // Get invoice counts by business ID
            Map<String, Long> invoicesByBusiness = new HashMap<>();
            
            // Check default enterprise (00000000-0000-0000-0000-000000000001)
            UUID defaultBusinessId = UUID.fromString("00000000-0000-0000-0000-000000000001");
            long defaultCount = invoiceUseCase.getInvoiceCountByBusinessId(defaultBusinessId);
            invoicesByBusiness.put("default-enterprise (" + defaultBusinessId + ")", defaultCount);
            
            // Check BizSecurePortal enterprise (123e4567-e89b-12d3-a456-426614174000)
            UUID bizsecureBusinessId = UUID.fromString("123e4567-e89b-12d3-a456-426614174000");
            long bizsecureCount = invoiceUseCase.getInvoiceCountByBusinessId(bizsecureBusinessId);
            invoicesByBusiness.put("bizsecure-portal (" + bizsecureBusinessId + ")", bizsecureCount);
            
            debugInfo.put("invoicesByBusiness", invoicesByBusiness);
            
            // Get current user business ID
            UUID currentUserBusinessId = securityUtils.getCurrentUserBusinessId();
            debugInfo.put("currentUserBusinessId", currentUserBusinessId);
            
            // Get current user info
            try {
                String currentUserRole = securityUtils.getCurrentUserRole();
                debugInfo.put("currentUserRole", currentUserRole);
            } catch (Exception e) {
                debugInfo.put("currentUserError", e.getMessage());
            }
            
            // Get sample invoices from each business
            Map<String, List<Map<String, Object>>> sampleInvoices = new HashMap<>();
            
            if (defaultCount > 0) {
                List<InvoiceResponse> defaultInvoices = invoiceUseCase.getAllInvoices(defaultBusinessId);
                List<Map<String, Object>> defaultSamples = defaultInvoices.stream()
                    .limit(3)
                    .map(inv -> {
                        Map<String, Object> sample = new HashMap<>();
                        sample.put("id", inv.getId());
                        sample.put("invoiceNumber", inv.getInvoiceNumber());
                        sample.put("status", inv.getStatus());
                        sample.put("totalAmount", inv.getTotalAmount());
                        return sample;
                    })
                    .collect(Collectors.toList());
                sampleInvoices.put("default-enterprise", defaultSamples);
            }
            
            if (bizsecureCount > 0) {
                List<InvoiceResponse> bizsecureInvoices = invoiceUseCase.getAllInvoices(bizsecureBusinessId);
                List<Map<String, Object>> bizsecureSamples = bizsecureInvoices.stream()
                    .limit(3)
                    .map(inv -> {
                        Map<String, Object> sample = new HashMap<>();
                        sample.put("id", inv.getId());
                        sample.put("invoiceNumber", inv.getInvoiceNumber());
                        sample.put("status", inv.getStatus());
                        sample.put("totalAmount", inv.getTotalAmount());
                        return sample;
                    })
                    .collect(Collectors.toList());
                sampleInvoices.put("bizsecure-portal", bizsecureSamples);
            }
            
            debugInfo.put("sampleInvoices", sampleInvoices);
            
            return successResponse("Database state retrieved successfully", debugInfo);
            
        } catch (Exception e) {
            logger.error("Failed to get database state", e);
            return errorResponse("Failed to retrieve database state: " + e.getMessage());
        }
    }
    
    @PostMapping
    @Operation(summary = "Create invoice", description = "Create a new invoice")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<InvoiceResponse>> createInvoice(@Valid @RequestBody CreateInvoiceRequest request) {
        try {
            UUID businessId = securityUtils.getCurrentUserBusinessId();
            logger.info("Creating invoice for business: {}", businessId);
            
            InvoiceResponse invoice = invoiceUseCase.createInvoice(businessId, request);
            return createdResponse("Invoice created successfully", invoice);
            
        } catch (Exception e) {
            logger.error("Failed to create invoice", e);
            return errorResponse("Failed to create invoice: " + e.getMessage());
        }
    }
    
    @PostMapping("/convert-from-quote/{quoteId}")
    @Operation(
        summary = "Convert quote to invoice", 
        description = "Convert an accepted quote to an invoice. This operation is idempotent - if the quote is already converted, returns the existing invoice."
    )
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<InvoiceResponse>> convertQuoteToInvoice(
            @Parameter(description = "Quote ID to convert") @PathVariable UUID quoteId,
            @Valid @RequestBody(required = false) ConvertQuoteToInvoiceRequest request) {
        try {
            UUID businessId = securityUtils.getCurrentUserBusinessId();
            UUID userId = securityUtils.getCurrentUserId();
            logger.info("Converting quote {} to invoice for business {} by user {}", quoteId, businessId, userId);
            
            // Use empty request if not provided
            ConvertQuoteToInvoiceRequest conversionRequest = request != null ? request : new ConvertQuoteToInvoiceRequest();
            
            // Perform conversion
            com.bizsecure.portal.module.invoice.infrastructure.persistence.entity.InvoiceEntity invoiceEntity = 
                conversionService.convertQuoteToInvoice(quoteId, conversionRequest, businessId, userId);
            
            // Fetch full invoice response via use case
            InvoiceResponse invoice = invoiceUseCase.getInvoiceById(invoiceEntity.getId(), businessId);
            
            logger.info("Successfully converted quote {} to invoice {}", quoteId, invoice.getId());
            return createdResponse("Quote converted to invoice successfully", invoice);
            
        } catch (IllegalArgumentException e) {
            logger.error("Invalid quote conversion request: {}", e.getMessage());
            return errorResponse("Invalid request: " + e.getMessage());
        } catch (IllegalStateException e) {
            logger.error("Quote conversion failed due to state: {}", e.getMessage());
            return errorResponse("Conversion failed: " + e.getMessage());
        } catch (Exception e) {
            logger.error("Failed to convert quote {} to invoice", quoteId, e);
            return errorResponse("Failed to convert quote to invoice: " + e.getMessage());
        }
    }
    
    @GetMapping("/{id}")
    @Operation(summary = "Get invoice by ID", description = "Get invoice details by ID")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<InvoiceResponse>> getInvoiceById(
            @Parameter(description = "Invoice ID") @PathVariable UUID id) {
        try {
            UUID businessId = securityUtils.getCurrentUserBusinessId();
            logger.info("Getting invoice {} for business: {}", id, businessId);
            
            InvoiceResponse invoice = invoiceUseCase.getInvoiceById(id, businessId);
            return successResponse("Invoice retrieved successfully", invoice);
            
        } catch (Exception e) {
            logger.error("Failed to get invoice {}", id, e);
            return errorResponse("Failed to retrieve invoice: " + e.getMessage());
        }
    }
    
    @GetMapping
    @Operation(summary = "Get all invoices", description = "Get all invoices for the current business with pagination support")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<PaginatedInvoiceResponse>> getAllInvoices(
            @Parameter(description = "Page number") @RequestParam(defaultValue = "1") int page,
            @Parameter(description = "Page size") @RequestParam(defaultValue = "20") int limit,
            @Parameter(description = "Sort field") @RequestParam(defaultValue = "createdAt") String sortBy,
            @Parameter(description = "Sort order") @RequestParam(defaultValue = "desc") String sortOrder,
            @Parameter(description = "Invoice status filter") @RequestParam(required = false) String status,
            @Parameter(description = "Client ID filter") @RequestParam(required = false) UUID clientId,
            @Parameter(description = "Global search query") @RequestParam(required = false) String globalSearch) {
        try {
            UUID businessId = securityUtils.getCurrentUserBusinessId();
            logger.info("Getting invoices for business: {} with pagination - page: {}, limit: {}, sortBy: {}, sortOrder: {}, status: {}, clientId: {}, globalSearch: {}", 
                       businessId, page, limit, sortBy, sortOrder, status, clientId, globalSearch);
            
            // Build search filters for pagination
            InvoiceSearchFilters filters = new InvoiceSearchFilters();
            filters.setPage(page);
            filters.setLimit(limit);
            filters.setSortBy(sortBy);
            filters.setSortOrder(sortOrder);
            filters.setGlobalSearch(globalSearch);
            
            if (status != null) {
                filters.setStatus(List.of(status));
            }
            if (clientId != null) {
                filters.setClientId(List.of(clientId));
            }
            
            PaginatedInvoiceResponse result = invoiceUseCase.searchInvoices(businessId, filters);
            return successResponse("Invoices retrieved successfully", result);
            
        } catch (Exception e) {
            logger.error("Failed to get invoices", e);
            return errorResponse("Failed to retrieve invoices: " + e.getMessage());
        }
    }
    
    @GetMapping("/enterprise/{enterpriseId}")
    @Operation(summary = "Get all invoices for enterprise", description = "Get all invoices for a specific enterprise (superadmin only)")
    @PreAuthorize("hasRole('SUPERADMIN')")
    public ResponseEntity<ApiResponse<List<InvoiceResponse>>> getInvoicesByEnterprise(
            @Parameter(description = "Enterprise ID") @PathVariable String enterpriseId,
            @Parameter(description = "Invoice status filter") @RequestParam(required = false) String status,
            @Parameter(description = "Client ID filter") @RequestParam(required = false) UUID clientId) {
        try {
            UUID businessId;
            
            // Handle special case for default-enterprise
            if ("default-enterprise".equals(enterpriseId)) {
                businessId = UUID.fromString("00000000-0000-0000-0000-000000000001");
            } else {
                businessId = UUID.fromString(enterpriseId);
            }
            
            logger.info("Getting invoices for enterprise: {} (businessId: {}) with filters - status: {}, clientId: {}", 
                       enterpriseId, businessId, status, clientId);
            
            List<InvoiceResponse> invoices;
            if (status != null) {
                InvoiceStatus invoiceStatus = InvoiceStatus.fromCode(status);
                invoices = invoiceUseCase.getInvoicesByStatus(businessId, invoiceStatus);
            } else if (clientId != null) {
                invoices = invoiceUseCase.getInvoicesByClient(businessId, clientId);
            } else {
                invoices = invoiceUseCase.getAllInvoices(businessId);
            }
            
            return successResponse("Invoices retrieved successfully for enterprise", invoices);
            
        } catch (IllegalArgumentException e) {
            return errorResponse("Invalid enterprise ID format");
        } catch (Exception e) {
            logger.error("Failed to get invoices for enterprise: {}", enterpriseId, e);
            return errorResponse("Failed to retrieve invoices for enterprise: " + e.getMessage());
        }
    }
    
    @GetMapping("/enterprise/{enterpriseId}/search")
    @Operation(summary = "Search invoices for enterprise with advanced filtering", description = "Search invoices for a specific enterprise with comprehensive filtering and pagination (superadmin only)")
    @PreAuthorize("hasRole('SUPERADMIN')")
    public ResponseEntity<ApiResponse<PaginatedInvoiceResponse>> searchInvoicesByEnterprise(
            @Parameter(description = "Enterprise ID") @PathVariable String enterpriseId,
            @Parameter(description = "Page number") @RequestParam(defaultValue = "1") int page,
            @Parameter(description = "Page size") @RequestParam(defaultValue = "20") int limit,
            @Parameter(description = "Sort field") @RequestParam(defaultValue = "createdAt") String sortBy,
            @Parameter(description = "Sort order") @RequestParam(defaultValue = "desc") String sortOrder,
            @Parameter(description = "Global search query") @RequestParam(required = false) String globalSearch,
            @Parameter(description = "Invoice number filter") @RequestParam(required = false) String invoiceNumber,
            @Parameter(description = "Client name filter") @RequestParam(required = false) String clientName,
            @Parameter(description = "Client email filter") @RequestParam(required = false) String clientEmail,
            @Parameter(description = "Issue date from") @RequestParam(required = false) String issueDateFrom,
            @Parameter(description = "Issue date to") @RequestParam(required = false) String issueDateTo,
            @Parameter(description = "Due date from") @RequestParam(required = false) String dueDateFrom,
            @Parameter(description = "Due date to") @RequestParam(required = false) String dueDateTo,
            @Parameter(description = "Created date from") @RequestParam(required = false) String createdDateFrom,
            @Parameter(description = "Created date to") @RequestParam(required = false) String createdDateTo,
            @Parameter(description = "Status filter") @RequestParam(required = false) List<String> status,
            @Parameter(description = "Priority filter") @RequestParam(required = false) List<String> priority,
            @Parameter(description = "Amount from") @RequestParam(required = false) String amountFrom,
            @Parameter(description = "Amount to") @RequestParam(required = false) String amountTo,
            @Parameter(description = "Paid amount from") @RequestParam(required = false) String paidAmountFrom,
            @Parameter(description = "Paid amount to") @RequestParam(required = false) String paidAmountTo,
            @Parameter(description = "Remaining amount from") @RequestParam(required = false) String remainingAmountFrom,
            @Parameter(description = "Remaining amount to") @RequestParam(required = false) String remainingAmountTo,
            @Parameter(description = "Client ID filter") @RequestParam(required = false) List<UUID> clientId,
            @Parameter(description = "Client tags filter") @RequestParam(required = false) List<String> clientTags,
            @Parameter(description = "Created by filter") @RequestParam(required = false) List<UUID> createdBy,
            @Parameter(description = "Has payments filter") @RequestParam(required = false) Boolean hasPayments,
            @Parameter(description = "Is overdue filter") @RequestParam(required = false) Boolean isOverdue,
            @Parameter(description = "Has notes filter") @RequestParam(required = false) Boolean hasNotes,
            @Parameter(description = "Has quote filter") @RequestParam(required = false) Boolean hasQuote,
            @Parameter(description = "Currency filter") @RequestParam(required = false) List<String> currency) {
        try {
            UUID businessId;
            
            // Handle special case for default-enterprise
            if ("default-enterprise".equals(enterpriseId)) {
                businessId = UUID.fromString("00000000-0000-0000-0000-000000000001");
            } else {
                businessId = UUID.fromString(enterpriseId);
            }
            
            logger.info("Searching invoices for enterprise: {} (businessId: {}) with advanced filters", enterpriseId, businessId);
            
            // Build search filters
            InvoiceSearchFilters filters = new InvoiceSearchFilters();
            filters.setGlobalSearch(globalSearch);
            filters.setInvoiceNumber(invoiceNumber);
            filters.setClientName(clientName);
            filters.setClientEmail(clientEmail);
            filters.setStatus(status);
            filters.setPriority(priority);
            filters.setClientId(clientId);
            filters.setClientTags(clientTags);
            filters.setCreatedBy(createdBy);
            filters.setHasPayments(hasPayments);
            filters.setIsOverdue(isOverdue);
            filters.setHasNotes(hasNotes);
            filters.setHasQuote(hasQuote);
            filters.setCurrency(currency);
            filters.setSortBy(sortBy);
            filters.setSortOrder(sortOrder);
            filters.setPage(page);
            filters.setLimit(limit);
            
            // Parse date filters
            if (issueDateFrom != null) filters.setIssueDateFrom(java.time.LocalDate.parse(issueDateFrom));
            if (issueDateTo != null) filters.setIssueDateTo(java.time.LocalDate.parse(issueDateTo));
            if (dueDateFrom != null) filters.setDueDateFrom(java.time.LocalDate.parse(dueDateFrom));
            if (dueDateTo != null) filters.setDueDateTo(java.time.LocalDate.parse(dueDateTo));
            if (createdDateFrom != null) filters.setCreatedDateFrom(java.time.LocalDate.parse(createdDateFrom));
            if (createdDateTo != null) filters.setCreatedDateTo(java.time.LocalDate.parse(createdDateTo));
            
            // Parse amount filters
            if (amountFrom != null) filters.setAmountFrom(new java.math.BigDecimal(amountFrom));
            if (amountTo != null) filters.setAmountTo(new java.math.BigDecimal(amountTo));
            if (paidAmountFrom != null) filters.setPaidAmountFrom(new java.math.BigDecimal(paidAmountFrom));
            if (paidAmountTo != null) filters.setPaidAmountTo(new java.math.BigDecimal(paidAmountTo));
            if (remainingAmountFrom != null) filters.setRemainingAmountFrom(new java.math.BigDecimal(remainingAmountFrom));
            if (remainingAmountTo != null) filters.setRemainingAmountTo(new java.math.BigDecimal(remainingAmountTo));
            
            PaginatedInvoiceResponse result = invoiceUseCase.searchInvoices(businessId, filters);
            return successResponse("Invoices retrieved successfully", result);
            
        } catch (Exception e) {
            logger.error("Failed to search invoices", e);
            return errorResponse("Failed to search invoices: " + e.getMessage());
        }
    }
    
    @PutMapping("/{id}")
    @Operation(summary = "Update invoice", description = "Update invoice details")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<InvoiceResponse>> updateInvoice(
            @Parameter(description = "Invoice ID") @PathVariable UUID id,
            @Valid @RequestBody UpdateInvoiceRequest request) {
        try {
            UUID businessId = securityUtils.getCurrentUserBusinessId();
            logger.info("Updating invoice {} for business: {}", id, businessId);
            
            InvoiceResponse invoice = invoiceUseCase.updateInvoice(id, businessId, request);
            return successResponse("Invoice updated successfully", invoice);
            
        } catch (Exception e) {
            logger.error("Failed to update invoice {}", id, e);
            return errorResponse("Failed to update invoice: " + e.getMessage());
        }
    }
    
    @DeleteMapping("/{id}")
    @Operation(summary = "Delete invoice", description = "Delete an invoice")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<Void>> deleteInvoice(
            @Parameter(description = "Invoice ID") @PathVariable UUID id) {
        try {
            UUID businessId = securityUtils.getCurrentUserBusinessId();
            logger.info("Deleting invoice {} for business: {}", id, businessId);
            
            invoiceUseCase.deleteInvoice(id, businessId);
            return successResponse("Invoice deleted successfully", null);
            
        } catch (Exception e) {
            logger.error("Failed to delete invoice {}", id, e);
            return errorResponse("Failed to delete invoice: " + e.getMessage());
        }
    }
    
    @PutMapping("/{id}/archive")
    @Operation(summary = "Archive invoice", description = "Archive an invoice")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<Void>> archiveInvoice(
            @Parameter(description = "Invoice ID") @PathVariable UUID id) {
        try {
            UUID businessId = securityUtils.getCurrentUserBusinessId();
            logger.info("Archiving invoice {} for business: {}", id, businessId);
            
            invoiceUseCase.archiveInvoice(id, businessId);
            return successResponse("Invoice archived successfully", null);
            
        } catch (Exception e) {
            logger.error("Failed to archive invoice {}", id, e);
            return errorResponse("Failed to archive invoice: " + e.getMessage());
        }
    }
    
    @PutMapping("/{id}/mark-sent")
    @Operation(summary = "Mark invoice as sent", description = "Mark invoice as sent")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<InvoiceResponse>> markAsSent(
            @Parameter(description = "Invoice ID") @PathVariable UUID id) {
        try {
            UUID businessId = securityUtils.getCurrentUserBusinessId();
            logger.info("Marking invoice {} as sent for business: {}", id, businessId);
            
            InvoiceResponse invoice = invoiceUseCase.markAsSent(id, businessId);
            return successResponse("Invoice marked as sent successfully", invoice);
            
        } catch (Exception e) {
            logger.error("Failed to mark invoice {} as sent", id, e);
            return errorResponse("Failed to mark invoice as sent: " + e.getMessage());
        }
    }
    
    @PutMapping("/{id}/mark-paid")
    @Operation(summary = "Mark invoice as paid", description = "Mark invoice as paid")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<InvoiceResponse>> markAsPaid(
            @Parameter(description = "Invoice ID") @PathVariable UUID id) {
        try {
            UUID businessId = securityUtils.getCurrentUserBusinessId();
            logger.info("Marking invoice {} as paid for business: {}", id, businessId);
            
            InvoiceResponse invoice = invoiceUseCase.markAsPaid(id, businessId);
            return successResponse("Invoice marked as paid successfully", invoice);
            
        } catch (Exception e) {
            logger.error("Failed to mark invoice {} as paid", id, e);
            return errorResponse("Failed to mark invoice as paid: " + e.getMessage());
        }
    }
    
    @PutMapping("/{id}/mark-cancelled")
    @Operation(summary = "Mark invoice as cancelled", description = "Mark invoice as cancelled")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<InvoiceResponse>> markAsCancelled(
            @Parameter(description = "Invoice ID") @PathVariable UUID id) {
        try {
            UUID businessId = securityUtils.getCurrentUserBusinessId();
            logger.info("Marking invoice {} as cancelled for business: {}", id, businessId);
            
            InvoiceResponse invoice = invoiceUseCase.markAsCancelled(id, businessId);
            return successResponse("Invoice marked as cancelled successfully", invoice);
            
        } catch (Exception e) {
            logger.error("Failed to mark invoice {} as cancelled", id, e);
            return errorResponse("Failed to mark invoice as cancelled: " + e.getMessage());
        }
    }
    
    // Invoice Items endpoints
    
    @PostMapping("/{id}/items")
    @Operation(summary = "Add invoice item", description = "Add an item to an invoice")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<InvoiceResponse>> addInvoiceItem(
            @Parameter(description = "Invoice ID") @PathVariable UUID id,
            @Valid @RequestBody CreateInvoiceItemRequest request) {
        try {
            UUID businessId = securityUtils.getCurrentUserBusinessId();
            logger.info("Adding item to invoice {} for business: {}", id, businessId);
            
            InvoiceResponse invoice = invoiceUseCase.addInvoiceItem(id, businessId, request);
            return successResponse("Invoice item added successfully", invoice);
            
        } catch (Exception e) {
            logger.error("Failed to add item to invoice {}", id, e);
            return errorResponse("Failed to add invoice item: " + e.getMessage());
        }
    }
    
    @PutMapping("/{id}/items/{itemId}")
    @Operation(summary = "Update invoice item", description = "Update an invoice item")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<InvoiceResponse>> updateInvoiceItem(
            @Parameter(description = "Invoice ID") @PathVariable UUID id,
            @Parameter(description = "Item ID") @PathVariable UUID itemId,
            @Valid @RequestBody UpdateInvoiceItemRequest request) {
        try {
            UUID businessId = securityUtils.getCurrentUserBusinessId();
            logger.info("Updating item {} in invoice {} for business: {}", itemId, id, businessId);
            
            InvoiceResponse invoice = invoiceUseCase.updateInvoiceItem(id, businessId, itemId, request);
            return successResponse("Invoice item updated successfully", invoice);
            
        } catch (Exception e) {
            logger.error("Failed to update item {} in invoice {}", itemId, id, e);
            return errorResponse("Failed to update invoice item: " + e.getMessage());
        }
    }
    
    @DeleteMapping("/{id}/items/{itemId}")
    @Operation(summary = "Remove invoice item", description = "Remove an item from an invoice")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<InvoiceResponse>> removeInvoiceItem(
            @Parameter(description = "Invoice ID") @PathVariable UUID id,
            @Parameter(description = "Item ID") @PathVariable UUID itemId) {
        try {
            UUID businessId = securityUtils.getCurrentUserBusinessId();
            logger.info("Removing item {} from invoice {} for business: {}", itemId, id, businessId);
            
            InvoiceResponse invoice = invoiceUseCase.removeInvoiceItem(id, businessId, itemId);
            return successResponse("Invoice item removed successfully", invoice);
            
        } catch (Exception e) {
            logger.error("Failed to remove item {} from invoice {}", itemId, id, e);
            return errorResponse("Failed to remove invoice item: " + e.getMessage());
        }
    }
    
    // Payment endpoints
    
    @PostMapping("/{id}/payments")
    @Operation(summary = "Add payment", description = "Add a payment to an invoice")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<InvoiceResponse>> addPayment(
            @Parameter(description = "Invoice ID") @PathVariable UUID id,
            @Valid @RequestBody CreatePaymentRequest request) {
        try {
            UUID businessId = securityUtils.getCurrentUserBusinessId();
            logger.info("Adding payment to invoice {} for business: {}", id, businessId);
            
            InvoiceResponse invoice = invoiceUseCase.addPayment(id, businessId, request);
            return successResponse("Payment added successfully", invoice);
            
        } catch (Exception e) {
            logger.error("Failed to add payment to invoice {}", id, e);
            return errorResponse("Failed to add payment: " + e.getMessage());
        }
    }
    
    @PutMapping("/{id}/payments/{paymentId}")
    @Operation(summary = "Update payment", description = "Update a payment")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<InvoiceResponse>> updatePayment(
            @Parameter(description = "Invoice ID") @PathVariable UUID id,
            @Parameter(description = "Payment ID") @PathVariable UUID paymentId,
            @Valid @RequestBody UpdatePaymentRequest request) {
        try {
            UUID businessId = securityUtils.getCurrentUserBusinessId();
            logger.info("Updating payment {} in invoice {} for business: {}", paymentId, id, businessId);
            
            InvoiceResponse invoice = invoiceUseCase.updatePayment(id, businessId, paymentId, request);
            return successResponse("Payment updated successfully", invoice);
            
        } catch (Exception e) {
            logger.error("Failed to update payment {} in invoice {}", paymentId, id, e);
            return errorResponse("Failed to update payment: " + e.getMessage());
        }
    }
    
    @DeleteMapping("/{id}/payments/{paymentId}")
    @Operation(summary = "Remove payment", description = "Remove a payment from an invoice")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<InvoiceResponse>> removePayment(
            @Parameter(description = "Invoice ID") @PathVariable UUID id,
            @Parameter(description = "Payment ID") @PathVariable UUID paymentId) {
        try {
            UUID businessId = securityUtils.getCurrentUserBusinessId();
            logger.info("Removing payment {} from invoice {} for business: {}", paymentId, id, businessId);
            
            InvoiceResponse invoice = invoiceUseCase.removePayment(id, businessId, paymentId);
            return successResponse("Payment removed successfully", invoice);
            
        } catch (Exception e) {
            logger.error("Failed to remove payment {} from invoice {}", paymentId, id, e);
            return errorResponse("Failed to remove payment: " + e.getMessage());
        }
    }
    
    @GetMapping("/{id}/payments")
    @Operation(summary = "Get invoice payments", description = "Get all payments for an invoice")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<List<PaymentResponse>>> getInvoicePayments(
            @Parameter(description = "Invoice ID") @PathVariable UUID id) {
        try {
            UUID businessId = securityUtils.getCurrentUserBusinessId();
            logger.info("Getting payments for invoice {} for business: {}", id, businessId);
            
            List<PaymentResponse> payments = invoiceUseCase.getInvoicePayments(id, businessId);
            return successResponse("Payments retrieved successfully", payments);
            
        } catch (Exception e) {
            logger.error("Failed to get payments for invoice {}", id, e);
            return errorResponse("Failed to retrieve payments: " + e.getMessage());
        }
    }
    
    // Statistics and reporting endpoints
    
    @GetMapping("/stats")
    @Operation(summary = "Get invoice statistics", description = "Get invoice statistics for the current business")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<InvoiceStatsResponse>> getInvoiceStats() {
        try {
            UUID businessId = securityUtils.getCurrentUserBusinessId();
            logger.info("Getting invoice stats for business: {}", businessId);
            
            InvoiceStatsResponse stats = invoiceUseCase.getInvoiceStats(businessId);
            return successResponse("Invoice statistics retrieved successfully", stats);
            
        } catch (Exception e) {
            logger.error("Failed to get invoice stats", e);
            return errorResponse("Failed to retrieve invoice statistics: " + e.getMessage());
        }
    }
    
    @GetMapping("/enterprise/{enterpriseId}/stats")
    @Operation(summary = "Get invoice statistics for enterprise", description = "Get invoice statistics for a specific enterprise (superadmin only)")
    @PreAuthorize("hasRole('SUPERADMIN')")
    public ResponseEntity<ApiResponse<InvoiceStatsResponse>> getInvoiceStatsByEnterprise(
            @Parameter(description = "Enterprise ID") @PathVariable String enterpriseId) {
        try {
            UUID businessId;
            
            // Handle special case for default-enterprise
            if ("default-enterprise".equals(enterpriseId)) {
                businessId = UUID.fromString("00000000-0000-0000-0000-000000000001");
            } else {
                businessId = UUID.fromString(enterpriseId);
            }
            
            logger.info("Getting invoice stats for enterprise: {} (businessId: {})", enterpriseId, businessId);
            
            InvoiceStatsResponse stats = invoiceUseCase.getInvoiceStats(businessId);
            return successResponse("Invoice statistics retrieved successfully for enterprise", stats);
            
        } catch (IllegalArgumentException e) {
            return errorResponse("Invalid enterprise ID format");
        } catch (Exception e) {
            logger.error("Failed to get invoice stats for enterprise: {}", enterpriseId, e);
            return errorResponse("Failed to retrieve invoice statistics for enterprise: " + e.getMessage());
        }
    }
    
    @GetMapping("/overdue")
    @Operation(summary = "Get overdue invoices", description = "Get all overdue invoices")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<List<InvoiceResponse>>> getOverdueInvoices() {
        try {
            UUID businessId = securityUtils.getCurrentUserBusinessId();
            logger.info("Getting overdue invoices for business: {}", businessId);
            
            List<InvoiceResponse> overdueInvoices = invoiceUseCase.getOverdueInvoices(businessId);
            return successResponse("Overdue invoices retrieved successfully", overdueInvoices);
            
        } catch (Exception e) {
            logger.error("Failed to get overdue invoices", e);
            return errorResponse("Failed to retrieve overdue invoices: " + e.getMessage());
        }
    }
    
    @GetMapping("/due-soon")
    @Operation(summary = "Get invoices due soon", description = "Get invoices due within specified days")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<List<InvoiceResponse>>> getInvoicesDueSoon(
            @Parameter(description = "Number of days ahead") @RequestParam(defaultValue = "7") int daysAhead) {
        try {
            UUID businessId = securityUtils.getCurrentUserBusinessId();
            logger.info("Getting invoices due within {} days for business: {}", daysAhead, businessId);
            
            List<InvoiceResponse> dueSoonInvoices = invoiceUseCase.getInvoicesDueSoon(businessId, daysAhead);
            return successResponse("Invoices due soon retrieved successfully", dueSoonInvoices);
            
        } catch (Exception e) {
            logger.error("Failed to get invoices due soon", e);
            return errorResponse("Failed to retrieve invoices due soon: " + e.getMessage());
        }
    }
    
    // Export endpoints
    
    @PostMapping("/export")
    @Operation(summary = "Export invoices", description = "Export invoices in various formats (CSV, Excel, PDF)")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<byte[]> exportInvoices(@Valid @RequestBody InvoiceExportOptions options) {
        try {
            UUID businessId = securityUtils.getCurrentUserBusinessId();
            logger.info("Exporting invoices for business: {} in {} format", businessId, options.getFormat());
            
            byte[] exportData = invoiceExportService.exportInvoices(businessId, options);
            
            // Set appropriate headers based on format
            HttpHeaders headers = new HttpHeaders();
            String filename = options.getFilename() != null ? options.getFilename() : 
                "invoices_" + java.time.LocalDate.now() + "." + options.getFormat();
            
            switch (options.getFormat().toLowerCase()) {
                case "csv" -> {
                    headers.setContentType(MediaType.parseMediaType("text/csv"));
                    headers.setContentDispositionFormData("attachment", filename);
                }
                case "excel" -> {
                    headers.setContentType(MediaType.parseMediaType("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"));
                    headers.setContentDispositionFormData("attachment", filename);
                }
                case "pdf" -> {
                    headers.setContentType(MediaType.APPLICATION_PDF);
                    headers.setContentDispositionFormData("attachment", filename);
                }
                default -> {
                    headers.setContentType(MediaType.APPLICATION_OCTET_STREAM);
                    headers.setContentDispositionFormData("attachment", filename);
                }
            }
            
            return ResponseEntity.ok()
                .headers(headers)
                .body(exportData);
            
        } catch (Exception e) {
            logger.error("Failed to export invoices", e);
            return ResponseEntity.internalServerError().build();
        }
    }
    
    // Bulk operation endpoints
    
    @PostMapping("/bulk")
    @Operation(summary = "Bulk operations", description = "Perform bulk operations on multiple invoices")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<InvoiceBulkService.BulkOperationResult>> bulkOperation(
            @Valid @RequestBody BulkInvoiceOperation operation) {
        try {
            UUID businessId = securityUtils.getCurrentUserBusinessId();
            logger.info("Performing bulk operation '{}' on {} invoices for business: {}", 
                       operation.getOperation(), operation.getInvoiceIds().size(), businessId);
            
            InvoiceBulkService.BulkOperationResult result = invoiceBulkService.executeBulkOperation(businessId, operation);
            return successResponse("Bulk operation completed", result);
            
        } catch (Exception e) {
            logger.error("Failed to perform bulk operation", e);
            return errorResponse("Failed to perform bulk operation: " + e.getMessage());
        }
    }
    
    @PostMapping("/bulk/mark-sent")
    @Operation(summary = "Bulk mark as sent", description = "Mark multiple invoices as sent")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<InvoiceBulkService.BulkOperationResult>> bulkMarkAsSent(
            @RequestBody List<UUID> invoiceIds) {
        try {
            UUID businessId = securityUtils.getCurrentUserBusinessId();
            logger.info("Bulk marking {} invoices as sent for business: {}", invoiceIds.size(), businessId);
            
            BulkInvoiceOperation operation = new BulkInvoiceOperation("mark_as_sent", invoiceIds);
            InvoiceBulkService.BulkOperationResult result = invoiceBulkService.executeBulkOperation(businessId, operation);
            return successResponse("Bulk mark as sent completed", result);
            
        } catch (Exception e) {
            logger.error("Failed to bulk mark invoices as sent", e);
            return errorResponse("Failed to bulk mark invoices as sent: " + e.getMessage());
        }
    }
    
    @PostMapping("/bulk/mark-paid")
    @Operation(summary = "Bulk mark as paid", description = "Mark multiple invoices as paid")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<InvoiceBulkService.BulkOperationResult>> bulkMarkAsPaid(
            @RequestBody List<UUID> invoiceIds) {
        try {
            UUID businessId = securityUtils.getCurrentUserBusinessId();
            logger.info("Bulk marking {} invoices as paid for business: {}", invoiceIds.size(), businessId);
            
            BulkInvoiceOperation operation = new BulkInvoiceOperation("mark_as_paid", invoiceIds);
            InvoiceBulkService.BulkOperationResult result = invoiceBulkService.executeBulkOperation(businessId, operation);
            return successResponse("Bulk mark as paid completed", result);
            
        } catch (Exception e) {
            logger.error("Failed to bulk mark invoices as paid", e);
            return errorResponse("Failed to bulk mark invoices as paid: " + e.getMessage());
        }
    }
    
    @PostMapping("/bulk/archive")
    @Operation(summary = "Bulk archive", description = "Archive multiple invoices")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<InvoiceBulkService.BulkOperationResult>> bulkArchive(
            @RequestBody List<UUID> invoiceIds) {
        try {
            UUID businessId = securityUtils.getCurrentUserBusinessId();
            logger.info("Bulk archiving {} invoices for business: {}", invoiceIds.size(), businessId);
            
            BulkInvoiceOperation operation = new BulkInvoiceOperation("archive", invoiceIds);
            InvoiceBulkService.BulkOperationResult result = invoiceBulkService.executeBulkOperation(businessId, operation);
            return successResponse("Bulk archive completed", result);
            
        } catch (Exception e) {
            logger.error("Failed to bulk archive invoices", e);
            return errorResponse("Failed to bulk archive invoices: " + e.getMessage());
        }
    }
    
    @PostMapping("/bulk/delete")
    @Operation(summary = "Bulk delete", description = "Delete multiple invoices")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<InvoiceBulkService.BulkOperationResult>> bulkDelete(
            @RequestBody List<UUID> invoiceIds) {
        try {
            UUID businessId = securityUtils.getCurrentUserBusinessId();
            logger.info("Bulk deleting {} invoices for business: {}", invoiceIds.size(), businessId);
            
            BulkInvoiceOperation operation = new BulkInvoiceOperation("delete", invoiceIds);
            InvoiceBulkService.BulkOperationResult result = invoiceBulkService.executeBulkOperation(businessId, operation);
            return successResponse("Bulk delete completed", result);
            
        } catch (Exception e) {
            logger.error("Failed to bulk delete invoices", e);
            return errorResponse("Failed to bulk delete invoices: " + e.getMessage());
        }
    }
}
