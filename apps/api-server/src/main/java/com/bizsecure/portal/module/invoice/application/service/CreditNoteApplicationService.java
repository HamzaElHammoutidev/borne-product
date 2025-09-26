package com.bizsecure.portal.module.invoice.application.service;

import com.bizsecure.portal.module.invoice.application.dto.*;
import com.bizsecure.portal.module.invoice.application.port.primary.CreditNoteUseCase;
import com.bizsecure.portal.module.invoice.application.port.secondary.CreditNoteRepositoryPort;
import com.bizsecure.portal.module.invoice.domain.entity.CreditNote;
import com.bizsecure.portal.module.invoice.domain.entity.CreditNoteLine;
import com.bizsecure.portal.module.invoice.domain.valueobject.CreditNoteStatus;
import com.bizsecure.portal.module.invoice.domain.valueobject.CreditNoteType;
import com.bizsecure.portal.module.invoice.domain.valueobject.Money;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import java.util.stream.Collectors;

/**
 * Application service for Credit Note business operations.
 * Implements the primary port interface and orchestrates business logic.
 */
@Service
@Transactional
public class CreditNoteApplicationService implements CreditNoteUseCase {
    
    private static final Logger logger = LoggerFactory.getLogger(CreditNoteApplicationService.class);
    
    @Autowired
    private CreditNoteRepositoryPort creditNoteRepository;
    
    @Autowired
    private CreditNoteNumberingService creditNoteNumberingService;
    
    // ===== CRUD Operations =====
    
    @Override
    public CreditNote createCreditNote(CreateCreditNoteRequest request) {
        logger.info("Creating credit note for business: {} and invoice: {}", 
                   request.getBusinessId(), request.getOriginalInvoiceId());
        
        // Generate credit note number
        String creditNoteNumberString = creditNoteNumberingService.generateCreditNoteNumber(request.getBusinessId(), request.getIssueDate());
        com.bizsecure.portal.module.invoice.domain.valueobject.CreditNoteNumber creditNoteNumber = 
            new com.bizsecure.portal.module.invoice.domain.valueobject.CreditNoteNumber(creditNoteNumberString);
        
        // Create domain entity
        CreditNote creditNote = new CreditNote(
            request.getBusinessId(),
            request.getOriginalInvoiceId(),
            creditNoteNumber,
            request.getIssueDate(),
            request.getReason(),
            request.getCreditType()
        );
        
        // Set additional fields
        creditNote.setCreatedBy(request.getCreatedBy());
        
        creditNote.setNotes(request.getNotes());
        
        // Add lines if provided
        if (request.getLines() != null && !request.getLines().isEmpty()) {
            for (CreateCreditNoteLineRequest lineRequest : request.getLines()) {
                CreditNoteLine line = new CreditNoteLine(
                    creditNote.getId(),
                    lineRequest.getOriginalInvoiceItemId(),
                    lineRequest.getDescription(),
                    lineRequest.getQuantity(),
                    new Money(lineRequest.getUnitPrice()),
                    lineRequest.getVatRate()
                );
                line.setProductId(lineRequest.getProductId());
                line.setSortOrder(lineRequest.getSortOrder());
                line.setNotes(lineRequest.getNotes());
                line.setCreatedAt(LocalDateTime.now());
                line.setUpdatedAt(LocalDateTime.now());
                
                creditNote.addLine(line);
            }
        }
        
        // Save and return
        CreditNote savedCreditNote = creditNoteRepository.save(creditNote);
        logger.info("Credit note created with ID: {} and number: {}", 
                   savedCreditNote.getId(), savedCreditNote.getCreditNoteNumber().getValue());
        
        return savedCreditNote;
    }
    
