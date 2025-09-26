package com.bizsecure.portal.module.quote.application.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Data;

import java.math.BigDecimal;
import java.util.UUID;

/**
 * DTO for creating a quote item
 */
@Data
@Schema(description = "Request DTO for creating a quote item")
public class CreateQuoteItemRequest {

    @Schema(description = "ID of the product (optional)", example = "p1d2e3f4-a5b6-7890-1234-567890abcdef")
    private UUID productId;

    @NotBlank(message = "Description is required")
    @Size(max = 500, message = "Description cannot exceed 500 characters")
    @Schema(description = "Description of the item", example = "Web Development Service")
    private String description;

    @NotNull(message = "Quantity is required")
    @DecimalMin(value = "0.001", message = "Quantity must be greater than 0")
    @Schema(description = "Quantity of the item", example = "10")
    private BigDecimal quantity;

    @NotNull(message = "Unit price is required")
    @DecimalMin(value = "0.0", message = "Unit price must be at least 0")
    @Schema(description = "Unit price of the item", example = "120.00")
    private BigDecimal unitPrice;

    @Min(value = 0, message = "VAT rate must be at least 0")
    @Schema(description = "VAT rate in percentage", example = "20")
    private Integer vatRate = 20;

    @Min(value = 0, message = "Sort order must be at least 0")
    @Schema(description = "Sort order for displaying items", example = "1")
    private Integer sortOrder = 0;

    @Size(max = 200, message = "Unit cannot exceed 200 characters")
    @Schema(description = "Unit of measure", example = "hour")
    private String unit;

    @Size(max = 1000, message = "Notes cannot exceed 1000 characters")
    @Schema(description = "Additional notes for this item", example = "Includes setup and configuration")
    private String notes;
}
