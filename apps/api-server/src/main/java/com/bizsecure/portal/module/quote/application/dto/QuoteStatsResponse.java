package com.bizsecure.portal.module.quote.application.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Data;

import java.math.BigDecimal;
import java.util.List;

/**
 * DTO for quote statistics and analytics
 */
@Data
@Schema(description = "Response DTO for quote statistics and analytics")
public class QuoteStatsResponse {
    @Schema(description = "Total number of quotes", example = "150")
    private long totalQuotes;

    @Schema(description = "Number of draft quotes", example = "25")
    private long draftQuotes;

    @Schema(description = "Number of sent quotes", example = "50")
    private long sentQuotes;

    @Schema(description = "Number of accepted quotes", example = "40")
    private long acceptedQuotes;

    @Schema(description = "Number of rejected quotes", example = "20")
    private long rejectedQuotes;

    @Schema(description = "Number of expired quotes", example = "15")
    private long expiredQuotes;

    @Schema(description = "Total value of all quotes", example = "150000.00")
    private BigDecimal totalQuoteValue;

    @Schema(description = "Average quote value", example = "1000.00")
    private BigDecimal averageQuoteValue;

    @Schema(description = "Total value of accepted quotes", example = "120000.00")
    private BigDecimal acceptedQuoteValue;

    @Schema(description = "Quote acceptance rate percentage", example = "66.67")
    private BigDecimal acceptanceRate;

    @Schema(description = "Number of quotes created in the last 30 days", example = "25")
    private long recentQuotes;

    @Schema(description = "Number of quotes expiring in the next 7 days", example = "5")
    private long expiringSoon;

    @Schema(description = "List of top clients by quote count", example = "[]")
    private List<ClientQuoteStats> topClients;

    @Schema(description = "List of recent quotes", example = "[]")
    private List<QuoteResponse> recentQuotesList;

    @Schema(description = "List of quotes expiring soon", example = "[]")
    private List<QuoteResponse> expiringSoonList;

    @Data
    @Schema(description = "Client quote statistics")
    public static class ClientQuoteStats {
        @Schema(description = "Client ID", example = "c1d2e3f4-a5b6-7890-1234-567890abcdef")
        private String clientId;

        @Schema(description = "Client name", example = "Acme Corporation")
        private String clientName;

        @Schema(description = "Number of quotes for this client", example = "10")
        private long quoteCount;

        @Schema(description = "Total value of quotes for this client", example = "25000.00")
        private BigDecimal totalValue;

        @Schema(description = "Average quote value for this client", example = "2500.00")
        private BigDecimal averageValue;
    }
}
