package com.bizsecure.portal.module.invoice.application.service;

import com.bizsecure.portal.module.invoice.domain.entity.Invoice;
import com.bizsecure.portal.module.invoice.domain.valueobject.InvoiceStatus;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

/**
 * Service for managing invoice status transitions and business rules
 */
@Service
public class InvoiceStatusService {
    
    private static final Logger logger = LoggerFactory.getLogger(InvoiceStatusService.class);
    
    /**
     * Update invoice status with proper validation and business rules
     */
    public void updateInvoiceStatus(Invoice invoice, InvoiceStatus newStatus, UUID userId) {
        logger.info("Updating invoice {} status from {} to {}", 
                   invoice.getId(), invoice.getStatus(), newStatus);
        
        // Validate status transition
        if (!invoice.getStatus().canTransitionTo(newStatus)) {
            throw new IllegalStateException(
                String.format("Cannot transition invoice from %s to %s", 
                            invoice.getStatus(), newStatus));
        }
        
        // Apply business rules based on new status
        applyStatusBusinessRules(invoice, newStatus, userId);
        
        // Update status and tracking fields
        invoice.setStatus(newStatus);
        invoice.setStatusChangedAt(LocalDateTime.now());
        invoice.setStatusChangedBy(userId);
        invoice.setUpdatedAt(LocalDateTime.now());
        
        logger.info("Successfully updated invoice {} status to {}", 
                   invoice.getId(), newStatus);
    }
    
    /**
     * Mark invoice as sent
     */
    public void markAsSent(Invoice invoice, UUID userId) {
        updateInvoiceStatus(invoice, InvoiceStatus.SENT, userId);
    }
    
    /**
     * Mark invoice as paid
     */
    public void markAsPaid(Invoice invoice, UUID userId) {
        updateInvoiceStatus(invoice, InvoiceStatus.PAID, userId);
    }
    
    /**
     * Mark invoice as cancelled
     */
    public void markAsCancelled(Invoice invoice, UUID userId) {
        updateInvoiceStatus(invoice, InvoiceStatus.CANCELLED, userId);
    }
    
    /**
     * Mark invoice as archived (only if paid)
     */
    public void markAsArchived(Invoice invoice, UUID userId) {
        if (invoice.getStatus() != InvoiceStatus.PAID) {
            throw new IllegalStateException("Only paid invoices can be archived");
        }
        updateInvoiceStatus(invoice, InvoiceStatus.ARCHIVED, userId);
    }
    
    /**
     * Create credit note (avoir) from invoice
     */
    public void createCreditNote(Invoice invoice, UUID userId) {
        if (invoice.getStatus() != InvoiceStatus.PAID) {
            throw new IllegalStateException("Only paid invoices can have credit notes");
        }
        updateInvoiceStatus(invoice, InvoiceStatus.CREDIT_NOTE, userId);
    }
    
    /**
     * Check if invoice is overdue and update status accordingly
     */
    public void checkAndUpdateOverdueStatus(Invoice invoice) {
        if (isOverdue(invoice) && 
            (invoice.getStatus() == InvoiceStatus.SENT || 
             invoice.getStatus() == InvoiceStatus.PARTIALLY_PAID)) {
            
            logger.info("Invoice {} is overdue, updating status", invoice.getId());
            invoice.setStatus(InvoiceStatus.OVERDUE);
            invoice.setStatusChangedAt(LocalDateTime.now());
            invoice.setUpdatedAt(LocalDateTime.now());
        }
    }
    
    /**
     * Update status based on payment amount
     */
    public void updateStatusBasedOnPayments(Invoice invoice) {
        if (invoice.getStatus() == InvoiceStatus.SENT || 
            invoice.getStatus() == InvoiceStatus.OVERDUE || 
            invoice.getStatus() == InvoiceStatus.PARTIALLY_PAID) {
            
            if (invoice.isFullyPaid()) {
                updateInvoiceStatus(invoice, InvoiceStatus.PAID, invoice.getStatusChangedBy());
            } else if (invoice.isPartiallyPaid()) {
                updateInvoiceStatus(invoice, InvoiceStatus.PARTIALLY_PAID, invoice.getStatusChangedBy());
            } else if (isOverdue(invoice)) {
                updateInvoiceStatus(invoice, InvoiceStatus.OVERDUE, invoice.getStatusChangedBy());
            }
        }
    }
    
    /**
     * Check if invoice is overdue
     */
    public boolean isOverdue(Invoice invoice) {
        return invoice.getDueDate() != null && 
               invoice.getDueDate().isBefore(LocalDate.now()) && 
               !invoice.isFullyPaid();
    }
    
    /**
     * Get days overdue for an invoice
     */
    public int getDaysOverdue(Invoice invoice) {
        if (!isOverdue(invoice)) {
            return 0;
        }
        return (int) (LocalDate.now().toEpochDay() - invoice.getDueDate().toEpochDay());
    }
    
    /**
     * Get invoices that are overdue
     */
    public List<Invoice> getOverdueInvoices(List<Invoice> invoices) {
        return invoices.stream()
                .filter(this::isOverdue)
                .toList();
    }
    
    /**
     * Get invoices due soon (within specified days)
     */
    public List<Invoice> getInvoicesDueSoon(List<Invoice> invoices, int daysAhead) {
        LocalDate threshold = LocalDate.now().plusDays(daysAhead);
        
        return invoices.stream()
                .filter(invoice -> invoice.getDueDate() != null)
                .filter(invoice -> invoice.getDueDate().isBefore(threshold))
                .filter(invoice -> !invoice.isFullyPaid())
                .filter(invoice -> invoice.getStatus() == InvoiceStatus.SENT || 
                                 invoice.getStatus() == InvoiceStatus.PARTIALLY_PAID)
                .toList();
    }
    
    /**
     * Apply business rules when status changes
     */
    private void applyStatusBusinessRules(Invoice invoice, InvoiceStatus newStatus, UUID userId) {
        switch (newStatus) {
            case SENT:
                // When sent, ensure due date is set if not already set
                if (invoice.getDueDate() == null) {
                    // Default to 30 days from issue date
                    invoice.setDueDate(invoice.getIssueDate().plusDays(30));
                }
                break;
                
            case PAID:
                // When paid, update last payment date
                invoice.setLastPaymentDate(LocalDate.now());
                break;
                
            case CANCELLED:
                // When cancelled, ensure no payments exist or handle accordingly
                if (invoice.isPartiallyPaid()) {
                    logger.warn("Cancelling invoice {} that has partial payments", invoice.getId());
                }
                break;
                
            case CREDIT_NOTE:
                // When creating credit note, ensure invoice was paid
                if (!invoice.isFullyPaid()) {
                    throw new IllegalStateException("Cannot create credit note for unpaid invoice");
                }
                break;
                
            default:
                // No specific business rules for other statuses
                break;
        }
    }
    
    /**
     * Validate if status change is allowed for current user role
     */
    public boolean canUserChangeStatus(InvoiceStatus currentStatus, InvoiceStatus newStatus, String userRole) {
        // Super admin can change any status
        if ("superadmin".equals(userRole)) {
            return true;
        }
        
        // Regular admin can change most statuses except some final ones
        if ("admin".equals(userRole)) {
            return !newStatus.isFinal() || newStatus == InvoiceStatus.ARCHIVED;
        }
        
        // Regular users have limited status change permissions
        if ("user".equals(userRole)) {
            return newStatus == InvoiceStatus.SENT || newStatus == InvoiceStatus.PAID;
        }
        
        return false;
    }
}
