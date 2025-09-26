package com.bizsecure.portal.module.quote.application.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;

/**
 * DTO for quote item response
 */
@Data
@Schema(description = "Response DTO for quote item details")
public class QuoteItemResponse {

    @Schema(description = "Unique identifier of the quote item", example = "qi1d2e3f4-a5b6-7890-1234-567890abcdef")
    private UUID id;

    @Schema(description = "ID of the quote this item belongs to", example = "q1d2e3f4-a5b6-7890-1234-567890abcdef")
    private UUID quoteId;

    @Schema(description = "ID of the product (if applicable)", example = "p1d2e3f4-a5b6-7890-1234-567890abcdef")
    private UUID productId;

    @Schema(description = "Name of the product (if applicable)", example = "Web Development Service")
    private String productName;

    @Schema(description = "Code of the product (if applicable)", example = "WD-001")
    private String productCode;

    @Schema(description = "Description of the item", example = "Web Development Service")
    private String description;

    @Schema(description = "Quantity of the item", example = "10")
    private BigDecimal quantity;

    @Schema(description = "Formatted quantity string", example = "10")
    private String formattedQuantity;

    @Schema(description = "Unit price of the item", example = "120.00")
    private BigDecimal unitPrice;

    @Schema(description = "Formatted unit price string", example = "120.00")
    private String formattedUnitPrice;

    @Schema(description = "VAT rate in percentage", example = "20")
    private Integer vatRate;

    @Schema(description = "Line total (quantity * unit price)", example = "1200.00")
    private BigDecimal lineTotal;

    @Schema(description = "Formatted line total string", example = "1200.00")
    private String formattedLineTotal;

    @Schema(description = "VAT amount for this line item", example = "240.00")
    private BigDecimal vatAmount;

    @Schema(description = "Formatted VAT amount string", example = "240.00")
    private String formattedVatAmount;

    @Schema(description = "Total amount including VAT", example = "1440.00")
    private BigDecimal totalAmount;

    @Schema(description = "Formatted total amount string", example = "1440.00")
    private String formattedTotalAmount;

    @Schema(description = "Sort order for displaying items", example = "1")
    private Integer sortOrder;

    @Schema(description = "Unit of measure", example = "hour")
    private String unit;

    @Schema(description = "Additional notes for this item", example = "Includes setup and configuration")
    private String notes;

    @Schema(description = "Timestamp when the item was created", example = "2024-01-15T10:30:00")
    private LocalDateTime createdAt;

    @Schema(description = "Item summary for display", example = "Web Development Service - 10 hour @ 120.00")
    private String itemSummary;

    @Schema(description = "Whether this item has a product reference", example = "true")
    private Boolean hasProduct;

    @Schema(description = "Whether this item is valid", example = "true")
    private Boolean isValid;
}
