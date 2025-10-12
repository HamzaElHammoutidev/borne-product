package com.bizsecure.portal.module.quote.application.dto;

import com.bizsecure.portal.module.quote.domain.entity.Quote;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Data;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

/**
 * DTO for creating a new quote
 */
@Data
@Schema(description = "Request DTO for creating a new quote")
public class CreateQuoteRequest {

    @NotNull(message = "Client ID is required")
    @Schema(description = "ID of the client for this quote", example = "c1d2e3f4-a5b6-7890-1234-567890abcdef")
    private UUID clientId;

    @NotBlank(message = "Quote number is required")
    @Size(max = 50, message = "Quote number cannot exceed 50 characters")
    @Schema(description = "Unique quote number", example = "Q-2024-001")
    private String quoteNumber;

    @NotNull(message = "Issue date is required")
    @Schema(description = "Date when the quote is issued", example = "2024-01-15")
    private LocalDate issueDate;

    @Schema(description = "Date until which the quote is valid", example = "2024-02-15")
    private LocalDate validUntil;

    @Schema(description = "Initial status of the quote", example = "DRAFT")
    private Quote.QuoteStatus status = Quote.QuoteStatus.DRAFT;

    @Size(max = 2000, message = "Notes cannot exceed 2000 characters")
    @Schema(description = "Additional notes for the quote", example = "This quote includes setup and training services")
    private String notes;

    @Size(max = 2000, message = "Terms and conditions cannot exceed 2000 characters")
    @Schema(description = "Terms and conditions for the quote", example = "Payment terms: 50% upfront, 50% on completion")
    private String termsConditions;

    @Size(max = 500, message = "Delivery address cannot exceed 500 characters")
    @Schema(description = "Delivery address for the quote", example = "123 Business Street, City, Country")
    private String deliveryAddress;

    @Schema(description = "Whether this quote is featured", example = "false")
    private Boolean isFeatured = false;

    @Schema(description = "Weight of the items (if applicable)", example = "10.5")
    private java.math.BigDecimal weight;

    @Size(max = 100, message = "Dimensions cannot exceed 100 characters")
    @Schema(description = "Dimensions of the items (if applicable)", example = "100x50x30 cm")
    private String dimensions;

    @Size(max = 3, message = "Currency code must be 3 characters")
    @Schema(description = "Currency code (ISO 4217)", example = "MAD")
    private String currency = "MAD";

    @Valid
    @NotNull(message = "Quote items are required")
    @Size(min = 1, message = "At least one quote item is required")
    @Schema(description = "List of items in the quote")
    private List<CreateQuoteItemRequest> items;

    @NotNull(message = "Business ID is required")
    @Schema(description = "ID of the business this quote belongs to", example = "123e4567-e89b-12d3-a456-426614174001")
    private UUID businessId;
}
