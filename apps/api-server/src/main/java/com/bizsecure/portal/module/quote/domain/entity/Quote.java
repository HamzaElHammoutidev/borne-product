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
     * Quote status enumeration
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
    }
}
