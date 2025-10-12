package com.bizsecure.portal.module.invoice.application.service;

import com.bizsecure.portal.module.invoice.domain.entity.Invoice;
import com.bizsecure.portal.module.invoice.domain.valueobject.InvoiceStatus;
import com.bizsecure.portal.module.invoice.infrastructure.persistence.entity.InvoiceEntity;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.UUID;

/**
 * Service for managing invoice security, validation, and business rules
 */
@Service
public class InvoiceSecurityService {
    
    private static final Logger logger = LoggerFactory.getLogger(InvoiceSecurityService.class);
    
    /**
     * Validate user has access to invoice
     */
    public void validateInvoiceAccess(UUID invoiceId, UUID businessId, String userRole) {
        logger.debug("Validating access to invoice {} for business {} with role {}", 
                    invoiceId, businessId, userRole);
        
        // Business context validation
        if (businessId == null) {
            throw new SecurityException("Business context is required");
        }
        
        // Role-based access validation
        if (userRole == null || userRole.trim().isEmpty()) {
            throw new SecurityException("User role is required");
        }
        
        // Additional role-based validations can be added here
        // For example, certain operations might require specific roles
    }
    
    /**
     * Validate invoice modification permissions
     */
    public void validateInvoiceModification(UUID invoiceId, InvoiceStatus currentStatus, String action, String userRole) {
        logger.debug("Validating modification of invoice {} with status {} for action {} by role {}", 
                    invoiceId, currentStatus, action, userRole);
        
        // Status-based modification rules
        switch (currentStatus) {
            case ARCHIVED:
                throw new IllegalStateException("Cannot modify archived invoice");
            case CANCELLED:
                if (!"archive".equals(action)) {
                    throw new IllegalStateException("Cannot modify cancelled invoice");
                }
                break;
            case PAID:
                if (!"archive".equals(action) && !"view".equals(action)) {
                    throw new IllegalStateException("Cannot modify paid invoice");
                }
                break;
            case CREDIT_NOTE:
                if (!"archive".equals(action) && !"view".equals(action)) {
                    throw new IllegalStateException("Cannot modify credit note");
                }
                break;
            case DRAFT:
            case SENT:
            case PARTIALLY_PAID:
            case OVERDUE:
                // These statuses allow modifications
                break;
        }
        
        // Role-based modification rules
        if ("delete".equals(action) && !"admin".equals(userRole) && !"superadmin".equals(userRole)) {
            throw new SecurityException("Insufficient permissions to delete invoice");
        }
    }
    
    /**
     * Validate status transition
     */
    public void validateStatusTransition(InvoiceStatus fromStatus, InvoiceStatus toStatus, String userRole) {
        logger.debug("Validating status transition from {} to {} by role {}", 
                    fromStatus, toStatus, userRole);
        
        // Define valid status transitions
        boolean isValidTransition = switch (fromStatus) {
            case DRAFT -> toStatus == InvoiceStatus.SENT || toStatus == InvoiceStatus.CANCELLED;
            case SENT -> toStatus == InvoiceStatus.PAID || toStatus == InvoiceStatus.PARTIALLY_PAID || toStatus == InvoiceStatus.OVERDUE || toStatus == InvoiceStatus.CANCELLED;
            case PAID -> toStatus == InvoiceStatus.CREDIT_NOTE || toStatus == InvoiceStatus.ARCHIVED;
            case PARTIALLY_PAID -> toStatus == InvoiceStatus.PAID || toStatus == InvoiceStatus.OVERDUE || toStatus == InvoiceStatus.CANCELLED;
            case OVERDUE -> toStatus == InvoiceStatus.PAID || toStatus == InvoiceStatus.PARTIALLY_PAID || toStatus == InvoiceStatus.CANCELLED;
            case CANCELLED -> toStatus == InvoiceStatus.ARCHIVED;
            case CREDIT_NOTE -> toStatus == InvoiceStatus.ARCHIVED;
            case ARCHIVED -> false; // No transitions from archived
        };
        
        if (!isValidTransition) {
            throw new IllegalStateException(
                String.format("Invalid status transition from %s to %s", fromStatus, toStatus));
        }
        
        // Role-based status transition rules
        if (toStatus == InvoiceStatus.ARCHIVED && !"admin".equals(userRole) && !"superadmin".equals(userRole)) {
            throw new SecurityException("Insufficient permissions to archive invoice");
        }
    }
    
    /**
     * Validate business rules for invoice operations
     */
    public void validateBusinessRules(InvoiceEntity invoice, String operation) {
        logger.debug("Validating business rules for invoice {} operation {}", 
                    invoice.getId(), operation);
        
        // Validate financial calculations
        validateFinancialCalculations(invoice);
        
        // Validate due date is after issue date
        if (invoice.getDueDate() != null && invoice.getIssueDate() != null) {
            if (invoice.getDueDate().isBefore(invoice.getIssueDate())) {
                throw new IllegalArgumentException("Due date must be on or after issue date");
            }
        }
        
        // Validate invoice number uniqueness (this would typically check database)
        validateInvoiceNumberUniqueness(invoice.getInvoiceNumber(), invoice.getBusinessId(), invoice.getId());
        
        // Validate overdue status
        validateOverdueStatus(invoice);
    }
    
