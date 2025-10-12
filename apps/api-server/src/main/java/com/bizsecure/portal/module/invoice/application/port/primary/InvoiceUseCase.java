package com.bizsecure.portal.module.invoice.application.port.primary;

import com.bizsecure.portal.module.invoice.application.dto.*;
import com.bizsecure.portal.module.invoice.domain.entity.Invoice;
import com.bizsecure.portal.module.invoice.domain.entity.Payment;
import com.bizsecure.portal.module.invoice.domain.valueobject.InvoiceStatus;

import java.util.List;
import java.util.UUID;

public interface InvoiceUseCase {
    
    // Invoice CRUD operations
    InvoiceResponse createInvoice(UUID businessId, CreateInvoiceRequest request);
    
    InvoiceResponse getInvoiceById(UUID invoiceId, UUID businessId);
    
    List<InvoiceResponse> getAllInvoices(UUID businessId);
    
    List<InvoiceResponse> getInvoicesByStatus(UUID businessId, InvoiceStatus status);
    
    List<InvoiceResponse> getInvoicesByClient(UUID businessId, UUID clientId);
    
    PaginatedInvoiceResponse searchInvoices(UUID businessId, InvoiceSearchFilters filters);
    
    InvoiceResponse updateInvoice(UUID invoiceId, UUID businessId, UpdateInvoiceRequest request);
    
    void deleteInvoice(UUID invoiceId, UUID businessId);
    
    void archiveInvoice(UUID invoiceId, UUID businessId);
    
    // Invoice status management
    InvoiceResponse markAsSent(UUID invoiceId, UUID businessId);
    
    InvoiceResponse markAsPaid(UUID invoiceId, UUID businessId);
    
    InvoiceResponse markAsCancelled(UUID invoiceId, UUID businessId);
    
    // Invoice items management
    InvoiceResponse addInvoiceItem(UUID invoiceId, UUID businessId, CreateInvoiceItemRequest request);
    
    InvoiceResponse updateInvoiceItem(UUID invoiceId, UUID businessId, UUID itemId, UpdateInvoiceItemRequest request);
    
    InvoiceResponse removeInvoiceItem(UUID invoiceId, UUID businessId, UUID itemId);
    
    // Payment management
    InvoiceResponse addPayment(UUID invoiceId, UUID businessId, CreatePaymentRequest request);
    
    InvoiceResponse updatePayment(UUID invoiceId, UUID businessId, UUID paymentId, UpdatePaymentRequest request);
    
    InvoiceResponse removePayment(UUID invoiceId, UUID businessId, UUID paymentId);
    
    List<PaymentResponse> getInvoicePayments(UUID invoiceId, UUID businessId);
    
    // Invoice conversion
    InvoiceResponse createInvoiceFromQuote(UUID businessId, UUID quoteId, CreateInvoiceFromQuoteRequest request);
    
    // Statistics and reporting
    InvoiceStatsResponse getInvoiceStats(UUID businessId);
    
    List<InvoiceResponse> getOverdueInvoices(UUID businessId);
    
    List<InvoiceResponse> getInvoicesDueSoon(UUID businessId, int daysAhead);
    
    // Debug methods
    long getTotalInvoiceCount();
    
    long getInvoiceCountByBusinessId(UUID businessId);
}
