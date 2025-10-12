package com.bizsecure.portal.module.quote.application.service;

import com.bizsecure.portal.entity.NumberingSequence;
import com.bizsecure.portal.module.business.application.service.AtomicNumberingService;
import com.bizsecure.portal.module.business.application.service.BusinessSettingsLookupService;
import com.bizsecure.portal.module.client.application.port.secondary.ClientRepositoryPort;
import com.bizsecure.portal.module.quote.application.dto.*;
import com.bizsecure.portal.module.quote.domain.entity.Quote;
import com.bizsecure.portal.module.quote.domain.entity.QuoteItem;
import com.bizsecure.portal.module.quote.infrastructure.persistence.repository.QuoteItemRepository;
import com.bizsecure.portal.module.quote.infrastructure.persistence.repository.QuoteRepository;
import com.bizsecure.portal.security.SecurityUtils;
import com.bizsecure.portal.websocket.service.WebSocketService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class QuoteService {

    private final QuoteRepository quoteRepository;
    private final QuoteItemRepository quoteItemRepository;
    private final ClientRepositoryPort clientRepository;
    private final SecurityUtils securityUtils;
    private final WebSocketService webSocketService;
    private final AtomicNumberingService numberingService;
    private final QuotePricingService pricingService;
    private final QuoteStatusService statusService;
    private final BusinessSettingsLookupService businessSettingsLookup;

    @Transactional
    public QuoteResponse createQuote(CreateQuoteRequest request) {
        log.info("Creating quote for client: {}", request.getClientId());
        UUID businessId = securityUtils.getCurrentUserBusinessId();
        request.setBusinessId(businessId);

        // Validate client exists and belongs to business
        clientRepository.findByIdAndBusinessId(request.getClientId(), businessId)
                .orElseThrow(() -> new IllegalArgumentException("Client not found with ID: " + request.getClientId()));

        // Generate quote number atomically using numbering service
        String quoteNumber;
        if (request.getQuoteNumber() == null || request.getQuoteNumber().trim().isEmpty()) {
            try {
                quoteNumber = numberingService.getNextNumber(
                    businessId, 
                    NumberingSequence.SequenceType.QUOTE, 
                    null  // Use default prefix from numbering sequence
                );
                log.info("Generated quote number: {}", quoteNumber);
            } catch (Exception e) {
                log.error("Failed to generate quote number: {}", e.getMessage(), e);
                throw new IllegalStateException("Failed to generate quote number: " + e.getMessage(), e);
            }
        } else {
            quoteNumber = request.getQuoteNumber();
            // Validate quote number uniqueness if manually provided
            if (quoteRepository.existsByQuoteNumberAndBusinessId(quoteNumber, businessId)) {
                throw new IllegalArgumentException("Quote with number " + quoteNumber + " already exists for this business.");
            }
        }

        // Determine issueDate
        LocalDate issueDate = request.getIssueDate() != null ? request.getIssueDate() : LocalDate.now();
        
        // Set default validUntil if not provided (from business settings)
        LocalDate validUntil = request.getValidUntil();
        if (validUntil == null) {
            int validityDays = businessSettingsLookup.getQuoteValidityDays(businessId, 30);
            validUntil = issueDate.plusDays(validityDays);
            log.info("Set validUntil to {} days from issue date: {}", validityDays, validUntil);
        }

        // Create quote
        Quote quote = new Quote();
        quote.setBusinessId(businessId);
        quote.setClientId(request.getClientId());
        quote.setQuoteNumber(quoteNumber);
        quote.setIssueDate(issueDate);
        quote.setValidUntil(validUntil);
        quote.setStatus(request.getStatus() != null ? request.getStatus() : Quote.QuoteStatus.DRAFT);
        quote.setNotes(request.getNotes());
        quote.setTermsConditions(request.getTermsConditions());
        quote.setDeliveryAddress(request.getDeliveryAddress());
        quote.setIsFeatured(request.getIsFeatured() != null ? request.getIsFeatured() : false);
        quote.setWeight(request.getWeight());
        quote.setDimensions(request.getDimensions());
        quote.setCurrency(request.getCurrency() != null ? request.getCurrency() : "MAD");

        // Save quote first to get an ID
        Quote savedQuote = quoteRepository.save(quote);
        log.info("Quote created with ID: {} and number: {}", savedQuote.getId(), quoteNumber);

        // Create and add items with the proper quoteId
        if (request.getItems() != null && !request.getItems().isEmpty()) {
            for (CreateQuoteItemRequest itemRequest : request.getItems()) {
                QuoteItem item = createQuoteItem(savedQuote, itemRequest);
                // Calculate pricing with product lookup
                pricingService.calculateItemPricing(item, businessId);
                savedQuote.addItem(item);
            }
        }

        // Calculate quote pricing
        pricingService.calculateQuotePricing(savedQuote);

        // Save quote again to persist the items and calculated totals
        Quote finalQuote = quoteRepository.save(savedQuote);
        log.info("Quote created successfully with ID: {} - Total: {} {}", 
            finalQuote.getId(), finalQuote.getTotalAmount(), finalQuote.getCurrency());
        
        // Send WebSocket notification
        try {
            QuoteResponse response = mapToQuoteResponse(finalQuote);
            webSocketService.notifyQuoteCreated(businessId.toString(), response);
        } catch (Exception e) {
            log.warn("Failed to send WebSocket notification for quote creation: {}", e.getMessage());
        }
        
        return mapToQuoteResponse(finalQuote);
    }

    @Transactional(readOnly = true)
    public QuoteResponse getQuoteById(UUID id) {
        log.info("Retrieving quote with ID: {}", id);
        UUID businessId = securityUtils.getCurrentUserBusinessId();
        
        Quote quote = quoteRepository.findByIdAndBusinessId(id, businessId)
                .orElseThrow(() -> new IllegalArgumentException("Quote not found with ID: " + id));
        
        return mapToQuoteResponse(quote);
    }

    @Transactional
    public QuoteResponse updateQuote(UUID id, UpdateQuoteRequest request) {
        log.info("Updating quote with ID: {}", id);
        UUID businessId = securityUtils.getCurrentUserBusinessId();
        
        Quote quote = quoteRepository.findByIdAndBusinessId(id, businessId)
                .orElseThrow(() -> new IllegalArgumentException("Quote not found with ID: " + id));

        // Update basic fields
        if (request.getClientId() != null) {
            clientRepository.findByIdAndBusinessId(request.getClientId(), businessId)
                    .orElseThrow(() -> new IllegalArgumentException("Client not found with ID: " + request.getClientId()));
            quote.setClientId(request.getClientId());
        }

        if (request.getQuoteNumber() != null && !request.getQuoteNumber().equals(quote.getQuoteNumber())) {
            if (quoteRepository.existsByQuoteNumberAndBusinessIdAndIdNot(request.getQuoteNumber(), businessId, id)) {
                throw new IllegalArgumentException("Quote with number " + request.getQuoteNumber() + " already exists for this business.");
            }
            quote.setQuoteNumber(request.getQuoteNumber());
        }

        if (request.getIssueDate() != null) quote.setIssueDate(request.getIssueDate());
        if (request.getValidUntil() != null) quote.setValidUntil(request.getValidUntil());
        if (request.getStatus() != null) quote.setStatus(request.getStatus());
        if (request.getNotes() != null) quote.setNotes(request.getNotes());
        if (request.getTermsConditions() != null) quote.setTermsConditions(request.getTermsConditions());
        if (request.getDeliveryAddress() != null) quote.setDeliveryAddress(request.getDeliveryAddress());
        if (request.getIsFeatured() != null) quote.setIsFeatured(request.getIsFeatured());
        if (request.getWeight() != null) quote.setWeight(request.getWeight());
        if (request.getDimensions() != null) quote.setDimensions(request.getDimensions());

        // Update items if provided
        if (request.getItems() != null) {
            updateQuoteItems(quote, request.getItems());
        }

        Quote savedQuote = quoteRepository.save(quote);
        log.info("Quote updated successfully");
        
        // Send WebSocket notification
        try {
            QuoteResponse response = mapToQuoteResponse(savedQuote);
            webSocketService.notifyQuoteUpdated(businessId.toString(), response);
        } catch (Exception e) {
            log.warn("Failed to send WebSocket notification for quote update: {}", e.getMessage());
        }
        
        return mapToQuoteResponse(savedQuote);
    }

    @Transactional
    public void deleteQuote(UUID id) {
        log.info("Deleting quote with ID: {}", id);
        UUID businessId = securityUtils.getCurrentUserBusinessId();
        
        Quote quote = quoteRepository.findByIdAndBusinessId(id, businessId)
                .orElseThrow(() -> new IllegalArgumentException("Quote not found with ID: " + id));

        quoteRepository.delete(quote);
        log.info("Quote deleted successfully");
        
        // Send WebSocket notification
        try {
            webSocketService.notifyQuoteDeleted(businessId.toString(), id.toString());
        } catch (Exception e) {
            log.warn("Failed to send WebSocket notification for quote deletion: {}", e.getMessage());
        }
    }

    @Transactional
    public QuoteResponse archiveQuote(UUID id) {
        log.info("Archiving quote with ID: {}", id);
        UUID businessId = securityUtils.getCurrentUserBusinessId();
        UUID userId = securityUtils.getCurrentUserId();
        
        Quote quote = quoteRepository.findByIdAndBusinessId(id, businessId)
                .orElseThrow(() -> new IllegalArgumentException("Quote not found with ID: " + id));

        quote.archive(userId);
        Quote savedQuote = quoteRepository.save(quote);
        log.info("Quote archived successfully");
        
        // Send WebSocket notification
        try {
            webSocketService.notifyQuoteUpdated(businessId.toString(), mapToQuoteResponse(savedQuote));
        } catch (Exception e) {
            log.warn("Failed to send WebSocket notification for quote archive: {}", e.getMessage());
        }
        
        return mapToQuoteResponse(savedQuote);
    }

    @Transactional
    public QuoteResponse unarchiveQuote(UUID id) {
        log.info("Unarchiving quote with ID: {}", id);
        UUID businessId = securityUtils.getCurrentUserBusinessId();
        
        Quote quote = quoteRepository.findByIdAndBusinessId(id, businessId)
                .orElseThrow(() -> new IllegalArgumentException("Quote not found with ID: " + id));

        quote.unarchive();
        Quote savedQuote = quoteRepository.save(quote);
        log.info("Quote unarchived successfully");
        
        // Send WebSocket notification
        try {
            webSocketService.notifyQuoteUpdated(businessId.toString(), mapToQuoteResponse(savedQuote));
        } catch (Exception e) {
            log.warn("Failed to send WebSocket notification for quote unarchive: {}", e.getMessage());
        }
        
        return mapToQuoteResponse(savedQuote);
    }

    @Transactional(readOnly = true)
    public QuoteListResponse listQuotes(Pageable pageable) {
        log.info("Listing quotes for business: {}", securityUtils.getCurrentUserBusinessId());
        UUID businessId = securityUtils.getCurrentUserBusinessId();
        
        Page<Quote> quotesPage = quoteRepository.findByBusinessId(businessId, pageable);
        return QuoteListResponse.fromPage(quotesPage.map(this::mapToQuoteResponse));
    }

    @Transactional(readOnly = true)
    public QuoteListResponse searchQuotes(QuoteSearchRequest searchRequest) {
        log.info("Searching quotes with filters: {}", searchRequest);
        UUID businessId = securityUtils.getCurrentUserBusinessId();

        Sort sort = Sort.by(Sort.Direction.fromString(searchRequest.getSortDirection()), searchRequest.getSortBy());
        Pageable pageable = PageRequest.of(searchRequest.getPage(), searchRequest.getSize(), sort);

        Page<Quote> quotesPage = quoteRepository.findByBusinessIdAndFilters(
                businessId,
                searchRequest.getSearchTerm(),
                searchRequest.getClientId(),
                searchRequest.getStatus(),
                searchRequest.getIssueDateFrom(),
                searchRequest.getIssueDateTo(),
                searchRequest.getValidUntilFrom(),
                searchRequest.getValidUntilTo(),
                searchRequest.getMinAmount(),
                searchRequest.getMaxAmount(),
                searchRequest.getIsFeatured(),
                searchRequest.getIsExpired(),
                pageable
        );

        return QuoteListResponse.fromPage(quotesPage.map(this::mapToQuoteResponse));
    }

    @Transactional(readOnly = true)
    public QuoteListResponse getQuotesByClient(UUID clientId, Pageable pageable) {
        log.info("Getting quotes for client: {}", clientId);
        UUID businessId = securityUtils.getCurrentUserBusinessId();
        
        Page<Quote> quotesPage = quoteRepository.findByBusinessIdAndClientId(businessId, clientId, pageable);
        return QuoteListResponse.fromPage(quotesPage.map(this::mapToQuoteResponse));
    }

    @Transactional(readOnly = true)
    public QuoteListResponse getQuotesByStatus(Quote.QuoteStatus status, Pageable pageable) {
        log.info("Getting quotes by status: {}", status);
        UUID businessId = securityUtils.getCurrentUserBusinessId();
        
        Page<Quote> quotesPage = quoteRepository.findByBusinessIdAndStatus(businessId, status, pageable);
        return QuoteListResponse.fromPage(quotesPage.map(this::mapToQuoteResponse));
    }

    @Transactional(readOnly = true)
    public QuoteStatsResponse getQuoteStats() {
        log.info("Retrieving quote statistics");
        UUID businessId = securityUtils.getCurrentUserBusinessId();

        QuoteStatsResponse stats = new QuoteStatsResponse();
        
        // Basic counts
        stats.setTotalQuotes(quoteRepository.countByBusinessId(businessId));
        stats.setDraftQuotes(quoteRepository.countByBusinessIdAndStatus(businessId, Quote.QuoteStatus.DRAFT));
        stats.setSentQuotes(quoteRepository.countByBusinessIdAndStatus(businessId, Quote.QuoteStatus.SENT));
        stats.setAcceptedQuotes(quoteRepository.countByBusinessIdAndStatus(businessId, Quote.QuoteStatus.ACCEPTED));
        stats.setRejectedQuotes(quoteRepository.countByBusinessIdAndStatus(businessId, Quote.QuoteStatus.REJECTED));
        stats.setExpiredQuotes(quoteRepository.countByBusinessIdAndStatus(businessId, Quote.QuoteStatus.EXPIRED));

        // Financial statistics
        stats.setTotalQuoteValue(quoteRepository.calculateTotalQuoteValue(businessId));
        stats.setAverageQuoteValue(quoteRepository.calculateAverageQuoteValue(businessId));
        stats.setAcceptedQuoteValue(quoteRepository.calculateTotalQuoteValueByStatus(businessId, Quote.QuoteStatus.ACCEPTED));

        // Acceptance rate
        Object[] acceptanceData = quoteRepository.calculateAcceptanceRate(businessId);
        if (acceptanceData != null && acceptanceData.length >= 2) {
            Long accepted = (Long) acceptanceData[0];
            Long total = (Long) acceptanceData[1];
            if (total > 0) {
                stats.setAcceptanceRate(BigDecimal.valueOf(accepted).divide(BigDecimal.valueOf(total), 4, java.math.RoundingMode.HALF_UP).multiply(BigDecimal.valueOf(100)));
            }
        }

        // Recent activity
        stats.setRecentQuotes(quoteRepository.countRecentQuotes(businessId, LocalDateTime.now().minusDays(30)));
        stats.setExpiringSoon(quoteRepository.countExpiringQuotes(businessId, LocalDate.now(), LocalDate.now().plusDays(7)));

        // Top clients
        List<Object[]> topClientsData = quoteRepository.findTopClientsByQuoteCount(businessId, PageRequest.of(0, 5));
        stats.setTopClients(topClientsData.stream().map(this::mapToClientQuoteStats).collect(Collectors.toList()));

        // Recent quotes
        List<Quote> recentQuotes = quoteRepository.findRecentQuotes(businessId, PageRequest.of(0, 5));
        stats.setRecentQuotesList(recentQuotes.stream().map(this::mapToQuoteResponse).collect(Collectors.toList()));

        // Expiring soon
        List<Quote> expiringSoon = quoteRepository.findQuotesExpiringSoon(businessId, LocalDate.now(), LocalDate.now().plusDays(7));
        stats.setExpiringSoonList(expiringSoon.stream().map(this::mapToQuoteResponse).collect(Collectors.toList()));

        return stats;
    }

    @Transactional
    public QuoteResponse updateQuoteStatus(UUID id, Quote.QuoteStatus status) {
        log.info("Updating quote status to: {}", status);
        UUID businessId = securityUtils.getCurrentUserBusinessId();
        UUID userId = securityUtils.getCurrentUserId();
        
        Quote quote = quoteRepository.findByIdAndBusinessId(id, businessId)
                .orElseThrow(() -> new IllegalArgumentException("Quote not found with ID: " + id));

        Quote.QuoteStatus oldStatus = quote.getStatus();
        
        // Use status service for validated transition
        statusService.updateQuoteStatus(quote, status, userId);
        Quote savedQuote = quoteRepository.save(quote);
        
        log.info("Quote status updated successfully from {} to {}", oldStatus, status);
        
        // Send WebSocket notification for status change
        try {
            QuoteResponse response = mapToQuoteResponse(savedQuote);
            webSocketService.notifyQuoteStatusChanged(businessId.toString(), response, oldStatus.toString(), status.toString());
        } catch (Exception e) {
            log.warn("Failed to send WebSocket notification for quote status change: {}", e.getMessage());
        }
        
        return mapToQuoteResponse(savedQuote);
    }

    /**
     * Send quote to client
     * Enterprise status transition with validation
     */
    @Transactional
    public QuoteResponse sendQuote(UUID id) {
        log.info("Sending quote: {}", id);
        UUID businessId = securityUtils.getCurrentUserBusinessId();
        UUID userId = securityUtils.getCurrentUserId();
        
        Quote quote = quoteRepository.findByIdAndBusinessId(id, businessId)
                .orElseThrow(() -> new IllegalArgumentException("Quote not found with ID: " + id));

        statusService.markAsSent(quote, userId);
        Quote savedQuote = quoteRepository.save(quote);
        
        log.info("Quote {} sent successfully", id);
        
        return mapToQuoteResponse(savedQuote);
    }

    /**
     * Accept quote (client action or admin on behalf)
     */
    @Transactional
    public QuoteResponse acceptQuote(UUID id) {
        log.info("Accepting quote: {}", id);
        UUID businessId = securityUtils.getCurrentUserBusinessId();
        UUID userId = securityUtils.getCurrentUserId();
        
        Quote quote = quoteRepository.findByIdAndBusinessId(id, businessId)
                .orElseThrow(() -> new IllegalArgumentException("Quote not found with ID: " + id));

        statusService.markAsAccepted(quote, userId);
        Quote savedQuote = quoteRepository.save(quote);
        
        log.info("Quote {} accepted successfully", id);
        
        return mapToQuoteResponse(savedQuote);
    }

    /**
     * Reject quote (client action or admin on behalf)
     */
    @Transactional
    public QuoteResponse rejectQuote(UUID id) {
        log.info("Rejecting quote: {}", id);
        UUID businessId = securityUtils.getCurrentUserBusinessId();
        UUID userId = securityUtils.getCurrentUserId();
        
        Quote quote = quoteRepository.findByIdAndBusinessId(id, businessId)
                .orElseThrow(() -> new IllegalArgumentException("Quote not found with ID: " + id));

        statusService.markAsRejected(quote, userId);
        Quote savedQuote = quoteRepository.save(quote);
        
        log.info("Quote {} rejected successfully", id);
        
        return mapToQuoteResponse(savedQuote);
    }

    /**
     * Cancel quote
     */
    @Transactional
    public QuoteResponse cancelQuote(UUID id) {
        log.info("Cancelling quote: {}", id);
        UUID businessId = securityUtils.getCurrentUserBusinessId();
        UUID userId = securityUtils.getCurrentUserId();
        
        Quote quote = quoteRepository.findByIdAndBusinessId(id, businessId)
                .orElseThrow(() -> new IllegalArgumentException("Quote not found with ID: " + id));

        statusService.markAsCancelled(quote, userId);
        Quote savedQuote = quoteRepository.save(quote);
        
        log.info("Quote {} cancelled successfully", id);
        
        return mapToQuoteResponse(savedQuote);
    }

    // Private helper methods
    private QuoteItem createQuoteItem(Quote quote, CreateQuoteItemRequest itemRequest) {
        QuoteItem item = new QuoteItem();
        item.setQuoteId(quote.getId()); // This will now have a valid ID since quote was saved first
        item.setProductId(itemRequest.getProductId());
        item.setDescription(itemRequest.getDescription());
        item.setQuantity(itemRequest.getQuantity());
        item.setUnitPrice(itemRequest.getUnitPrice());
        item.setVatRate(itemRequest.getVatRate());
        item.setSortOrder(itemRequest.getSortOrder());
        item.setUnit(itemRequest.getUnit());
        item.setNotes(itemRequest.getNotes());
        item.calculateLineTotal();
        return item;
    }

    private void updateQuoteItems(Quote quote, List<UpdateQuoteItemRequest> itemRequests) {
        // Clear existing items
        quote.getItems().clear();
        quoteItemRepository.deleteByQuoteId(quote.getId());

        // Add new items
        for (UpdateQuoteItemRequest itemRequest : itemRequests) {
            QuoteItem item = new QuoteItem();
            if (itemRequest.getId() != null) {
                item.setId(itemRequest.getId());
            }
            item.setQuoteId(quote.getId());
            item.setProductId(itemRequest.getProductId());
            item.setDescription(itemRequest.getDescription());
            item.setQuantity(itemRequest.getQuantity());
            item.setUnitPrice(itemRequest.getUnitPrice());
            item.setVatRate(itemRequest.getVatRate());
            item.setSortOrder(itemRequest.getSortOrder());
            item.setUnit(itemRequest.getUnit());
            item.setNotes(itemRequest.getNotes());
            item.calculateLineTotal();
            quote.addItem(item);
        }
    }

    private QuoteResponse mapToQuoteResponse(Quote quote) {
        QuoteResponse response = new QuoteResponse();
        response.setId(quote.getId());
        response.setBusinessId(quote.getBusinessId());
        response.setClientId(quote.getClientId());
        
        // Fetch and set client details
        try {
            clientRepository.findByIdAndBusinessId(quote.getClientId(), quote.getBusinessId())
                .ifPresent(client -> {
                    response.setClientName(client.getName());
                    response.setClientEmail(client.getEmail());
                });
        } catch (Exception e) {
            log.warn("Failed to fetch client details for quote {}: {}", quote.getId(), e.getMessage());
            // Continue without client details rather than failing
        }
        
        response.setQuoteNumber(quote.getQuoteNumber());
        response.setIssueDate(quote.getIssueDate());
        response.setValidUntil(quote.getValidUntil());
        response.setStatus(quote.getStatus());
        response.setStatusDisplayName(quote.getStatusDisplayName());
        response.setSubtotal(quote.getSubtotal());
        response.setTotalVat(quote.getTotalVat());
        response.setTotalAmount(quote.getTotalAmount());
        response.setNotes(quote.getNotes());
        response.setTermsConditions(quote.getTermsConditions());
        response.setDeliveryAddress(quote.getDeliveryAddress());
        response.setIsFeatured(quote.getIsFeatured());
        response.setArchived(quote.getArchived());
        response.setArchivedAt(quote.getArchivedAt());
        response.setArchivedBy(quote.getArchivedBy());
        response.setWeight(quote.getWeight());
        response.setDimensions(quote.getDimensions());
        response.setCreatedAt(quote.getCreatedAt());
        response.setUpdatedAt(quote.getUpdatedAt());
        response.setIsExpired(quote.isExpired());
        response.setDaysUntilExpiration(quote.getDaysUntilExpiration());
        response.setCanBeConvertedToInvoice(quote.canBeConvertedToInvoice());
        response.setCanBeSent(quote.canBeSent());
        response.setCanBeAccepted(quote.canBeAccepted());
        response.setCanBeRejected(quote.canBeRejected());

        // Map items
        response.setItems(quote.getItems().stream()
                .map(this::mapToQuoteItemResponse)
                .collect(Collectors.toList()));

        return response;
    }

    private QuoteItemResponse mapToQuoteItemResponse(QuoteItem item) {
        QuoteItemResponse response = new QuoteItemResponse();
        response.setId(item.getId());
        response.setQuoteId(item.getQuoteId());
        response.setProductId(item.getProductId());
        response.setDescription(item.getDescription());
        response.setQuantity(item.getQuantity());
        response.setFormattedQuantity(item.getFormattedQuantity());
        response.setUnitPrice(item.getUnitPrice());
        response.setFormattedUnitPrice(item.getFormattedUnitPrice());
        response.setVatRate(item.getVatRate());
        response.setLineTotal(item.getLineTotal());
        response.setFormattedLineTotal(item.getFormattedLineTotal());
        response.setVatAmount(item.getVatAmount());
        response.setFormattedVatAmount(item.getFormattedVatAmount());
        response.setTotalAmount(item.getTotalAmount());
        response.setFormattedTotalAmount(item.getFormattedTotalAmount());
        response.setSortOrder(item.getSortOrder());
        response.setUnit(item.getUnit());
        response.setNotes(item.getNotes());
        response.setCreatedAt(item.getCreatedAt());
        response.setItemSummary(item.getItemSummary());
        response.setHasProduct(item.hasProduct());
        response.setIsValid(item.isValid());
        return response;
    }

    private QuoteStatsResponse.ClientQuoteStats mapToClientQuoteStats(Object[] data) {
        QuoteStatsResponse.ClientQuoteStats stats = new QuoteStatsResponse.ClientQuoteStats();
        stats.setClientId(data[0].toString());
        stats.setQuoteCount((Long) data[1]);
        stats.setTotalValue((BigDecimal) data[2]);
        stats.setAverageValue((BigDecimal) data[3]);
        return stats;
    }
}