    @Override
    public CreditNote updateCreditNote(UUID creditNoteId, UpdateCreditNoteRequest request) {
        logger.info("Updating credit note: {} for business: {}", creditNoteId, request.getBusinessId());
        
        // Find existing credit note
        Optional<CreditNote> existingCreditNoteOpt = creditNoteRepository.findByIdAndBusinessId(creditNoteId, request.getBusinessId());
        if (existingCreditNoteOpt.isEmpty()) {
            throw new IllegalArgumentException("Credit note not found: " + creditNoteId);
        }
        
        CreditNote creditNote = existingCreditNoteOpt.get();
        
        // Check if credit note can be updated
        if (creditNote.getStatus() != CreditNoteStatus.DRAFT) {
            throw new IllegalStateException("Only draft credit notes can be updated");
        }
        
        // Update fields
        creditNote.setIssueDate(request.getIssueDate());
        creditNote.setReason(request.getReason());
        creditNote.setCreditType(request.getCreditType());
        creditNote.setNotes(request.getNotes());
        creditNote.setUpdatedAt(LocalDateTime.now());
        
        // Update lines if provided
        if (request.getLines() != null && !request.getLines().isEmpty()) {
            // Clear existing lines
            creditNote.getLines().clear();
            
            // Add new lines
            for (UpdateCreditNoteLineRequest lineRequest : request.getLines()) {
                CreditNoteLine line = new CreditNoteLine(
                    creditNote.getId(),
                    lineRequest.getOriginalInvoiceItemId(),
                    lineRequest.getDescription(),
                    lineRequest.getQuantity(),
                    new Money(lineRequest.getUnitPrice()),
                    lineRequest.getVatRate()
                );
                line.setId(lineRequest.getLineId());
                line.setProductId(lineRequest.getProductId());
                line.setSortOrder(lineRequest.getSortOrder());
                line.setNotes(lineRequest.getNotes());
                line.setUpdatedAt(LocalDateTime.now());
                
                creditNote.addLine(line);
            }
        }
        
        // Save and return
        CreditNote updatedCreditNote = creditNoteRepository.save(creditNote);
        logger.info("Credit note updated: {}", updatedCreditNote.getId());
        
        return updatedCreditNote;
    }
    
    @Override
    public CreditNote getCreditNoteById(UUID creditNoteId, UUID businessId) {
        logger.debug("Getting credit note: {} for business: {}", creditNoteId, businessId);
        
        return creditNoteRepository.findByIdAndBusinessId(creditNoteId, businessId)
                .orElseThrow(() -> new IllegalArgumentException("Credit note not found: " + creditNoteId));
    }
    
    @Override
    public void deleteCreditNote(UUID creditNoteId, UUID businessId) {
        logger.info("Deleting credit note: {} for business: {}", creditNoteId, businessId);
        
        // Find existing credit note
        Optional<CreditNote> existingCreditNoteOpt = creditNoteRepository.findByIdAndBusinessId(creditNoteId, businessId);
        if (existingCreditNoteOpt.isEmpty()) {
            throw new IllegalArgumentException("Credit note not found: " + creditNoteId);
        }
        
        CreditNote creditNote = existingCreditNoteOpt.get();
        
        // Check if credit note can be deleted
        if (creditNote.getStatus() != CreditNoteStatus.DRAFT) {
            throw new IllegalStateException("Only draft credit notes can be deleted");
        }
        
        // Delete
        creditNoteRepository.deleteById(creditNoteId);
        logger.info("Credit note deleted: {}", creditNoteId);
    }
    
    // ===== Status Management =====
    
    @Override
    public CreditNote updateCreditNoteStatus(UUID creditNoteId, UUID businessId, CreditNoteStatus newStatus, UUID userId) {
        logger.info("Updating credit note status: {} to {} for business: {}", creditNoteId, newStatus, businessId);
        
        // Find existing credit note
        Optional<CreditNote> existingCreditNoteOpt = creditNoteRepository.findByIdAndBusinessId(creditNoteId, businessId);
        if (existingCreditNoteOpt.isEmpty()) {
            throw new IllegalArgumentException("Credit note not found: " + creditNoteId);
        }
        
        CreditNote creditNote = existingCreditNoteOpt.get();
        
        // Update status
        creditNote.updateStatus(newStatus, userId);
        creditNote.setUpdatedAt(LocalDateTime.now());
        
        // Save and return
        CreditNote updatedCreditNote = creditNoteRepository.save(creditNote);
        logger.info("Credit note status updated: {} to {}", creditNoteId, newStatus);
        
        return updatedCreditNote;
    }
    
    @Override
    public CreditNote validateCreditNote(UUID creditNoteId, UUID businessId, UUID userId) {
        logger.info("Validating credit note: {} for business: {}", creditNoteId, businessId);
        
        return updateCreditNoteStatus(creditNoteId, businessId, CreditNoteStatus.VALIDATED, userId);
    }
    
    @Override
    public CreditNote cancelCreditNote(UUID creditNoteId, UUID businessId, UUID userId) {
        logger.info("Cancelling credit note: {} for business: {}", creditNoteId, businessId);
        
        return updateCreditNoteStatus(creditNoteId, businessId, CreditNoteStatus.CANCELLED, userId);
    }
    
