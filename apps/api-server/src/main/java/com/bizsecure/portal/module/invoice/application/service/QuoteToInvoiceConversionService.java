package com.bizsecure.portal.module.invoice.application.service;

import com.bizsecure.portal.module.business.application.service.AtomicNumberingService;
import com.bizsecure.portal.entity.NumberingSequence;
import com.bizsecure.portal.module.invoice.application.dto.ConvertQuoteToInvoiceRequest;
import com.bizsecure.portal.module.invoice.infrastructure.persistence.entity.InvoiceEntity;
import com.bizsecure.portal.module.invoice.infrastructure.persistence.entity.InvoiceItemEntity;
import com.bizsecure.portal.module.invoice.infrastructure.persistence.repository.InvoiceJpaRepository;
import com.bizsecure.portal.module.quote.domain.entity.Quote;
import com.bizsecure.portal.module.quote.domain.entity.QuoteItem;
import com.bizsecure.portal.module.quote.infrastructure.persistence.repository.QuoteRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.UUID;

/**
 * Quote-to-Invoice Conversion Service
 * 
 * Handles conversion of accepted quotes into invoices with proper validation,
 * data copying, and transactional integrity.
 * 
 * Business Rules:
 * - Only ACCEPTED quotes can be converted
 * - Quotes cannot be converted multiple times (idempotency)
 * - Invoice number is generated via AtomicNumberingService
 * - All quote items are copied to invoice items
 * - Quote is marked as converted with invoice reference
 * - Conversion is atomic (all-or-nothing)
 * 
 * @author BizSecure Engineering Team
 */
@Service
public class QuoteToInvoiceConversionService {
    
    private static final Logger logger = LoggerFactory.getLogger(QuoteToInvoiceConversionService.class);
    private static final int DEFAULT_PAYMENT_TERM_DAYS_MOROCCO = 60; // Morocco B2B standard
    
    private final QuoteRepository quoteRepository;
    private final InvoiceJpaRepository invoiceRepository;
    private final AtomicNumberingService numberingService;
    
    public QuoteToInvoiceConversionService(
            QuoteRepository quoteRepository,
            InvoiceJpaRepository invoiceRepository,
            AtomicNumberingService numberingService) {
        this.quoteRepository = quoteRepository;
        this.invoiceRepository = invoiceRepository;
        this.numberingService = numberingService;
    }
    
    /**
     * Convert quote to invoice
     * 
     * @param quoteId Quote to convert
     * @param request Conversion options (optional overrides)
     * @param businessId Business context
     * @param userId User performing the conversion
     * @return Created invoice
     * @throws IllegalStateException if quote cannot be converted
     * @throws IllegalArgumentException if quote not found
     */
    @Transactional
    public InvoiceEntity convertQuoteToInvoice(
            UUID quoteId,
            ConvertQuoteToInvoiceRequest request,
            UUID businessId,
            UUID userId) {
        
        logger.info("Converting quote {} to invoice for business {} by user {}", 
                   quoteId, businessId, userId);
        
        // 1. Validate quote exists and belongs to business
        Quote quote = quoteRepository.findById(quoteId)
                .orElseThrow(() -> new IllegalArgumentException("Quote not found: " + quoteId));
        
        if (!quote.getBusinessId().equals(businessId)) {
            throw new IllegalArgumentException("Quote does not belong to this business");
        }
        
        // 2. Check if already converted (idempotency)
        if (Boolean.TRUE.equals(quote.getConvertedToInvoice()) && quote.getInvoiceId() != null) {
            logger.info("Quote {} already converted to invoice {}", quoteId, quote.getInvoiceId());
            return invoiceRepository.findById(quote.getInvoiceId())
                    .orElseThrow(() -> new IllegalStateException(
                        "Quote marked as converted but invoice not found: " + quote.getInvoiceId()));
        }
        
        // 3. Validate quote status
        if (quote.getStatus() != Quote.QuoteStatus.ACCEPTED) {
            throw new IllegalStateException(
                String.format("Cannot convert quote with status %s. Only ACCEPTED quotes can be converted.",
                             quote.getStatus()));
        }
        
        // 4. Check if quote is expired
        if (quote.isExpired()) {
            throw new IllegalStateException("Cannot convert expired quote");
        }
        
        // 5. Generate invoice number
        String invoiceNumber = numberingService.getNextNumber(businessId, NumberingSequence.SequenceType.INVOICE);
        logger.debug("Generated invoice number: {}", invoiceNumber);
        
        // 6. Create invoice entity
        InvoiceEntity invoice = createInvoiceFromQuote(quote, invoiceNumber, request, userId);
        
        // 7. Copy quote items to invoice items
        copyQuoteItemsToInvoice(quote, invoice);
        
        // 8. Save invoice
        invoice = invoiceRepository.save(invoice);
        logger.info("Created invoice {} from quote {}", invoice.getId(), quoteId);
        
        // 9. Mark quote as converted
        quote.setConvertedToInvoice(true);
        quote.setInvoiceId(invoice.getId());
        quote.setConvertedAt(LocalDateTime.now());
        quoteRepository.save(quote);
        logger.info("Marked quote {} as converted to invoice {}", quoteId, invoice.getId());
        
        return invoice;
    }
    
