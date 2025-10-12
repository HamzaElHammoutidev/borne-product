package com.bizsecure.portal.module.quote.application.dto;

import com.bizsecure.portal.module.quote.domain.entity.Quote;
import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

/**
 * DTO for quote response
 */
@Data
@Schema(description = "Response DTO for quote details")
public class QuoteResponse {

    @Schema(description = "Unique identifier of the quote", example = "q1d2e3f4-a5b6-7890-1234-567890abcdef")
    private UUID id;

    @Schema(description = "ID of the business this quote belongs to", example = "123e4567-e89b-12d3-a456-426614174001")
    private UUID businessId;

    @Schema(description = "Name of the business", example = "TechCorp Solutions")
    private String businessName;

    @Schema(description = "ID of the client", example = "c1d2e3f4-a5b6-7890-1234-567890abcdef")
    private UUID clientId;

    @Schema(description = "Name of the client", example = "Acme Corporation")
    private String clientName;

    @Schema(description = "Email of the client", example = "contact@acme.com")
    private String clientEmail;

    @Schema(description = "Unique quote number", example = "Q-2024-001")
    private String quoteNumber;

    @Schema(description = "Date when the quote is issued", example = "2024-01-15")
    private LocalDate issueDate;

    @Schema(description = "Date until which the quote is valid", example = "2024-02-15")
    private LocalDate validUntil;

    @Schema(description = "Status of the quote", example = "SENT")
    private Quote.QuoteStatus status;

    @Schema(description = "Display name of the status", example = "Sent")
    private String statusDisplayName;

    @Schema(description = "Subtotal amount (excluding VAT)", example = "1000.00")
    private BigDecimal subtotal;

    @Schema(description = "Total VAT amount", example = "200.00")
    private BigDecimal totalVat;

    @Schema(description = "Total amount (including VAT)", example = "1200.00")
    private BigDecimal totalAmount;

    @Schema(description = "Additional notes for the quote", example = "This quote includes setup and training services")
    private String notes;

    @Schema(description = "Terms and conditions for the quote", example = "Payment terms: 50% upfront, 50% on completion")
    private String termsConditions;

    @Schema(description = "Delivery address for the quote", example = "123 Business Street, City, Country")
    private String deliveryAddress;

    @Schema(description = "Whether this quote is featured", example = "false")
    private Boolean isFeatured;

    @Schema(description = "Whether this quote is archived", example = "false")
    private Boolean archived;

    @Schema(description = "Timestamp when the quote was archived", example = "2024-01-20T15:30:00")
    private LocalDateTime archivedAt;

    @Schema(description = "ID of the user who archived the quote", example = "u1d2e3f4-a5b6-7890-1234-567890abcdef")
    private UUID archivedBy;

    @Schema(description = "Weight of the items (if applicable)", example = "10.5")
    private BigDecimal weight;

    @Schema(description = "Dimensions of the items (if applicable)", example = "100x50x30 cm")
    private String dimensions;

    @Schema(description = "List of items in the quote")
    private List<QuoteItemResponse> items;

    @Schema(description = "Timestamp when the quote was created", example = "2024-01-15T10:30:00")
    private LocalDateTime createdAt;

    @Schema(description = "Timestamp when the quote was last updated", example = "2024-01-15T11:00:00")
    private LocalDateTime updatedAt;

    @Schema(description = "Whether the quote is expired", example = "false")
    private Boolean isExpired;

    @Schema(description = "Days until expiration", example = "30")
    private Long daysUntilExpiration;

    @Schema(description = "Whether the quote can be converted to invoice", example = "true")
    private Boolean canBeConvertedToInvoice;

    @Schema(description = "Whether the quote can be sent", example = "true")
    private Boolean canBeSent;

    @Schema(description = "Whether the quote can be accepted", example = "false")
    private Boolean canBeAccepted;

    @Schema(description = "Whether the quote can be rejected", example = "false")
    private Boolean canBeRejected;
}
