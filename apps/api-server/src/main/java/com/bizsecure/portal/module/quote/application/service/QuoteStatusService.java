package com.bizsecure.portal.module.quote.application.service;

import com.bizsecure.portal.module.quote.domain.entity.Quote;
import com.bizsecure.portal.module.quote.domain.entity.Quote.QuoteStatus;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

/**
 * Quote Status Service
 * Enterprise-grade status transition management with validation
 * 
 * Responsibilities:
 * - Validate state transitions
 * - Apply business rules for status changes
 * - Track audit information
 * - Emit domain events (future enhancement)
 * 
 * @author BizSecure Engineering Team
 * @version 1.0
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class QuoteStatusService {
    
    /**
     * Update quote status with validation
     * Enforces state machine rules and tracks audit information
     * 
     * @param quote The quote to update
     * @param newStatus The target status
     * @param userId The user making the change
     * @throws IllegalStateException if transition is not allowed
     */
    @Transactional
    public void updateQuoteStatus(Quote quote, QuoteStatus newStatus, UUID userId) {
        log.info("Attempting to update quote {} from {} to {} by user {}", 
            quote.getId(), quote.getStatus(), newStatus, userId);
        
        QuoteStatus oldStatus = quote.getStatus();
        
        // Validate transition using state machine
        if (!oldStatus.canTransitionTo(newStatus)) {
            String message = String.format(
                "Invalid status transition for quote %s: %s -> %s is not allowed",
                quote.getId(), oldStatus, newStatus);
            log.error(message);
            throw new IllegalStateException(message);
        }
        
        // Apply business rules for specific transitions
        validateBusinessRules(quote, newStatus);
        
        // Update status (domain method handles audit timestamps)
        quote.updateStatus(newStatus, userId);
        
        log.info("Successfully updated quote {} status from {} to {}", 
            quote.getId(), oldStatus, newStatus);
        
        // Future: Emit domain event for event-driven architecture
        // eventPublisher.publish(new QuoteStatusChangedEvent(quote.getId(), oldStatus, newStatus));
    }
    
    /**
     * Mark quote as sent
     * Validates that quote is ready to be sent
     */
    @Transactional
    public void markAsSent(Quote quote, UUID userId) {
        log.info("Marking quote {} as sent by user {}", quote.getId(), userId);
        
        // Business rule validation
        if (quote.getItems() == null || quote.getItems().isEmpty()) {
            throw new IllegalStateException("Cannot send quote with no items");
        }
        
        if (quote.getClientId() == null) {
            throw new IllegalStateException("Cannot send quote without a client");
        }
        
        if (quote.getValidUntil() == null) {
            throw new IllegalStateException("Cannot send quote without a validity date");
        }
        
        quote.markAsSent(userId);
        log.info("Quote {} marked as sent", quote.getId());
    }
    
    /**
     * Mark quote as accepted
     */
    @Transactional
    public void markAsAccepted(Quote quote, UUID userId) {
        log.info("Marking quote {} as accepted by user {}", quote.getId(), userId);
        
        if (quote.isExpired()) {
            throw new IllegalStateException("Cannot accept an expired quote");
        }
        
        quote.markAsAccepted(userId);
        log.info("Quote {} marked as accepted", quote.getId());
    }
    
    /**
     * Mark quote as rejected
     */
    @Transactional
    public void markAsRejected(Quote quote, UUID userId) {
        log.info("Marking quote {} as rejected by user {}", quote.getId(), userId);
        
        quote.markAsRejected(userId);
        log.info("Quote {} marked as rejected", quote.getId());
    }
    
    /**
     * Mark quote as cancelled
     */
    @Transactional
    public void markAsCancelled(Quote quote, UUID userId) {
        log.info("Marking quote {} as cancelled by user {}", quote.getId(), userId);
        
        quote.markAsCancelled(userId);
        log.info("Quote {} marked as cancelled", quote.getId());
    }
    
    /**
     * Mark quote as expired (system action)
     * Used by scheduler to auto-expire quotes
     */
    @Transactional
    public void markAsExpired(Quote quote) {
        log.info("Marking quote {} as expired (system action)", quote.getId());
        
        if (quote.getStatus() != QuoteStatus.SENT) {
            log.warn("Attempted to expire quote {} with status {}. Only SENT quotes can be expired.",
                quote.getId(), quote.getStatus());
            return;
        }
        
        quote.markAsExpired();
        log.info("Quote {} marked as expired", quote.getId());
    }
    
    /**
     * Check if quote should be auto-expired
     */
    public boolean shouldAutoExpire(Quote quote) {
        return quote.shouldAutoExpire();
    }
    
    /**
     * Validate business rules for status transition
     */
    private void validateBusinessRules(Quote quote, QuoteStatus newStatus) {
        switch (newStatus) {
            case SENT -> {
                if (quote.getItems() == null || quote.getItems().isEmpty()) {
                    throw new IllegalStateException("Cannot send quote with no items");
                }
                if (quote.getValidUntil() == null) {
                    throw new IllegalStateException("Cannot send quote without validity date");
                }
            }
            case ACCEPTED -> {
                if (quote.isExpired()) {
                    throw new IllegalStateException("Cannot accept expired quote");
                }
            }
            case REJECTED -> {
                // No additional validation needed
            }
            case EXPIRED -> {
                if (!quote.isExpired()) {
                    throw new IllegalStateException("Cannot mark as expired before validity date");
                }
            }
            case CANCELLED -> {
                // Can cancel in most states except final ones
            }
            case DRAFT -> {
                // Should not transition back to DRAFT
                throw new IllegalStateException("Cannot transition back to DRAFT status");
            }
        }
    }
    
    /**
     * Get human-readable status description
     */
    public String getStatusDescription(Quote quote) {
        StringBuilder desc = new StringBuilder();
        desc.append(quote.getStatus().getDisplayName());
        
        switch (quote.getStatus()) {
            case DRAFT -> desc.append(" - Ready to be sent to client");
            case SENT -> {
                if (quote.getDaysUntilExpiration() > 0) {
                    desc.append(String.format(" - Valid for %d more days", 
                        quote.getDaysUntilExpiration()));
                } else {
                    desc.append(" - Expired");
                }
            }
            case ACCEPTED -> {
                if (quote.getConvertedToInvoice()) {
                    desc.append(" - Converted to invoice");
                } else {
                    desc.append(" - Ready to convert to invoice");
                }
            }
            case REJECTED -> desc.append(" - Client declined the quote");
            case EXPIRED -> desc.append(" - Validity period has passed");
            case CANCELLED -> desc.append(" - Quote was cancelled");
        }
        
        return desc.toString();
    }
    
    /**
     * Check if quote status allows editing
     */
    public boolean isEditable(Quote quote) {
        return quote.isEditable();
    }
    
    /**
     * Check if quote can be converted to invoice
     */
    public boolean canConvertToInvoice(Quote quote) {
        return quote.canBeConvertedToInvoice();
    }
    
    /**
     * Validate that user has permission to change status
     * Enterprise RBAC integration point
     * 
     * @param quote The quote
     * @param newStatus The target status
     * @param userRole The user's role
     * @return true if user has permission
     */
    public boolean hasPermissionToChangeStatus(
            Quote quote, 
            QuoteStatus newStatus, 
            String userRole) {
        
        // Superadmin can do anything
        if ("SUPERADMIN".equals(userRole)) {
            return true;
        }
        
        // DRAFT can be modified by any authenticated user
        if (quote.getStatus() == QuoteStatus.DRAFT && newStatus == QuoteStatus.SENT) {
            return "ADMIN".equals(userRole) || "USER".equals(userRole);
        }
        
        // Status changes from SENT onwards require ADMIN
        if (quote.getStatus() == QuoteStatus.SENT) {
            return "ADMIN".equals(userRole);
        }
        
        // Cancellation requires ADMIN
        if (newStatus == QuoteStatus.CANCELLED) {
            return "ADMIN".equals(userRole);
        }
        
        return false;
    }
}