    // ===== Line Item Management =====
    
    @Override
    public CreditNote addCreditNoteLine(UUID creditNoteId, UUID businessId, CreateCreditNoteLineRequest request) {
        logger.info("Adding line to credit note: {} for business: {}", creditNoteId, businessId);
        
        // Find existing credit note
        Optional<CreditNote> existingCreditNoteOpt = creditNoteRepository.findByIdAndBusinessId(creditNoteId, businessId);
        if (existingCreditNoteOpt.isEmpty()) {
            throw new IllegalArgumentException("Credit note not found: " + creditNoteId);
        }
        
        CreditNote creditNote = existingCreditNoteOpt.get();
        
        // Check if credit note can be modified
        if (creditNote.getStatus() != CreditNoteStatus.DRAFT) {
            throw new IllegalStateException("Only draft credit notes can be modified");
        }
        
        // Create and add line
        CreditNoteLine line = new CreditNoteLine(
            creditNoteId,
            request.getOriginalInvoiceItemId(),
            request.getDescription(),
            request.getQuantity(),
            new Money(request.getUnitPrice()),
            request.getVatRate()
        );
        line.setProductId(request.getProductId());
        line.setSortOrder(request.getSortOrder());
        line.setNotes(request.getNotes());
        line.setCreatedAt(LocalDateTime.now());
        line.setUpdatedAt(LocalDateTime.now());
        
        creditNote.addLine(line);
        creditNote.setUpdatedAt(LocalDateTime.now());
        
        // Save and return
        CreditNote updatedCreditNote = creditNoteRepository.save(creditNote);
        logger.info("Line added to credit note: {}", creditNoteId);
        
        return updatedCreditNote;
    }
    
    @Override
    public CreditNote updateCreditNoteLine(UUID creditNoteId, UUID lineId, UUID businessId, UpdateCreditNoteLineRequest request) {
        logger.info("Updating line: {} in credit note: {} for business: {}", lineId, creditNoteId, businessId);
        
        // Find existing credit note
        Optional<CreditNote> existingCreditNoteOpt = creditNoteRepository.findByIdAndBusinessId(creditNoteId, businessId);
        if (existingCreditNoteOpt.isEmpty()) {
            throw new IllegalArgumentException("Credit note not found: " + creditNoteId);
        }
        
        CreditNote creditNote = existingCreditNoteOpt.get();
        
        // Check if credit note can be modified
        if (creditNote.getStatus() != CreditNoteStatus.DRAFT) {
            throw new IllegalStateException("Only draft credit notes can be modified");
        }
        
        // Find and update line
        Optional<CreditNoteLine> existingLineOpt = creditNote.getLines().stream()
                .filter(line -> line.getId().equals(lineId))
                .findFirst();
        
        if (existingLineOpt.isEmpty()) {
            throw new IllegalArgumentException("Credit note line not found: " + lineId);
        }
        
        CreditNoteLine line = existingLineOpt.get();
        line.setOriginalInvoiceItemId(request.getOriginalInvoiceItemId());
        line.setProductId(request.getProductId());
        line.setDescription(request.getDescription());
        line.setQuantity(request.getQuantity());
        line.setUnitPrice(new Money(request.getUnitPrice()));
        line.setVatRate(request.getVatRate());
        line.setSortOrder(request.getSortOrder());
        line.setNotes(request.getNotes());
        line.setUpdatedAt(LocalDateTime.now());
        
        // Recalculate totals
        creditNote.recalculateTotals();
        creditNote.setUpdatedAt(LocalDateTime.now());
        
        // Save and return
        CreditNote updatedCreditNote = creditNoteRepository.save(creditNote);
        logger.info("Line updated in credit note: {}", creditNoteId);
        
        return updatedCreditNote;
    }
    
    @Override
    public CreditNote removeCreditNoteLine(UUID creditNoteId, UUID lineId, UUID businessId) {
        logger.info("Removing line: {} from credit note: {} for business: {}", lineId, creditNoteId, businessId);
        
        // Find existing credit note
        Optional<CreditNote> existingCreditNoteOpt = creditNoteRepository.findByIdAndBusinessId(creditNoteId, businessId);
        if (existingCreditNoteOpt.isEmpty()) {
            throw new IllegalArgumentException("Credit note not found: " + creditNoteId);
        }
        
        CreditNote creditNote = existingCreditNoteOpt.get();
        
        // Check if credit note can be modified
        if (creditNote.getStatus() != CreditNoteStatus.DRAFT) {
            throw new IllegalStateException("Only draft credit notes can be modified");
        }
        
        // Find and remove line
        Optional<CreditNoteLine> existingLineOpt = creditNote.getLines().stream()
                .filter(line -> line.getId().equals(lineId))
                .findFirst();
        
        if (existingLineOpt.isEmpty()) {
            throw new IllegalArgumentException("Credit note line not found: " + lineId);
        }
        
        creditNote.removeLine(existingLineOpt.get());
        creditNote.setUpdatedAt(LocalDateTime.now());
        
        // Save and return
        CreditNote updatedCreditNote = creditNoteRepository.save(creditNote);
        logger.info("Line removed from credit note: {}", creditNoteId);
        
        return updatedCreditNote;
    }
    
