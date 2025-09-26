package com.bizsecure.portal.module.invoice.application.port.secondary;

import com.bizsecure.portal.module.invoice.domain.entity.CreditNote;
import com.bizsecure.portal.module.invoice.domain.valueobject.CreditNoteStatus;
import com.bizsecure.portal.module.invoice.domain.valueobject.CreditNoteType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

/**
 * Repository port for credit note operations
 * Following the hexagonal architecture pattern
 */
public interface CreditNoteRepositoryPort {
    
    /**
     * Save a credit note
     */
    CreditNote save(CreditNote creditNote);
    
    /**
     * Find credit note by ID
     */
    Optional<CreditNote> findById(UUID creditNoteId);
    
    /**
     * Find credit note by ID and business ID
     */
    Optional<CreditNote> findByIdAndBusinessId(UUID creditNoteId, UUID businessId);
    
    /**
     * Find all credit notes for a business
     */
    List<CreditNote> findByBusinessId(UUID businessId);
    
    /**
     * Find all credit notes for a business with pagination
     */
    Page<CreditNote> findByBusinessId(UUID businessId, Pageable pageable);
    
    /**
     * Find credit notes by business ID and status
     */
    List<CreditNote> findByBusinessIdAndStatus(UUID businessId, CreditNoteStatus status);
    
    /**
     * Find credit notes by business ID and status with pagination
     */
    Page<CreditNote> findByBusinessIdAndStatus(UUID businessId, CreditNoteStatus status, Pageable pageable);
    
    /**
     * Find credit notes by business ID and credit type
     */
    List<CreditNote> findByBusinessIdAndCreditType(UUID businessId, CreditNoteType creditType);
    
    /**
     * Find credit notes by original invoice ID
     */
    List<CreditNote> findByOriginalInvoiceId(UUID originalInvoiceId);
    
    /**
     * Find credit notes by business ID and original invoice ID
     */
    List<CreditNote> findByBusinessIdAndOriginalInvoiceId(UUID businessId, UUID originalInvoiceId);
    
    /**
     * Find credit note by business ID and credit note number
     */
    Optional<CreditNote> findByBusinessIdAndCreditNoteNumber(UUID businessId, String creditNoteNumber);
    
    /**
     * Find credit notes by business ID and issue date range
     */
    List<CreditNote> findByBusinessIdAndIssueDateBetween(UUID businessId, LocalDate startDate, LocalDate endDate);
    
    /**
     * Find credit notes by business ID and issue date range with pagination
     */
    Page<CreditNote> findByBusinessIdAndIssueDateBetween(UUID businessId, LocalDate startDate, LocalDate endDate, Pageable pageable);
    
    /**
     * Find credit notes by created by user
     */
    List<CreditNote> findByBusinessIdAndCreatedBy(UUID businessId, UUID createdBy);
    
    /**
     * Count credit notes by business ID
     */
    long countByBusinessId(UUID businessId);
    
    /**
     * Count credit notes by business ID and status
     */
    long countByBusinessIdAndStatus(UUID businessId, CreditNoteStatus status);
    
    /**
     * Count credit notes by business ID and credit type
     */
    long countByBusinessIdAndCreditType(UUID businessId, CreditNoteType creditType);
    
    /**
     * Check if credit note exists by ID and business ID
     */
    boolean existsByIdAndBusinessId(UUID creditNoteId, UUID businessId);
    
    /**
     * Check if credit note number exists for business
     */
    boolean existsByBusinessIdAndCreditNoteNumber(UUID businessId, String creditNoteNumber);
    
    /**
     * Delete credit note by ID
     */
    void deleteById(UUID creditNoteId);
    
    /**
     * Delete credit note by ID and business ID
     */
    void deleteByIdAndBusinessId(UUID creditNoteId, UUID businessId);
    
    /**
     * Find credit notes with search criteria
     */
    List<CreditNote> searchCreditNotes(UUID businessId, String searchTerm, CreditNoteStatus status, 
                                      CreditNoteType creditType, LocalDate startDate, LocalDate endDate);
    
    /**
     * Find credit notes with search criteria and pagination
     */
    Page<CreditNote> searchCreditNotes(UUID businessId, String searchTerm, CreditNoteStatus status, 
                                      CreditNoteType creditType, LocalDate startDate, LocalDate endDate, 
                                      Pageable pageable);
    
    /**
     * Get credit note statistics for a business
     */
    CreditNoteStatistics getCreditNoteStatistics(UUID businessId);
    
    /**
     * Credit note statistics data class
     */
    record CreditNoteStatistics(
        long totalCreditNotes,
        long draftCreditNotes,
        long validatedCreditNotes,
        long cancelledCreditNotes,
        long productReturnCreditNotes,
        long financialCreditNotes,
        double totalAmount,
        double totalVat,
        double subtotal
    ) {}
}