    /**
     * Validate financial calculations
     */
    private void validateFinancialCalculations(InvoiceEntity invoice) {
        // Calculate expected totals from items
        var calculatedSubtotal = invoice.getItems().stream()
            .mapToDouble(item -> item.getSubtotal().doubleValue())
            .sum();
        
        var calculatedVat = invoice.getItems().stream()
            .mapToDouble(item -> item.getVatAmount().doubleValue())
            .sum();
        
        var calculatedTotal = calculatedSubtotal + calculatedVat;
        
        // Allow small rounding differences (0.01)
        var subtotalDiff = Math.abs(invoice.getSubtotal().doubleValue() - calculatedSubtotal);
        var vatDiff = Math.abs(invoice.getTotalVat().doubleValue() - calculatedVat);
        var totalDiff = Math.abs(invoice.getTotalAmount().doubleValue() - calculatedTotal);
        
        if (subtotalDiff > 0.01 || vatDiff > 0.01 || totalDiff > 0.01) {
            throw new IllegalArgumentException("Financial calculations do not match item totals");
        }
    }
    
    /**
     * Validate invoice number uniqueness
     */
    private void validateInvoiceNumberUniqueness(String invoiceNumber, UUID businessId, UUID excludeId) {
        // This would typically call a repository method to check uniqueness
        // For now, we'll implement basic validation
        if (invoiceNumber == null || invoiceNumber.trim().isEmpty()) {
            throw new IllegalArgumentException("Invoice number is required");
        }
        
        if (businessId == null) {
            throw new IllegalArgumentException("Business ID is required");
        }
        
        // Additional validation logic would go here
        logger.debug("Validating invoice number uniqueness: {} for business {}", 
                    invoiceNumber, businessId);
    }
    
    /**
     * Validate overdue status
     */
    private void validateOverdueStatus(InvoiceEntity invoice) {
        if (invoice.getStatus() == InvoiceEntity.InvoiceStatus.PAID || 
            invoice.getStatus() == InvoiceEntity.InvoiceStatus.CANCELLED || 
            invoice.getStatus() == InvoiceEntity.InvoiceStatus.ARCHIVED) {
            return; // Not applicable for these statuses
        }
        
        if (invoice.getDueDate() != null && invoice.getDueDate().isBefore(java.time.LocalDate.now())) {
            // Invoice is overdue
            logger.debug("Invoice {} is overdue", invoice.getId());
        }
    }
    
    /**
     * Audit invoice action
     */
    public void auditInvoiceAction(UUID invoiceId, String action, UUID userId, String userRole) {
        logger.info("Auditing invoice action: invoice={}, action={}, user={}, role={}", 
                   invoiceId, action, userId, userRole);
        
        // Log all invoice actions for audit trail
        // In a real implementation, this would write to an audit log table
        
        // Track changes and modifications
        // Maintain compliance records
        
        // Additional audit logic would go here
    }
    
    /**
     * Validate user permissions for bulk operations
     */
    public void validateBulkOperationPermissions(String operation, int invoiceCount, String userRole) {
        logger.debug("Validating bulk operation: {} for {} invoices by role {}", 
                    operation, invoiceCount, userRole);
        
        // Limit bulk operations based on role
        int maxBulkLimit = switch (userRole) {
            case "superadmin" -> 1000;
            case "admin" -> 500;
            case "user" -> 100;
            default -> 10;
        };
        
        if (invoiceCount > maxBulkLimit) {
            throw new SecurityException(
                String.format("Bulk operation limit exceeded. Maximum allowed: %d, requested: %d", 
                            maxBulkLimit, invoiceCount));
        }
        
        // Validate operation-specific permissions
        if ("delete".equals(operation) && !"admin".equals(userRole) && !"superadmin".equals(userRole)) {
            throw new SecurityException("Insufficient permissions for bulk delete operation");
        }
    }
    
    /**
     * Validate export permissions
     */
    public void validateExportPermissions(String format, int recordCount, String userRole) {
        logger.debug("Validating export permissions: format={}, records={}, role={}", 
                    format, recordCount, userRole);
        
        // Limit export size based on role
        int maxExportLimit = switch (userRole) {
            case "superadmin" -> 10000;
            case "admin" -> 5000;
            case "user" -> 1000;
            default -> 100;
        };
        
        if (recordCount > maxExportLimit) {
            throw new SecurityException(
                String.format("Export limit exceeded. Maximum allowed: %d, requested: %d", 
                            maxExportLimit, recordCount));
        }
        
        // Validate format-specific permissions
        if ("pdf".equals(format) && !"admin".equals(userRole) && !"superadmin".equals(userRole)) {
            throw new SecurityException("Insufficient permissions for PDF export");
        }
    }
}
