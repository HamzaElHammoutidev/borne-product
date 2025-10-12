package com.bizsecure.portal.module.invoice.application.port.secondary;

import com.bizsecure.portal.module.invoice.domain.entity.Invoice;
import com.bizsecure.portal.module.invoice.domain.valueobject.InvoiceStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface InvoiceRepositoryPort {
    
    // Basic CRUD operations
    Invoice save(Invoice invoice);
    
    Optional<Invoice> findById(UUID invoiceId);
    
    Optional<Invoice> findByIdAndBusinessId(UUID invoiceId, UUID businessId);
    
    List<Invoice> findByBusinessId(UUID businessId);
    
    void deleteById(UUID invoiceId);
    
    void deleteByIdAndBusinessId(UUID invoiceId, UUID businessId);
    
    // Query operations
    List<Invoice> findByBusinessIdAndStatus(UUID businessId, InvoiceStatus status);
    
    List<Invoice> findByBusinessIdAndClientId(UUID businessId, UUID clientId);
    
    List<Invoice> findByBusinessIdAndQuoteId(UUID businessId, UUID quoteId);
    
    Optional<Invoice> findByBusinessIdAndInvoiceNumber(UUID businessId, String invoiceNumber);
    
    List<Invoice> findByBusinessIdAndIssueDateBetween(UUID businessId, LocalDate startDate, LocalDate endDate);
    
    List<Invoice> findByBusinessIdAndDueDateBetween(UUID businessId, LocalDate startDate, LocalDate endDate);
    
    // Status-based queries
    List<Invoice> findOverdueInvoices(UUID businessId);
    
    List<Invoice> findInvoicesDueSoon(UUID businessId, LocalDate fromDate, LocalDate toDate);
    
    List<Invoice> findUnpaidInvoices(UUID businessId);
    
    List<Invoice> findPartiallyPaidInvoices(UUID businessId);
    
    // Statistics queries
    long count();
    
    long countByBusinessId(UUID businessId);
    
    long countByBusinessIdAndStatus(UUID businessId, InvoiceStatus status);
    
    // Existence checks
    boolean existsByIdAndBusinessId(UUID invoiceId, UUID businessId);
    
    boolean existsByBusinessIdAndInvoiceNumber(UUID businessId, String invoiceNumber);
    
    // Pagination support
    List<Invoice> findByBusinessIdWithPagination(UUID businessId, int page, int size);
    
    List<Invoice> findByBusinessIdAndStatusWithPagination(UUID businessId, InvoiceStatus status, int page, int size);
    
    // Advanced search with filters
    Page<Invoice> findByBusinessIdWithFilters(Object searchQuery, Pageable pageable);
}