    /**
     * Create invoice entity from quote
     */
    private InvoiceEntity createInvoiceFromQuote(
            Quote quote,
            String invoiceNumber,
            ConvertQuoteToInvoiceRequest request,
            UUID userId) {
        
        InvoiceEntity invoice = new InvoiceEntity();
        invoice.setBusinessId(quote.getBusinessId());
        invoice.setClientId(quote.getClientId());
        invoice.setQuoteId(quote.getId());
        invoice.setInvoiceNumber(invoiceNumber);
        
        // Set dates
        LocalDate issueDate = request.getIssueDate() != null ? request.getIssueDate() : LocalDate.now();
        invoice.setIssueDate(issueDate);
        
        // Calculate or use provided due date
        LocalDate dueDate = calculateDueDate(request, issueDate);
        invoice.setDueDate(dueDate);
        
        // Set financial data from quote
        invoice.setSubtotal(quote.getSubtotal());
        invoice.setTotalVat(quote.getTotalVat());
        invoice.setTotalAmount(quote.getTotalAmount());
        invoice.setPaidAmount(java.math.BigDecimal.ZERO);
        invoice.setCurrency(quote.getCurrency());
        
        // Set status
        invoice.setStatus(InvoiceEntity.InvoiceStatus.DRAFT);
        invoice.setStatusChangedAt(LocalDateTime.now());
        invoice.setStatusChangedBy(userId);
        
        // Set payment terms
        String paymentTerms = determinePaymentTerms(request);
        invoice.setPaymentTerms(paymentTerms);
        
        // Set notes (merge quote notes with conversion notes)
        String notes = buildInvoiceNotes(quote, request);
        invoice.setNotes(notes);
        
        // Copy terms and conditions
        invoice.setTerms(quote.getTermsConditions());
        
        // Set audit fields
        invoice.setLastModifiedBy(userId);
        
        logger.debug("Created invoice entity from quote: invoiceNumber={}, dueDate={}, amount={}",
                    invoiceNumber, dueDate, invoice.getTotalAmount());
        
        return invoice;
    }
    
    /**
     * Calculate due date based on request or payment terms
     */
    private LocalDate calculateDueDate(ConvertQuoteToInvoiceRequest request, LocalDate issueDate) {
        // Use provided due date if available
        if (request.getDueDate() != null) {
            return request.getDueDate();
        }
        
        // Calculate from payment term days
        if (request.getPaymentTermDays() != null && request.getPaymentTermDays() > 0) {
            return issueDate.plusDays(request.getPaymentTermDays());
        }
        
        // Default to Morocco B2B standard (60 days)
        return issueDate.plusDays(DEFAULT_PAYMENT_TERM_DAYS_MOROCCO);
    }
    
    /**
     * Determine payment terms text
     */
    private String determinePaymentTerms(ConvertQuoteToInvoiceRequest request) {
        if (request.getPaymentTerms() != null && !request.getPaymentTerms().isBlank()) {
            return request.getPaymentTerms();
        }
        
        if (request.getPaymentTermDays() != null) {
            return "NET" + request.getPaymentTermDays();
        }
        
        return "NET" + DEFAULT_PAYMENT_TERM_DAYS_MOROCCO;
    }
    
    /**
     * Build invoice notes from quote and conversion request
     */
    private String buildInvoiceNotes(Quote quote, ConvertQuoteToInvoiceRequest request) {
        StringBuilder notes = new StringBuilder();
        
        // Add conversion reference
        notes.append("Converted from Quote #").append(quote.getQuoteNumber());
        
        // Add quote notes if present
        if (quote.getNotes() != null && !quote.getNotes().isBlank()) {
            notes.append("\n\nOriginal Quote Notes:\n").append(quote.getNotes());
        }
        
        // Add conversion notes if provided
        if (request.getNotes() != null && !request.getNotes().isBlank()) {
            notes.append("\n\n").append(request.getNotes());
        }
        
        return notes.toString();
    }
    
    /**
     * Copy quote items to invoice items
     */
    private void copyQuoteItemsToInvoice(Quote quote, InvoiceEntity invoice) {
        if (quote.getItems() == null || quote.getItems().isEmpty()) {
            throw new IllegalStateException("Quote has no items to convert");
        }
        
        for (QuoteItem quoteItem : quote.getItems()) {
            InvoiceItemEntity invoiceItem = new InvoiceItemEntity();
            invoiceItem.setInvoice(invoice);
            invoiceItem.setProductId(quoteItem.getProductId());
            invoiceItem.setDescription(quoteItem.getDescription());
            invoiceItem.setQuantity(quoteItem.getQuantity());
            invoiceItem.setUnitPrice(quoteItem.getUnitPrice());
            invoiceItem.setVatRate(quoteItem.getVatRate());
            invoiceItem.setLineTotal(quoteItem.getLineTotal());
            invoiceItem.setSortOrder(quoteItem.getSortOrder());
            
            invoice.getItems().add(invoiceItem);
        }
        
        logger.debug("Copied {} items from quote to invoice", quote.getItems().size());
    }
}

