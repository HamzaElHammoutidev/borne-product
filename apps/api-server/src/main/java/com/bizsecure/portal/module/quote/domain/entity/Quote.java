package com.bizsecure.portal.module.quote.domain.entity;

import com.bizsecure.portal.entity.BaseEntity;
import jakarta.persistence.*;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Data;
import lombok.EqualsAndHashCode;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

/**
 * Quote entity representing a business quote/proposal
 * Follows Clean Architecture principles with domain-driven design
 */
@Entity
@Table(name = "quotes")
@Data
@EqualsAndHashCode(callSuper = true)
public class Quote extends BaseEntity {

    @Column(name = "business_id", nullable = false)
    private UUID businessId;

    @Column(name = "client_id", nullable = false)
    private UUID clientId;

    @NotBlank(message = "Quote number is required")
    @Size(max = 50, message = "Quote number cannot exceed 50 characters")
    @Column(name = "quote_number", nullable = false, length = 50)
    private String quoteNumber;

    @NotNull(message = "Issue date is required")
    @Column(name = "issue_date", nullable = false)
    private LocalDate issueDate;

    @Column(name = "valid_until")
    private LocalDate validUntil;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 20)
    private QuoteStatus status = QuoteStatus.DRAFT;

    @NotNull(message = "Subtotal is required")
    @Column(name = "subtotal", nullable = false, precision = 15, scale = 2)
    private BigDecimal subtotal = BigDecimal.ZERO;

    @NotNull(message = "Total VAT is required")
    @Column(name = "total_vat", nullable = false, precision = 15, scale = 2)
    private BigDecimal totalVat = BigDecimal.ZERO;

    @NotNull(message = "Total amount is required")
    @Column(name = "total_amount", nullable = false, precision = 15, scale = 2)
    private BigDecimal totalAmount = BigDecimal.ZERO;

    // Discount fields
    @Column(name = "discount_amount", precision = 15, scale = 2)
    private BigDecimal discountAmount = BigDecimal.ZERO;

    @Column(name = "discount_percentage", precision = 5, scale = 2)
    private BigDecimal discountPercentage = BigDecimal.ZERO;

    // Currency
    @Size(max = 3, message = "Currency code must be 3 characters")
    @Column(name = "currency", length = 3)
    private String currency = "MAD";

    // Audit fields - Enterprise tracking
    @Version
    @Column(name = "version", nullable = false)
    private Integer version = 1;

    @Column(name = "status_changed_at")
    private java.time.LocalDateTime statusChangedAt;

    @Column(name = "status_changed_by")
    private UUID statusChangedBy;

    @Column(name = "sent_at")
    private java.time.LocalDateTime sentAt;

    @Column(name = "accepted_at")
    private java.time.LocalDateTime acceptedAt;

    @Column(name = "rejected_at")
    private java.time.LocalDateTime rejectedAt;

    @Column(name = "expires_at")
    private java.time.LocalDateTime expiresAt;

    // Conversion tracking
    @Column(name = "converted_to_invoice")
    private Boolean convertedToInvoice = false;

    @Column(name = "invoice_id")
    private UUID invoiceId;

    @Column(name = "converted_at")
    private java.time.LocalDateTime convertedAt;

    @Size(max = 2000, message = "Notes cannot exceed 2000 characters")
    @Column(name = "notes", length = 2000)
    private String notes;

    @Size(max = 2000, message = "Terms and conditions cannot exceed 2000 characters")
    @Column(name = "terms_conditions", length = 2000)
    private String termsConditions;

    @Size(max = 500, message = "Delivery address cannot exceed 500 characters")
    @Column(name = "delivery_address", length = 500)
    private String deliveryAddress;

    @Column(name = "is_featured", nullable = false)
    private Boolean isFeatured = false;

    @Column(name = "is_archived", nullable = false)
    private Boolean archived = false;

    @Column(name = "archived_at")
    private java.time.LocalDateTime archivedAt;

    @Column(name = "archived_by")
    private UUID archivedBy;

    @Column(name = "weight", precision = 10, scale = 3)
    private BigDecimal weight;

    @Size(max = 100, message = "Dimensions cannot exceed 100 characters")
    @Column(name = "dimensions", length = 100)
    private String dimensions;

    // Relationships
    @OneToMany(mappedBy = "quote", cascade = CascadeType.ALL, fetch = FetchType.LAZY, orphanRemoval = true)
    @OrderBy("sortOrder ASC")
    private List<QuoteItem> items = new ArrayList<>();

    // Constructors
    public Quote() {}

    public Quote(UUID businessId, UUID clientId, String quoteNumber, LocalDate issueDate) {
        this.businessId = businessId;
        this.clientId = clientId;
        this.quoteNumber = quoteNumber;
        this.issueDate = issueDate;
    }

    // Business methods
    /**
     * Add an item to the quote
     */
    public void addItem(QuoteItem item) {
        items.add(item);
        item.setQuoteId(this.getId());
        recalculateTotals();
    }

    /**
     * Remove an item from the quote
     */
    public void removeItem(QuoteItem item) {
        items.remove(item);
        item.setQuoteId(null);
        recalculateTotals();
    }

    /**
     * Recalculate quote totals based on items
     */
    public void recalculateTotals() {
        subtotal = items.stream()
                .map(QuoteItem::getLineTotal)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        totalVat = items.stream()
                .map(QuoteItem::getVatAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        totalAmount = subtotal.add(totalVat);
    }

    /**
     * Check if quote is expired
     */
    public boolean isExpired() {
        return validUntil != null && validUntil.isBefore(LocalDate.now());
    }

    /**
     * Check if quote can be converted to invoice
     */
    public boolean canBeConvertedToInvoice() {
        return status == QuoteStatus.ACCEPTED && !isExpired();
    }

    /**
     * Check if quote can be sent
     */
    public boolean canBeSent() {
        return status == QuoteStatus.DRAFT && !items.isEmpty();
    }

    /**
     * Check if quote can be accepted
     */
    public boolean canBeAccepted() {
        return status == QuoteStatus.SENT && !isExpired();
    }

    /**
     * Check if quote can be rejected
     */
    public boolean canBeRejected() {
        return status == QuoteStatus.SENT && !isExpired();
    }

    /**
     * Get quote status display name
     */
    public String getStatusDisplayName() {
        return status.getDisplayName();
    }

    /**
     * Get days until expiration
     */
    public long getDaysUntilExpiration() {
        if (validUntil == null) {
            return Long.MAX_VALUE;
        }
        return java.time.temporal.ChronoUnit.DAYS.between(LocalDate.now(), validUntil);
    }

    /**
     * Update status with validation and audit tracking
     * Enterprise-grade state transition with validation
     */
    public void updateStatus(QuoteStatus newStatus, UUID userId) {
        if (!status.canTransitionTo(newStatus)) {
            throw new IllegalStateException(
                String.format("Cannot transition quote from %s to %s", status, newStatus));
        }
        
        this.status = newStatus;
        this.statusChangedAt = java.time.LocalDateTime.now();
        this.statusChangedBy = userId;
        
        // Set specific timestamp fields based on new status
        switch (newStatus) {
            case SENT -> this.sentAt = java.time.LocalDateTime.now();
            case ACCEPTED -> this.acceptedAt = java.time.LocalDateTime.now();
            case REJECTED -> this.rejectedAt = java.time.LocalDateTime.now();
            case EXPIRED -> this.expiresAt = java.time.LocalDateTime.now();
            default -> {} // No specific timestamp for DRAFT, CANCELLED
        }
    }

    /**
     * Mark quote as sent
     */
    public void markAsSent(UUID userId) {
        if (!canBeSent()) {
            throw new IllegalStateException("Quote cannot be sent in current state");
        }
        updateStatus(QuoteStatus.SENT, userId);
    }

    /**
     * Mark quote as accepted
     */
    public void markAsAccepted(UUID userId) {
        if (!canBeAccepted()) {
            throw new IllegalStateException("Quote cannot be accepted in current state");
        }
        updateStatus(QuoteStatus.ACCEPTED, userId);
    }

    /**
     * Mark quote as rejected
     */
    public void markAsRejected(UUID userId) {
        if (!canBeRejected()) {
            throw new IllegalStateException("Quote cannot be rejected in current state");
        }
        updateStatus(QuoteStatus.REJECTED, userId);
    }

    /**
     * Mark quote as expired
     */
    public void markAsExpired() {
        if (status != QuoteStatus.SENT) {
            throw new IllegalStateException("Only SENT quotes can be expired");
        }
        updateStatus(QuoteStatus.EXPIRED, null); // System action, no user
    }

    /**
     * Mark quote as cancelled
     */
    public void markAsCancelled(UUID userId) {
        updateStatus(QuoteStatus.CANCELLED, userId);
    }

    /**
     * Mark quote as converted to invoice
     */
    public void markAsConvertedToInvoice(UUID invoiceId, UUID userId) {
        if (!canBeConvertedToInvoice()) {
            throw new IllegalStateException("Quote cannot be converted to invoice in current state");
        }
        this.convertedToInvoice = true;
        this.invoiceId = invoiceId;
        this.convertedAt = java.time.LocalDateTime.now();
    }

    /**
     * Apply discount to quote
     */
    public void applyDiscount(BigDecimal percentage, BigDecimal amount) {
        this.discountPercentage = percentage != null ? percentage : BigDecimal.ZERO;
        this.discountAmount = amount != null ? amount : BigDecimal.ZERO;
        recalculateTotals();
    }

    /**
     * Check if quote is editable (only DRAFT quotes are editable)
     */
    public boolean isEditable() {
        return status.isEditable();
    }

    /**
     * Check if quote should be automatically expired
     */
    public boolean shouldAutoExpire() {
        return status == QuoteStatus.SENT && isExpired();
    }

    /**
     * Archive the quote (soft delete)
     */
    public void archive(UUID userId) {
        this.archived = true;
        this.archivedAt = java.time.LocalDateTime.now();
        this.archivedBy = userId;
    }

    /**
     * Unarchive the quote
     */
    public void unarchive() {
        this.archived = false;
        this.archivedAt = null;
        this.archivedBy = null;
    }

    /**
     * Check if quote is archived
     */
    public boolean isArchived() {
        return archived != null && archived;
    }

    /**
     * Quote status enumeration with state machine logic
     * Enterprise-grade status transitions following business rules
     */
    public enum QuoteStatus {
        DRAFT("Draft", "Quote is being prepared"),
        SENT("Sent", "Quote has been sent to client"),
        ACCEPTED("Accepted", "Client has accepted the quote"),
        REJECTED("Rejected", "Client has rejected the quote"),
        EXPIRED("Expired", "Quote has expired"),
        CANCELLED("Cancelled", "Quote has been cancelled");

        private final String displayName;
        private final String description;

        QuoteStatus(String displayName, String description) {
            this.displayName = displayName;
            this.description = description;
        }

        public String getDisplayName() {
            return displayName;
        }

        public String getDescription() {
            return description;
        }

        public boolean isActive() {
            return this == DRAFT || this == SENT || this == ACCEPTED;
        }

        public boolean isFinal() {
            return this == ACCEPTED || this == REJECTED || this == EXPIRED || this == CANCELLED;
        }

        /**
         * State machine validation - Can this status transition to the new status?
         * Implements enterprise business rules for quote lifecycle
         */
        public boolean canTransitionTo(QuoteStatus newStatus) {
            if (this == newStatus) {
                return true; // Allow staying in same state
            }

            return switch (this) {
                case DRAFT -> newStatus == SENT || newStatus == CANCELLED;
                case SENT -> newStatus == ACCEPTED || newStatus == REJECTED || 
                            newStatus == EXPIRED || newStatus == CANCELLED;
                case ACCEPTED -> newStatus == CANCELLED; // Can still cancel after acceptance
                case REJECTED, EXPIRED, CANCELLED -> false; // Final states
            };
        }

        /**
         * Check if this status is editable
         */
        public boolean isEditable() {
            return this == DRAFT;
        }

        /**
         * Check if this status allows conversion to invoice
         */
        public boolean canConvertToInvoice() {
            return this == ACCEPTED;
        }
    }
}
