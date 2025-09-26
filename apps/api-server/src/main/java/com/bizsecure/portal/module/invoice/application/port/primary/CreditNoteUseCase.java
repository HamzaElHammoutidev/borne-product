package com.bizsecure.portal.module.invoice.application.port.primary;

import com.bizsecure.portal.module.invoice.application.dto.*;
import com.bizsecure.portal.module.invoice.domain.entity.CreditNote;
import com.bizsecure.portal.module.invoice.domain.valueobject.CreditNoteStatus;
import com.bizsecure.portal.module.invoice.domain.valueobject.CreditNoteType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

/**
 * Primary port for Credit Note business operations.
 * Defines the contract for all credit note use cases.
 */
public interface CreditNoteUseCase {

    // ===== CRUD Operations =====
    
    /**
     * Creates a new credit note from an invoice.
     * 
     * @param request The credit note creation request
     * @return The created credit note
     */
    CreditNote createCreditNote(CreateCreditNoteRequest request);
    
    /**
     * Updates an existing credit note.
     * 
     * @param creditNoteId The ID of the credit note to update
     * @param request The update request
     * @return The updated credit note
     */
    CreditNote updateCreditNote(UUID creditNoteId, UpdateCreditNoteRequest request);
    
    /**
     * Retrieves a credit note by ID.
     * 
     * @param creditNoteId The ID of the credit note
     * @param businessId The business ID for security
     * @return The credit note if found
     */
    CreditNote getCreditNoteById(UUID creditNoteId, UUID businessId);
    
    /**
     * Deletes a credit note.
     * 
     * @param creditNoteId The ID of the credit note to delete
     * @param businessId The business ID for security
     */
    void deleteCreditNote(UUID creditNoteId, UUID businessId);
    
    // ===== Status Management =====
    
    /**
     * Updates the status of a credit note.
     * 
     * @param creditNoteId The ID of the credit note
     * @param businessId The business ID for security
     * @param newStatus The new status
     * @param userId The user performing the action
     * @return The updated credit note
     */
    CreditNote updateCreditNoteStatus(UUID creditNoteId, UUID businessId, CreditNoteStatus newStatus, UUID userId);
    
    /**
     * Validates a credit note (moves from DRAFT to VALIDATED).
     * 
     * @param creditNoteId The ID of the credit note
     * @param businessId The business ID for security
     * @param userId The user performing the validation
     * @return The validated credit note
     */
    CreditNote validateCreditNote(UUID creditNoteId, UUID businessId, UUID userId);
    
    /**
     * Cancels a credit note.
     * 
     * @param creditNoteId The ID of the credit note
     * @param businessId The business ID for security
     * @param userId The user performing the cancellation
     * @return The cancelled credit note
     */
    CreditNote cancelCreditNote(UUID creditNoteId, UUID businessId, UUID userId);
    
    // ===== Line Item Management =====
    
    /**
     * Adds a line item to a credit note.
     * 
     * @param creditNoteId The ID of the credit note
     * @param businessId The business ID for security
     * @param request The line item creation request
     * @return The updated credit note
     */
    CreditNote addCreditNoteLine(UUID creditNoteId, UUID businessId, CreateCreditNoteLineRequest request);
    
    /**
     * Updates a line item in a credit note.
     * 
     * @param creditNoteId The ID of the credit note
     * @param lineId The ID of the line item
     * @param businessId The business ID for security
     * @param request The line item update request
     * @return The updated credit note
     */
    CreditNote updateCreditNoteLine(UUID creditNoteId, UUID lineId, UUID businessId, UpdateCreditNoteLineRequest request);
    
    /**
     * Removes a line item from a credit note.
     * 
     * @param creditNoteId The ID of the credit note
     * @param lineId The ID of the line item
     * @param businessId The business ID for security
     * @return The updated credit note
     */
    CreditNote removeCreditNoteLine(UUID creditNoteId, UUID lineId, UUID businessId);
    
    // ===== Query Operations =====
    
    /**
     * Retrieves all credit notes for a business.
     * 
     * @param businessId The business ID
     * @return List of credit notes
     */
    List<CreditNote> getAllCreditNotes(UUID businessId);
    
    /**
     * Retrieves credit notes for a business with pagination.
     * 
     * @param businessId The business ID
     * @param pageable Pagination information
     * @return Page of credit notes
     */
    Page<CreditNote> getAllCreditNotes(UUID businessId, Pageable pageable);
    
    /**
     * Retrieves credit notes by status.
     * 
     * @param businessId The business ID
     * @param status The credit note status
     * @return List of credit notes
     */
    List<CreditNote> getCreditNotesByStatus(UUID businessId, CreditNoteStatus status);
    
    /**
     * Retrieves credit notes by status with pagination.
     * 
     * @param businessId The business ID
     * @param status The credit note status
     * @param pageable Pagination information
     * @return Page of credit notes
     */
    Page<CreditNote> getCreditNotesByStatus(UUID businessId, CreditNoteStatus status, Pageable pageable);
    
