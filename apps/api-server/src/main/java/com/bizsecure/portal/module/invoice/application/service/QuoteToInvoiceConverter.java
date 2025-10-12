package com.bizsecure.portal.module.invoice.application.service;

import com.bizsecure.portal.module.invoice.application.dto.CreateInvoiceFromQuoteRequest;
import com.bizsecure.portal.module.invoice.domain.entity.Invoice;
import com.bizsecure.portal.module.invoice.domain.entity.InvoiceItem;
import com.bizsecure.portal.module.invoice.domain.valueobject.InvoiceNumber;
import com.bizsecure.portal.module.invoice.domain.valueobject.Money;
import com.bizsecure.portal.module.quote.domain.entity.Quote;
import com.bizsecure.portal.module.quote.domain.entity.QuoteItem;
import com.bizsecure.portal.module.quote.infrastructure.persistence.repository.QuoteRepository;
import com.bizsecure.portal.module.product.application.service.ProductService;
import com.bizsecure.portal.module.product.application.dto.ProductResponse;
import com.bizsecure.portal.entity.ProductType;
import com.bizsecure.portal.websocket.service.WebSocketService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;

/**
 * Service for converting quotes to invoices
 * Handles stock validation, item conversion, and business rules
 */
@Service
@Transactional
public class QuoteToInvoiceConverter {
    
    private static final Logger logger = LoggerFactory.getLogger(QuoteToInvoiceConverter.class);
    
    @Autowired
    private QuoteRepository quoteRepository;
    
    @Autowired
    private InvoiceNumberingService invoiceNumberingService;
    
    @Autowired
    private ProductService productService;
    
    @Autowired
    private InvoiceStatusService invoiceStatusService;
    
    @Autowired
    private WebSocketService webSocketService;
    
    /**
     * Convert a quote to an invoice
     */
    public Invoice convertQuoteToInvoice(UUID quoteId, CreateInvoiceFromQuoteRequest request, UUID userId) {
        logger.info("Converting quote {} to invoice", quoteId);
        
        // 1. Fetch and validate quote
        Quote quote = validateAndFetchQuote(quoteId);
        
        // 2. Validate stock availability for products
        validateStockAvailability(quote);
        
        // 3. Generate invoice number
        InvoiceNumber invoiceNumber = invoiceNumberingService.generateInvoiceNumber(
            quote.getBusinessId(), 
            LocalDate.now()
        );
        
        // 4. Create invoice from quote
        Invoice invoice = createInvoiceFromQuote(quote, invoiceNumber, request);
        
        // 5. Convert quote items to invoice items
        convertQuoteItemsToInvoiceItems(quote, invoice);
        
        // 6. Update quote status to CONVERTED
        updateQuoteStatus(quote, userId);
        
        // 7. Send WebSocket notifications
        try {
            // Send quote conversion notification
            webSocketService.notifyQuoteConvertedToInvoice(quote.getBusinessId().toString(), quote, invoice);
            
            // Send invoice created notification
            webSocketService.notifyInvoiceCreated(quote.getBusinessId().toString(), invoice);
        } catch (Exception e) {
            logger.warn("Failed to send WebSocket notifications for quote conversion: {}", e.getMessage());
        }
        
        logger.info("Successfully converted quote {} to invoice {}", quoteId, invoice.getId());
        
        return invoice;
    }
    
    /**
     * Validate and fetch quote
     */
    private Quote validateAndFetchQuote(UUID quoteId) {
        Quote quote = quoteRepository.findById(quoteId)
            .orElseThrow(() -> new IllegalArgumentException("Quote not found with ID: " + quoteId));
        
        // Validate quote can be converted
        if (!quote.canBeConvertedToInvoice()) {
            throw new IllegalStateException(
                String.format("Quote %s cannot be converted to invoice. Status: %s, Expired: %s", 
                            quoteId, quote.getStatus(), quote.isExpired()));
        }
        
        // Validate quote has items
        if (quote.getItems().isEmpty()) {
            throw new IllegalStateException("Quote must have at least one item to be converted to invoice");
        }
        
        return quote;
    }
    
    /**
     * Validate stock availability for products in the quote
     */
    private void validateStockAvailability(Quote quote) {
        logger.info("Validating stock availability for quote {}", quote.getId());
        
        for (QuoteItem quoteItem : quote.getItems()) {
            if (quoteItem.hasProduct()) {
                try {
                    // Get product to check stock
                    ProductResponse product = productService.getProductById(quoteItem.getProductId());
                    
                    // Check if product requires stock management
                    if (product.getType() == ProductType.PRODUCT) {
                        // Check if sufficient stock is available
                        if (product.getStockQuantity() < quoteItem.getQuantity().intValue()) {
                            throw new IllegalStateException(
                                String.format("Insufficient stock for product %s. Required: %s, Available: %d", 
                                            product.getName(), 
                                            quoteItem.getQuantity(), 
                                            product.getStockQuantity()));
                        }
                        
                        logger.debug("Stock validation passed for product {}: {} available, {} required", 
                                   product.getName(), product.getStockQuantity(), quoteItem.getQuantity());
                    }
                } catch (Exception e) {
                    logger.error("Error validating stock for product {}: {}", quoteItem.getProductId(), e.getMessage());
                    throw new RuntimeException("Stock validation failed: " + e.getMessage(), e);
                }
            }
        }
        
        logger.info("Stock validation completed successfully for quote {}", quote.getId());
    }
    