    // ===== Query Operations =====
    
    @Override
    public List<CreditNote> getAllCreditNotes(UUID businessId) {
        logger.debug("Getting all credit notes for business: {}", businessId);
        return creditNoteRepository.findByBusinessId(businessId);
    }
    
    @Override
    public Page<CreditNote> getAllCreditNotes(UUID businessId, Pageable pageable) {
        logger.debug("Getting credit notes for business: {} with pagination", businessId);
        return creditNoteRepository.findByBusinessId(businessId, pageable);
    }
    
    @Override
    public List<CreditNote> getCreditNotesByStatus(UUID businessId, CreditNoteStatus status) {
        logger.debug("Getting credit notes by status: {} for business: {}", status, businessId);
        return creditNoteRepository.findByBusinessIdAndStatus(businessId, status);
    }
    
    @Override
    public Page<CreditNote> getCreditNotesByStatus(UUID businessId, CreditNoteStatus status, Pageable pageable) {
        logger.debug("Getting credit notes by status: {} for business: {} with pagination", status, businessId);
        return creditNoteRepository.findByBusinessIdAndStatus(businessId, status, pageable);
    }
    
    @Override
    public List<CreditNote> getCreditNotesByType(UUID businessId, CreditNoteType creditType) {
        logger.debug("Getting credit notes by type: {} for business: {}", creditType, businessId);
        return creditNoteRepository.findByBusinessIdAndCreditType(businessId, creditType);
    }
    
    @Override
    public List<CreditNote> getCreditNotesByInvoice(UUID businessId, UUID invoiceId) {
        logger.debug("Getting credit notes for invoice: {} and business: {}", invoiceId, businessId);
        return creditNoteRepository.findByBusinessIdAndOriginalInvoiceId(businessId, invoiceId);
    }
    
    @Override
    public List<CreditNote> getCreditNotesByDateRange(UUID businessId, LocalDate startDate, LocalDate endDate) {
        logger.debug("Getting credit notes by date range: {} to {} for business: {}", startDate, endDate, businessId);
        return creditNoteRepository.findByBusinessIdAndIssueDateBetween(businessId, startDate, endDate);
    }
    
    @Override
    public Page<CreditNote> getCreditNotesByDateRange(UUID businessId, LocalDate startDate, LocalDate endDate, Pageable pageable) {
        logger.debug("Getting credit notes by date range: {} to {} for business: {} with pagination", startDate, endDate, businessId);
        return creditNoteRepository.findByBusinessIdAndIssueDateBetween(businessId, startDate, endDate, pageable);
    }
    
    @Override
    public List<CreditNote> searchCreditNotes(UUID businessId, String searchTerm, CreditNoteStatus status, 
                                            CreditNoteType creditType, LocalDate startDate, LocalDate endDate) {
        logger.debug("Searching credit notes for business: {} with term: {}", businessId, searchTerm);
        return creditNoteRepository.searchCreditNotes(businessId, searchTerm, status, creditType, startDate, endDate);
    }
    
    @Override
    public Page<CreditNote> searchCreditNotes(UUID businessId, String searchTerm, CreditNoteStatus status, 
                                            CreditNoteType creditType, LocalDate startDate, LocalDate endDate, 
                                            Pageable pageable) {
        logger.debug("Searching credit notes for business: {} with term: {} and pagination", businessId, searchTerm);
        return creditNoteRepository.searchCreditNotes(businessId, searchTerm, status, creditType, startDate, endDate, pageable);
    }
    
    // ===== Statistics and Analytics =====
    
