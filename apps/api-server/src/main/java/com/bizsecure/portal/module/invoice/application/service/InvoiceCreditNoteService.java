package com.bizsecure.portal.module.invoice.application.service;

import com.bizsecure.portal.module.invoice.application.dto.CreateCreditNoteRequest;
import com.bizsecure.portal.module.invoice.domain.entity.Invoice;
import com.bizsecure.portal.module.invoice.domain.entity.InvoiceItem;
import com.bizsecure.portal.module.invoice.domain.valueobject.InvoiceNumber;
import com.bizsecure.portal.module.invoice.domain.valueobject.InvoiceStatus;
import com.bizsecure.portal.module.invoice.domain.valueobject.Money;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

/**
 * Service for managing credit notes (Avoirs)
 * Handles credit note creation, stock restoration, and business rules
 */
@Service
@Transactional
public class InvoiceCreditNoteService {
    
    private static final Logger logger = LoggerFactory.getLogger(InvoiceCreditNoteService.class);
    
    @Autowired
    private InvoiceNumberingService invoiceNumberingService;
    
    @Autowired
    private InvoiceStatusService invoiceStatusService;
    
    @Autowired
    private InvoiceStockService invoiceStockService;
    
    /**
     * Create a credit note (avoir) from an invoice
     */
    public Invoice createCreditNote(Invoice originalInvoice, CreateCreditNoteRequest request, UUID userId) {
        logger.info("Creating credit note for invoice {}", originalInvoice.getId());
        
        // Validate original invoice can have credit note
        validateCreditNoteCreation(originalInvoice);
        
        // Generate credit note number
        InvoiceNumber creditNoteNumber = invoiceNumberingService.generateInvoiceNumber(
            originalInvoice.getBusinessId(), 
            LocalDate.now()
        );
        
        // Create credit note invoice
        Invoice creditNote = createCreditNoteInvoice(originalInvoice, creditNoteNumber, request);
        
        // Convert invoice items to credit note items
        convertInvoiceItemsToCreditNoteItems(originalInvoice, creditNote, request);
        
        // Update original invoice status
        updateOriginalInvoiceStatus(originalInvoice, userId);
        
        // Restore stock if requested
        if (request.isRestoreStock()) {
            invoiceStockService.restoreStockForInvoice(originalInvoice, userId, "credit_note");
        }
        
        logger.info("Successfully created credit note {} for invoice {}", 
                   creditNote.getId(), originalInvoice.getId());
        
        return creditNote;
    }
    
    /**
     * Create a partial credit note for specific items
     */
    public Invoice createPartialCreditNote(Invoice originalInvoice, CreateCreditNoteRequest request, 
                                         List<UUID> itemIds, UUID userId) {
        logger.info("Creating partial credit note for invoice {} with {} items", 
                   originalInvoice.getId(), itemIds.size());
        
        // Validate original invoice can have credit note
        validateCreditNoteCreation(originalInvoice);
        
        // Generate credit note number
        InvoiceNumber creditNoteNumber = invoiceNumberingService.generateInvoiceNumber(
            originalInvoice.getBusinessId(), 
            LocalDate.now()
        );
        
        // Create credit note invoice
        Invoice creditNote = createCreditNoteInvoice(originalInvoice, creditNoteNumber, request);
        
        // Convert specific items to credit note items
        convertSpecificItemsToCreditNoteItems(originalInvoice, creditNote, itemIds, request);
        
        // Update original invoice status if fully credited
        if (isFullyCredited(originalInvoice, itemIds)) {
            updateOriginalInvoiceStatus(originalInvoice, userId);
        }
        
        // Restore stock for specific items if requested
        if (request.isRestoreStock()) {
            restoreStockForSpecificItems(originalInvoice, itemIds, userId);
        }
        
        logger.info("Successfully created partial credit note {} for invoice {}", 
                   creditNote.getId(), originalInvoice.getId());
        
        return creditNote;
    }
    
