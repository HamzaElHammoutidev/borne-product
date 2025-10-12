package com.bizsecure.portal.module.client.application.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

/**
 * DTO for paginated client response
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Schema(description = "Paginated client response")
public class PagedClientResponse {
    
    @Schema(description = "List of clients in current page")
    private List<ClientResponse> content;
    
    @Schema(description = "Current page number (0-based)", example = "0")
    private int pageNumber;
    
    @Schema(description = "Page size", example = "20")
    private int pageSize;
    
    @Schema(description = "Total number of elements across all pages", example = "150")
    private long totalElements;
    
    @Schema(description = "Total number of pages", example = "8")
    private int totalPages;
    
    @Schema(description = "Whether this is the first page", example = "true")
    private boolean first;
    
    @Schema(description = "Whether this is the last page", example = "false")
    private boolean last;
    
    @Schema(description = "Whether there are more pages", example = "true")
    private boolean hasNext;
    
    @Schema(description = "Whether there is a previous page", example = "false")
    private boolean hasPrevious;
}