    /**
     * Retrieves credit notes by type.
     * 
     * @param businessId The business ID
     * @param creditType The credit note type
     * @return List of credit notes
     */
    List<CreditNote> getCreditNotesByType(UUID businessId, CreditNoteType creditType);
    
    /**
     * Retrieves credit notes for a specific invoice.
     * 
     * @param businessId The business ID
     * @param invoiceId The original invoice ID
     * @return List of credit notes
     */
    List<CreditNote> getCreditNotesByInvoice(UUID businessId, UUID invoiceId);
    
    /**
     * Retrieves credit notes by date range.
     * 
     * @param businessId The business ID
     * @param startDate The start date
     * @param endDate The end date
     * @return List of credit notes
     */
    List<CreditNote> getCreditNotesByDateRange(UUID businessId, LocalDate startDate, LocalDate endDate);
    
    /**
     * Retrieves credit notes by date range with pagination.
     * 
     * @param businessId The business ID
     * @param startDate The start date
     * @param endDate The end date
     * @param pageable Pagination information
     * @return Page of credit notes
     */
    Page<CreditNote> getCreditNotesByDateRange(UUID businessId, LocalDate startDate, LocalDate endDate, Pageable pageable);
    
    /**
     * Searches credit notes with various criteria.
     * 
     * @param businessId The business ID
     * @param searchTerm The search term
     * @param status The credit note status (optional)
     * @param creditType The credit note type (optional)
     * @param startDate The start date (optional)
     * @param endDate The end date (optional)
     * @return List of matching credit notes
     */
    List<CreditNote> searchCreditNotes(UUID businessId, String searchTerm, CreditNoteStatus status, 
                                     CreditNoteType creditType, LocalDate startDate, LocalDate endDate);
    
    /**
     * Searches credit notes with pagination.
     * 
     * @param businessId The business ID
     * @param searchTerm The search term
     * @param status The credit note status (optional)
     * @param creditType The credit note type (optional)
     * @param startDate The start date (optional)
     * @param endDate The end date (optional)
     * @param pageable Pagination information
     * @return Page of matching credit notes
     */
    Page<CreditNote> searchCreditNotes(UUID businessId, String searchTerm, CreditNoteStatus status, 
                                     CreditNoteType creditType, LocalDate startDate, LocalDate endDate, 
                                     Pageable pageable);
    
    // ===== Statistics and Analytics =====
    
    /**
     * Gets credit note statistics for a business.
     * 
     * @param businessId The business ID
     * @return Credit note statistics
     */
    CreditNoteStatistics getCreditNoteStatistics(UUID businessId);
    
    /**
     * Gets credit note statistics by date range.
     * 
     * @param businessId The business ID
     * @param startDate The start date
     * @param endDate The end date
     * @return Credit note statistics
     */
    CreditNoteStatistics getCreditNoteStatisticsByDateRange(UUID businessId, LocalDate startDate, LocalDate endDate);
    
    // ===== Business Logic Operations =====
    
    /**
     * Creates a full credit note for an entire invoice.
     * 
     * @param request The full credit note creation request
     * @return The created credit note
     */
    CreditNote createFullCreditNote(CreateFullCreditNoteRequest request);
    
    /**
     * Creates a partial credit note for specific invoice items.
     * 
     * @param request The partial credit note creation request
     * @return The created credit note
     */
    CreditNote createPartialCreditNote(CreatePartialCreditNoteRequest request);
    
    /**
     * Processes stock restoration for product return credit notes.
     * 
     * @param creditNoteId The ID of the credit note
     * @param businessId The business ID for security
     * @param userId The user performing the action
     * @return The updated credit note
     */
    CreditNote processStockRestoration(UUID creditNoteId, UUID businessId, UUID userId);
    
    /**
     * Reverses stock restoration for cancelled credit notes.
     * 
     * @param creditNoteId The ID of the credit note
     * @param businessId The business ID for security
     * @param userId The user performing the action
     * @return The updated credit note
     */
    CreditNote reverseStockRestoration(UUID creditNoteId, UUID businessId, UUID userId);
    
    // ===== Validation and Business Rules =====
    
    /**
     * Validates if a credit note can be created for an invoice.
     * 
     * @param businessId The business ID
     * @param invoiceId The invoice ID
     * @return Validation result
     */
    CreditNoteValidationResult validateCreditNoteCreation(UUID businessId, UUID invoiceId);
    
    /**
     * Validates if a credit note can be updated.
     * 
     * @param creditNoteId The credit note ID
     * @param businessId The business ID
     * @return Validation result
     */
    CreditNoteValidationResult validateCreditNoteUpdate(UUID creditNoteId, UUID businessId);
    
    /**
     * Validates if a credit note can be deleted.
     * 
     * @param creditNoteId The credit note ID
     * @param businessId The business ID
     * @return Validation result
     */
    CreditNoteValidationResult validateCreditNoteDeletion(UUID creditNoteId, UUID businessId);
}