    /**
     * Validate that credit note can be created for the invoice
     */
    private void validateCreditNoteCreation(Invoice invoice) {
        // Only paid invoices can have credit notes
        if (invoice.getStatus() != InvoiceStatus.PAID) {
            throw new IllegalStateException("Only paid invoices can have credit notes");
        }
        
        // Check if invoice already has a credit note
        if (invoice.getStatus() == InvoiceStatus.CREDIT_NOTE) {
            throw new IllegalStateException("Invoice already has a credit note");
        }
        
        // Validate invoice has items
        if (invoice.getItems().isEmpty()) {
            throw new IllegalStateException("Invoice must have items to create credit note");
        }
    }
    
    /**
     * Create credit note invoice from original invoice
     */
    private Invoice createCreditNoteInvoice(Invoice originalInvoice, InvoiceNumber creditNoteNumber, 
                                          CreateCreditNoteRequest request) {
        logger.info("Creating credit note invoice from original invoice {}", originalInvoice.getId());
        
        Invoice creditNote = new Invoice();
        creditNote.setBusinessId(originalInvoice.getBusinessId());
        creditNote.setClientId(originalInvoice.getClientId());
        creditNote.setQuoteId(originalInvoice.getQuoteId()); // Link to same quote if exists
        creditNote.setInvoiceNumber(creditNoteNumber);
        creditNote.setIssueDate(LocalDate.now());
        creditNote.setDueDate(LocalDate.now()); // Credit notes are typically due immediately
        creditNote.setStatus(InvoiceStatus.CREDIT_NOTE);
        
        // Set credit note specific data
        creditNote.setNotes(request.getNotes() != null ? request.getNotes() : 
                           "Credit note for invoice " + originalInvoice.getInvoiceNumber());
        creditNote.setPaymentTerms("Credit note - no payment required");
        
        // Initialize totals (will be calculated when items are added)
        creditNote.setSubtotal(Money.zero());
        creditNote.setTotalVat(Money.zero());
        creditNote.setTotalAmount(Money.zero());
        creditNote.setPaidAmount(Money.zero());
        
        return creditNote;
    }
    
    /**
     * Convert all invoice items to credit note items
     */
    private void convertInvoiceItemsToCreditNoteItems(Invoice originalInvoice, Invoice creditNote, 
                                                    CreateCreditNoteRequest request) {
        logger.info("Converting {} invoice items to credit note items", originalInvoice.getItems().size());
        
        for (InvoiceItem originalItem : originalInvoice.getItems()) {
            // Create credit note item (negative amounts)
            InvoiceItem creditNoteItem = new InvoiceItem();
            creditNoteItem.setProductId(originalItem.getProductId());
            creditNoteItem.setDescription(originalItem.getDescription());
            creditNoteItem.setQuantity(originalItem.getQuantity().negate()); // Negative quantity
            creditNoteItem.setUnitPrice(originalItem.getUnitPrice());
            creditNoteItem.setVatRate(originalItem.getVatRate());
            creditNoteItem.setSortOrder(originalItem.getSortOrder());
            
            // Add item to credit note
            creditNote.addItem(creditNoteItem);
            
            logger.debug("Converted invoice item: {} to credit note item", originalItem.getDescription());
        }
        
        logger.info("Successfully converted {} items from invoice to credit note", originalInvoice.getItems().size());
    }
    
    /**
     * Convert specific items to credit note items
     */
    private void convertSpecificItemsToCreditNoteItems(Invoice originalInvoice, Invoice creditNote, 
                                                     List<UUID> itemIds, CreateCreditNoteRequest request) {
        logger.info("Converting {} specific items to credit note items", itemIds.size());
        
        for (InvoiceItem originalItem : originalInvoice.getItems()) {
            if (itemIds.contains(originalItem.getId())) {
                // Create credit note item (negative amounts)
                InvoiceItem creditNoteItem = new InvoiceItem();
                creditNoteItem.setProductId(originalItem.getProductId());
                creditNoteItem.setDescription(originalItem.getDescription());
                creditNoteItem.setQuantity(originalItem.getQuantity().negate()); // Negative quantity
                creditNoteItem.setUnitPrice(originalItem.getUnitPrice());
                creditNoteItem.setVatRate(originalItem.getVatRate());
                creditNoteItem.setSortOrder(originalItem.getSortOrder());
                
                // Add item to credit note
                creditNote.addItem(creditNoteItem);
                
                logger.debug("Converted specific invoice item: {} to credit note item", originalItem.getDescription());
            }
        }
        
        logger.info("Successfully converted {} specific items from invoice to credit note", itemIds.size());
    }
    
