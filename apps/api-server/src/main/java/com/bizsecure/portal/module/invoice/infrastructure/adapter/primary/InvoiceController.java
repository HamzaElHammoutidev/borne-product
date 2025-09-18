package com.bizsecure.portal.module.invoice.infrastructure.adapter.primary;

import com.bizsecure.portal.common.ApiResponse;
import com.bizsecure.portal.common.BaseController;
import com.bizsecure.portal.module.invoice.application.dto.*;
import com.bizsecure.portal.module.invoice.application.port.primary.InvoiceUseCase;
import com.bizsecure.portal.module.invoice.domain.valueobject.InvoiceStatus;
import com.bizsecure.portal.security.SecurityUtils;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/invoices")
@Tag(name = "Invoices", description = "Invoice management endpoints")
public class InvoiceController extends BaseController {
    
    private static final Logger logger = LoggerFactory.getLogger(InvoiceController.class);
    
    private final InvoiceUseCase invoiceUseCase;
    private final SecurityUtils securityUtils;
    
    public InvoiceController(InvoiceUseCase invoiceUseCase, SecurityUtils securityUtils) {
        this.invoiceUseCase = invoiceUseCase;
        this.securityUtils = securityUtils;
    }
    
    @GetMapping("/health")
    @Operation(summary = "Health check", description = "Check if invoice service is running")
    public ResponseEntity<ApiResponse<String>> health() {
        return successResponse("Invoice service is healthy", "OK");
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
    @Operation(summary = "Get all invoices", description = "Get all invoices for the current business")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<List<InvoiceResponse>>> getAllInvoices(
            @Parameter(description = "Invoice status filter") @RequestParam(required = false) String status,
            @Parameter(description = "Client ID filter") @RequestParam(required = false) UUID clientId) {
        try {
            UUID businessId = securityUtils.getCurrentUserBusinessId();
            logger.info("Getting invoices for business: {} with filters - status: {}, clientId: {}", 
                       businessId, status, clientId);
            
            List<InvoiceResponse> invoices;
            if (status != null) {
                InvoiceStatus invoiceStatus = InvoiceStatus.fromCode(status);
                invoices = invoiceUseCase.getInvoicesByStatus(businessId, invoiceStatus);
            } else if (clientId != null) {
                invoices = invoiceUseCase.getInvoicesByClient(businessId, clientId);
            } else {
                invoices = invoiceUseCase.getAllInvoices(businessId);
            }
            
            return successResponse("Invoices retrieved successfully", invoices);
            
        } catch (Exception e) {
            logger.error("Failed to get invoices", e);
            return errorResponse("Failed to retrieve invoices: " + e.getMessage());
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
}