    @Override
    public CreditNoteStatistics getCreditNoteStatistics(UUID businessId) {
        logger.debug("Getting credit note statistics for business: {}", businessId);
        CreditNoteRepositoryPort.CreditNoteStatistics repoStats = creditNoteRepository.getCreditNoteStatistics(businessId);
        
        return new CreditNoteStatistics(
            repoStats.totalCreditNotes(),
            repoStats.draftCreditNotes(),
            repoStats.validatedCreditNotes(),
            repoStats.cancelledCreditNotes(),
            repoStats.productReturnCreditNotes(),
            repoStats.financialCreditNotes(),
            BigDecimal.valueOf(repoStats.totalAmount()),
            BigDecimal.valueOf(repoStats.totalVat()),
            BigDecimal.valueOf(repoStats.subtotal())
        );
    }
    
    @Override
    public CreditNoteStatistics getCreditNoteStatisticsByDateRange(UUID businessId, LocalDate startDate, LocalDate endDate) {
        logger.debug("Getting credit note statistics by date range: {} to {} for business: {}", startDate, endDate, businessId);
        // This would require a custom repository method for date range statistics
        // For now, we'll filter the results
        List<CreditNote> creditNotes = getCreditNotesByDateRange(businessId, startDate, endDate);
        
        long totalCreditNotes = creditNotes.size();
        long draftCreditNotes = creditNotes.stream().mapToLong(cn -> cn.getStatus() == CreditNoteStatus.DRAFT ? 1 : 0).sum();
        long validatedCreditNotes = creditNotes.stream().mapToLong(cn -> cn.getStatus() == CreditNoteStatus.VALIDATED ? 1 : 0).sum();
        long cancelledCreditNotes = creditNotes.stream().mapToLong(cn -> cn.getStatus() == CreditNoteStatus.CANCELLED ? 1 : 0).sum();
        long productReturnCreditNotes = creditNotes.stream().mapToLong(cn -> cn.getCreditType() == CreditNoteType.PRODUCT_RETURN ? 1 : 0).sum();
        long financialCreditNotes = creditNotes.stream().mapToLong(cn -> cn.getCreditType() == CreditNoteType.FINANCIAL_CREDIT ? 1 : 0).sum();
        
        BigDecimal totalAmount = creditNotes.stream()
                .map(CreditNote::getTotalAmount)
                .map(Money::getAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        
        BigDecimal totalVat = creditNotes.stream()
                .map(CreditNote::getTotalVat)
                .map(Money::getAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        
        BigDecimal subtotal = creditNotes.stream()
                .map(CreditNote::getSubtotal)
                .map(Money::getAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        
        return new CreditNoteStatistics(totalCreditNotes, draftCreditNotes, validatedCreditNotes, 
                                      cancelledCreditNotes, productReturnCreditNotes, financialCreditNotes, 
                                      totalAmount, totalVat, subtotal);
    }
    
    // ===== Business Logic Operations =====
    
    @Override
    public CreditNote createFullCreditNote(CreateFullCreditNoteRequest request) {
        logger.info("Creating full credit note for business: {} and invoice: {}", 
                   request.getBusinessId(), request.getOriginalInvoiceId());
        
        // Convert to standard request
        CreateCreditNoteRequest standardRequest = new CreateCreditNoteRequest();
        standardRequest.setBusinessId(request.getBusinessId());
        standardRequest.setOriginalInvoiceId(request.getOriginalInvoiceId());
        standardRequest.setIssueDate(request.getIssueDate());
        standardRequest.setReason(request.getReason());
        standardRequest.setCreditType(request.getCreditType());
        standardRequest.setNotes(request.getNotes());
        standardRequest.setCreatedBy(request.getCreatedBy());
        
        // TODO: Load invoice items and create lines automatically
        // This would require integration with the invoice service
        
        return createCreditNote(standardRequest);
    }
    
    @Override
    public CreditNote createPartialCreditNote(CreatePartialCreditNoteRequest request) {
        logger.info("Creating partial credit note for business: {} and invoice: {}", 
                   request.getBusinessId(), request.getOriginalInvoiceId());
        
        // Convert to standard request
        CreateCreditNoteRequest standardRequest = new CreateCreditNoteRequest();
        standardRequest.setBusinessId(request.getBusinessId());
        standardRequest.setOriginalInvoiceId(request.getOriginalInvoiceId());
        standardRequest.setIssueDate(request.getIssueDate());
        standardRequest.setReason(request.getReason());
        standardRequest.setCreditType(request.getCreditType());
        standardRequest.setNotes(request.getNotes());
        standardRequest.setCreatedBy(request.getCreatedBy());
        standardRequest.setLines(request.getLines());
        
        return createCreditNote(standardRequest);
    }
    
    @Override
    public CreditNote processStockRestoration(UUID creditNoteId, UUID businessId, UUID userId) {
        logger.info("Processing stock restoration for credit note: {} and business: {}", creditNoteId, businessId);
        
        // Find existing credit note
        Optional<CreditNote> existingCreditNoteOpt = creditNoteRepository.findByIdAndBusinessId(creditNoteId, businessId);
        if (existingCreditNoteOpt.isEmpty()) {
            throw new IllegalArgumentException("Credit note not found: " + creditNoteId);
        }
        
        CreditNote creditNote = existingCreditNoteOpt.get();
        
        // Check if credit note is for product return
        if (creditNote.getCreditType() != CreditNoteType.PRODUCT_RETURN) {
            throw new IllegalStateException("Stock restoration can only be processed for product return credit notes");
        }
        
        // TODO: Integrate with stock management service
        // This would require integration with the product/stock service
        
        logger.info("Stock restoration processed for credit note: {}", creditNoteId);
        return creditNote;
    }
    
    @Override
    public CreditNote reverseStockRestoration(UUID creditNoteId, UUID businessId, UUID userId) {
        logger.info("Reversing stock restoration for credit note: {} and business: {}", creditNoteId, businessId);
        
        // Find existing credit note
        Optional<CreditNote> existingCreditNoteOpt = creditNoteRepository.findByIdAndBusinessId(creditNoteId, businessId);
        if (existingCreditNoteOpt.isEmpty()) {
            throw new IllegalArgumentException("Credit note not found: " + creditNoteId);
        }
        
        CreditNote creditNote = existingCreditNoteOpt.get();
        
        // Check if credit note is for product return
        if (creditNote.getCreditType() != CreditNoteType.PRODUCT_RETURN) {
            throw new IllegalStateException("Stock restoration reversal can only be processed for product return credit notes");
        }
        
        // TODO: Integrate with stock management service
        // This would require integration with the product/stock service
        
        logger.info("Stock restoration reversed for credit note: {}", creditNoteId);
        return creditNote;
    }
    
    // ===== Validation and Business Rules =====
    
    @Override
    public CreditNoteValidationResult validateCreditNoteCreation(UUID businessId, UUID invoiceId) {
        logger.debug("Validating credit note creation for business: {} and invoice: {}", businessId, invoiceId);
        
        CreditNoteValidationResult result = new CreditNoteValidationResult();
        
        // TODO: Add business validation rules
        // - Check if invoice exists and belongs to business
        // - Check if invoice is in a valid state for credit note creation
        // - Check if there are existing credit notes for this invoice
        // - Check business limits and permissions
        
        return result;
    }
    
    @Override
    public CreditNoteValidationResult validateCreditNoteUpdate(UUID creditNoteId, UUID businessId) {
        logger.debug("Validating credit note update for credit note: {} and business: {}", creditNoteId, businessId);
        
        CreditNoteValidationResult result = new CreditNoteValidationResult();
        
        // Find existing credit note
        Optional<CreditNote> existingCreditNoteOpt = creditNoteRepository.findByIdAndBusinessId(creditNoteId, businessId);
        if (existingCreditNoteOpt.isEmpty()) {
            result.addError("Credit note not found: " + creditNoteId);
            return result;
        }
        
        CreditNote creditNote = existingCreditNoteOpt.get();
        
        // Check if credit note can be updated
        if (creditNote.getStatus() != CreditNoteStatus.DRAFT) {
            result.addError("Only draft credit notes can be updated");
        }
        
        return result;
    }
    
    @Override
    public CreditNoteValidationResult validateCreditNoteDeletion(UUID creditNoteId, UUID businessId) {
        logger.debug("Validating credit note deletion for credit note: {} and business: {}", creditNoteId, businessId);
        
        CreditNoteValidationResult result = new CreditNoteValidationResult();
        
        // Find existing credit note
        Optional<CreditNote> existingCreditNoteOpt = creditNoteRepository.findByIdAndBusinessId(creditNoteId, businessId);
        if (existingCreditNoteOpt.isEmpty()) {
            result.addError("Credit note not found: " + creditNoteId);
            return result;
        }
        
        CreditNote creditNote = existingCreditNoteOpt.get();
        
        // Check if credit note can be deleted
        if (creditNote.getStatus() != CreditNoteStatus.DRAFT) {
            result.addError("Only draft credit notes can be deleted");
        }
        
        return result;
    }
}