    /**
     * Update original invoice status
     */
    private void updateOriginalInvoiceStatus(Invoice originalInvoice, UUID userId) {
        logger.info("Updating original invoice {} status to CREDIT_NOTE", originalInvoice.getId());
        
        invoiceStatusService.createCreditNote(originalInvoice, userId);
    }
    
    /**
     * Check if invoice is fully credited
     */
    private boolean isFullyCredited(Invoice originalInvoice, List<UUID> itemIds) {
        return itemIds.size() == originalInvoice.getItems().size();
    }
    
    /**
     * Restore stock for specific items
     */
    private void restoreStockForSpecificItems(Invoice originalInvoice, List<UUID> itemIds, UUID userId) {
        logger.info("Restoring stock for {} specific items", itemIds.size());
        
        // Create a temporary invoice with only the specific items for stock restoration
        Invoice tempInvoice = new Invoice();
        tempInvoice.setBusinessId(originalInvoice.getBusinessId());
        tempInvoice.setInvoiceNumber(originalInvoice.getInvoiceNumber());
        
        for (InvoiceItem originalItem : originalInvoice.getItems()) {
            if (itemIds.contains(originalItem.getId())) {
                tempInvoice.addItem(originalItem);
            }
        }
        
        // Restore stock for the specific items
        invoiceStockService.restoreStockForInvoice(tempInvoice, userId, "partial_credit_note");
    }
    
    /**
     * Check if invoice can have credit note
     */
    public boolean canCreateCreditNote(Invoice invoice) {
        try {
            validateCreditNoteCreation(invoice);
            return true;
        } catch (Exception e) {
            logger.warn("Invoice {} cannot have credit note: {}", invoice.getId(), e.getMessage());
            return false;
        }
    }
    
    /**
     * Get credit note summary for an invoice
     */
    public CreditNoteSummary getCreditNoteSummary(Invoice invoice) {
        boolean canCreateCreditNote = canCreateCreditNote(invoice);
        int totalItems = invoice.getItems().size();
        int productItems = (int) invoice.getItems().stream()
            .filter(item -> item.getProductId() != null)
            .count();
        
        return new CreditNoteSummary(
            invoice.getId(),
            invoice.getInvoiceNumber().toString(),
            canCreateCreditNote,
            totalItems,
            productItems,
            invoice.getTotalAmount(),
            invoice.getStatus().getDisplayName()
        );
    }
    
    /**
     * Credit note summary data class
     */
    public static class CreditNoteSummary {
        private final UUID invoiceId;
        private final String invoiceNumber;
        private final boolean canCreateCreditNote;
        private final int totalItems;
        private final int productItems;
        private final Money totalAmount;
        private final String status;
        
        public CreditNoteSummary(UUID invoiceId, String invoiceNumber, boolean canCreateCreditNote, 
                               int totalItems, int productItems, Money totalAmount, String status) {
            this.invoiceId = invoiceId;
            this.invoiceNumber = invoiceNumber;
            this.canCreateCreditNote = canCreateCreditNote;
            this.totalItems = totalItems;
            this.productItems = productItems;
            this.totalAmount = totalAmount;
            this.status = status;
        }
        
        // Getters
        public UUID getInvoiceId() { return invoiceId; }
        public String getInvoiceNumber() { return invoiceNumber; }
        public boolean isCanCreateCreditNote() { return canCreateCreditNote; }
        public int getTotalItems() { return totalItems; }
        public int getProductItems() { return productItems; }
        public Money getTotalAmount() { return totalAmount; }
        public String getStatus() { return status; }
    }
}
