package com.bizsecure.portal.module.quote.application.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Data;
import org.springframework.data.domain.Page;

import java.util.List;

/**
 * DTO for a list of quote responses with pagination metadata
 */
@Data
@Schema(description = "Response DTO for a paginated list of quotes")
public class QuoteListResponse {
    @Schema(description = "List of quotes")
    private List<QuoteResponse> quotes;

    @Schema(description = "Total number of elements across all pages", example = "100")
    private long totalElements;

    @Schema(description = "Total number of pages", example = "10")
    private int totalPages;

    @Schema(description = "Current page number (0-based)", example = "0")
    private int currentPage;

    @Schema(description = "Number of elements on the current page", example = "10")
    private int pageSize;

    @Schema(description = "Indicates if it's the first page", example = "true")
    private boolean first;

    @Schema(description = "Indicates if it's the last page", example = "false")
    private boolean last;

    public static QuoteListResponse fromPage(Page<QuoteResponse> page) {
        QuoteListResponse response = new QuoteListResponse();
        response.setQuotes(page.getContent());
        response.setTotalElements(page.getTotalElements());
        response.setTotalPages(page.getTotalPages());
        response.setCurrentPage(page.getNumber());
        response.setPageSize(page.getSize());
        response.setFirst(page.isFirst());
        response.setLast(page.isLast());
        return response;
    }
}
