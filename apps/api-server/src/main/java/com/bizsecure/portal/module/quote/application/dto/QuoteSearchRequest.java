package com.bizsecure.portal.module.quote.application.dto;

import com.bizsecure.portal.module.quote.domain.entity.Quote;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;

/**
 * DTO for quote search and filtering
 */
@Data
@Schema(description = "Request DTO for searching and filtering quotes")
public class QuoteSearchRequest {

    @Schema(description = "Search term to filter quotes by number, client name, or description", example = "Q-2024")
    private String searchTerm;

    @Schema(description = "Filter by client ID", example = "c1d2e3f4-a5b6-7890-1234-567890abcdef")
    private UUID clientId;

    @Schema(description = "Filter by quote status", example = "SENT")
    private Quote.QuoteStatus status;

    @Schema(description = "Filter by issue date from", example = "2024-01-01")
    private LocalDate issueDateFrom;

    @Schema(description = "Filter by issue date to", example = "2024-12-31")
    private LocalDate issueDateTo;

    @Schema(description = "Filter by valid until date from", example = "2024-01-01")
    private LocalDate validUntilFrom;

    @Schema(description = "Filter by valid until date to", example = "2024-12-31")
    private LocalDate validUntilTo;

    @DecimalMin(value = "0.0", message = "Minimum amount must be at least 0")
    @Schema(description = "Minimum total amount for filtering", example = "100.00")
    private BigDecimal minAmount;

    @DecimalMin(value = "0.0", message = "Maximum amount must be at least 0")
    @Schema(description = "Maximum total amount for filtering", example = "10000.00")
    private BigDecimal maxAmount;

    @Schema(description = "Filter by featured status", example = "true")
    private Boolean isFeatured;

    @Schema(description = "Filter by expired status", example = "false")
    private Boolean isExpired;

    @Schema(description = "Field to sort by", example = "issueDate")
    private String sortBy = "issueDate";

    @Schema(description = "Sort direction (asc or desc)", example = "desc")
    private String sortDirection = "desc";

    @Min(value = 0, message = "Page number must be at least 0")
    @Schema(description = "Page number (0-based)", example = "0")
    private int page = 0;

    @Min(value = 1, message = "Page size must be at least 1")
    @Schema(description = "Number of items per page", example = "20")
    private int size = 20;
}