    /**
     * Create invoice from quote data
     */
    private Invoice createInvoiceFromQuote(Quote quote, InvoiceNumber invoiceNumber, CreateInvoiceFromQuoteRequest request) {
        logger.info("Creating invoice from quote {}", quote.getId());
        
        // Create invoice with quote data
        Invoice invoice = new Invoice();
        invoice.setBusinessId(quote.getBusinessId());
        invoice.setClientId(quote.getClientId());
        invoice.setQuoteId(quote.getId()); // Link to original quote
        invoice.setInvoiceNumber(invoiceNumber);
        invoice.setIssueDate(LocalDate.now());
        invoice.setDueDate(request.getDueDate() != null ? request.getDueDate() : LocalDate.now().plusDays(30));
        invoice.setStatus(com.bizsecure.portal.module.invoice.domain.valueobject.InvoiceStatus.DRAFT);
        
        // Copy quote data to invoice
        invoice.setNotes(request.getNotes() != null ? request.getNotes() : quote.getNotes());
        invoice.setPaymentTerms(request.getPaymentTerms() != null ? request.getPaymentTerms() : quote.getTermsConditions());
        
        // Set totals (will be recalculated when items are added)
        invoice.setSubtotal(Money.zero());
        invoice.setTotalVat(Money.zero());
        invoice.setTotalAmount(Money.zero());
        invoice.setPaidAmount(Money.zero());
        
        return invoice;
    }
    
    /**
     * Convert quote items to invoice items
     */
    private void convertQuoteItemsToInvoiceItems(Quote quote, Invoice invoice) {
        logger.info("Converting {} quote items to invoice items", quote.getItems().size());
        
        for (QuoteItem quoteItem : quote.getItems()) {
            // Create invoice item from quote item
            InvoiceItem invoiceItem = new InvoiceItem();
            invoiceItem.setProductId(quoteItem.getProductId());
            invoiceItem.setDescription(quoteItem.getDescription());
            invoiceItem.setQuantity(quoteItem.getQuantity());
            invoiceItem.setUnitPrice(new Money(quoteItem.getUnitPrice()));
            invoiceItem.setVatRate(quoteItem.getVatRate());
            invoiceItem.setSortOrder(quoteItem.getSortOrder());
            
            // Add item to invoice (this will trigger total recalculation)
            invoice.addItem(invoiceItem);
            
            logger.debug("Converted quote item: {} to invoice item", quoteItem.getDescription());
        }
        
        logger.info("Successfully converted {} items from quote to invoice", quote.getItems().size());
    }
    
    /**
     * Update quote status to indicate it has been converted
     */
    private void updateQuoteStatus(Quote quote, UUID userId) {
        logger.info("Updating quote {} status to CONVERTED", quote.getId());
        
        // Update quote status to indicate conversion
        // Note: We might need to add a CONVERTED status to QuoteStatus enum
        // For now, we'll mark it as ACCEPTED since it's been converted to invoice
        quote.setStatus(Quote.QuoteStatus.ACCEPTED);
        
        // Save the updated quote
        quoteRepository.save(quote);
        
        logger.info("Quote {} status updated to ACCEPTED (converted to invoice)", quote.getId());
    }
    
    /**
     * Check if a quote can be converted to invoice
     */
    public boolean canConvertQuoteToInvoice(UUID quoteId) {
        try {
            Quote quote = quoteRepository.findById(quoteId)
                .orElseThrow(() -> new IllegalArgumentException("Quote not found with ID: " + quoteId));
            
            return quote.canBeConvertedToInvoice() && !quote.getItems().isEmpty();
        } catch (Exception e) {
            logger.error("Error checking if quote {} can be converted: {}", quoteId, e.getMessage());
            return false;
        }
    }
    
    /**
     * Get conversion summary for a quote
     */
    public QuoteConversionSummary getConversionSummary(UUID quoteId) {
        Quote quote = quoteRepository.findById(quoteId)
            .orElseThrow(() -> new IllegalArgumentException("Quote not found with ID: " + quoteId));
        
        boolean canConvert = canConvertQuoteToInvoice(quoteId);
        int itemCount = quote.getItems().size();
        int productItemCount = (int) quote.getItems().stream()
            .filter(QuoteItem::hasProduct)
            .count();
        
        return new QuoteConversionSummary(
            quoteId,
            quote.getQuoteNumber(),
            canConvert,
            itemCount,
            productItemCount,
            quote.getTotalAmount(),
            quote.getStatus().getDisplayName()
        );
    }
    
    /**
     * Quote conversion summary data class
     */
    public static class QuoteConversionSummary {
        private final UUID quoteId;
        private final String quoteNumber;
        private final boolean canConvert;
        private final int totalItems;
        private final int productItems;
        private final BigDecimal totalAmount;
        private final String status;
        
        public QuoteConversionSummary(UUID quoteId, String quoteNumber, boolean canConvert, 
                                    int totalItems, int productItems, BigDecimal totalAmount, String status) {
            this.quoteId = quoteId;
            this.quoteNumber = quoteNumber;
            this.canConvert = canConvert;
            this.totalItems = totalItems;
            this.productItems = productItems;
            this.totalAmount = totalAmount;
            this.status = status;
        }
        
        // Getters
        public UUID getQuoteId() { return quoteId; }
        public String getQuoteNumber() { return quoteNumber; }
        public boolean isCanConvert() { return canConvert; }
        public int getTotalItems() { return totalItems; }
        public int getProductItems() { return productItems; }
        public BigDecimal getTotalAmount() { return totalAmount; }
        public String getStatus() { return status; }
    }
}
