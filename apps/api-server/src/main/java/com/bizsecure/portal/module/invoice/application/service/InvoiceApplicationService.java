package com.bizsecure.portal.module.invoice.application.service;

import com.bizsecure.portal.module.invoice.application.dto.*;
import com.bizsecure.portal.module.invoice.application.port.primary.InvoiceUseCase;
import com.bizsecure.portal.module.invoice.application.port.secondary.InvoiceRepositoryPort;
import com.bizsecure.portal.module.invoice.domain.entity.Invoice;
import com.bizsecure.portal.module.invoice.domain.entity.InvoiceItem;
import com.bizsecure.portal.module.invoice.domain.entity.Payment;
import com.bizsecure.portal.module.invoice.domain.exception.InvoiceNotFoundException;
import com.bizsecure.portal.module.invoice.domain.exception.InvoiceValidationException;
import com.bizsecure.portal.module.invoice.domain.exception.PaymentValidationException;
import com.bizsecure.portal.module.invoice.domain.valueobject.InvoiceNumber;
import com.bizsecure.portal.module.invoice.domain.valueobject.InvoiceStatus;
import com.bizsecure.portal.module.invoice.domain.valueobject.Money;
import com.bizsecure.portal.websocket.service.WebSocketService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@Transactional
public class InvoiceApplicationService implements InvoiceUseCase {
    
    private final InvoiceRepositoryPort invoiceRepository;
    private final WebSocketService webSocketService;
    
    public InvoiceApplicationService(InvoiceRepositoryPort invoiceRepository, WebSocketService webSocketService) {
        this.invoiceRepository = invoiceRepository;
        this.webSocketService = webSocketService;
    }
    
    @Override
    public InvoiceResponse createInvoice(UUID businessId, CreateInvoiceRequest request) {
        validateCreateInvoiceRequest(request);
        
        InvoiceNumber invoiceNumber = new InvoiceNumber(request.getInvoiceNumber());
        
        // Check if invoice number already exists for this business
        if (invoiceRepository.existsByBusinessIdAndInvoiceNumber(businessId, request.getInvoiceNumber())) {
            throw new InvoiceValidationException("Invoice number already exists: " + request.getInvoiceNumber());
        }
        
        Invoice invoice = new Invoice(
            businessId,
            request.getClientId(),
            invoiceNumber,
            request.getIssueDate(),
            request.getDueDate()
        );
        
        // Set optional fields
        if (request.getQuoteId() != null) {
            invoice.setQuoteId(request.getQuoteId());
        }
        if (request.getPaymentTerms() != null) {
            invoice.setPaymentTerms(request.getPaymentTerms());
        }
        if (request.getNotes() != null) {
            invoice.setNotes(request.getNotes());
        }
        
        // Add invoice items
        for (CreateInvoiceItemRequest itemRequest : request.getItems()) {
            InvoiceItem item = createInvoiceItemFromRequest(itemRequest);
            invoice.addItem(item);
        }
        
        Invoice savedInvoice = invoiceRepository.save(invoice);
        
        // Send WebSocket notification
        InvoiceResponse response = mapToInvoiceResponse(savedInvoice);
        webSocketService.notifyInvoiceCreated(businessId.toString(), response);
        
        return response;
    }
    
    @Override
    @Transactional(readOnly = true)
    public InvoiceResponse getInvoiceById(UUID invoiceId, UUID businessId) {
        Invoice invoice = invoiceRepository.findByIdAndBusinessId(invoiceId, businessId)
            .orElseThrow(() -> new InvoiceNotFoundException(invoiceId, businessId));
        
        return mapToInvoiceResponse(invoice);
    }
    
    @Override
    @Transactional(readOnly = true)
    public List<InvoiceResponse> getAllInvoices(UUID businessId) {
        List<Invoice> invoices = invoiceRepository.findByBusinessId(businessId);
        return invoices.stream()
            .map(this::mapToInvoiceResponse)
            .collect(Collectors.toList());
    }
    
    @Override
    @Transactional(readOnly = true)
    public List<InvoiceResponse> getInvoicesByStatus(UUID businessId, InvoiceStatus status) {
        List<Invoice> invoices = invoiceRepository.findByBusinessIdAndStatus(businessId, status);
        return invoices.stream()
            .map(this::mapToInvoiceResponse)
            .collect(Collectors.toList());
    }
    
    @Override
    @Transactional(readOnly = true)
    public List<InvoiceResponse> getInvoicesByClient(UUID businessId, UUID clientId) {
        List<Invoice> invoices = invoiceRepository.findByBusinessIdAndClientId(businessId, clientId);
        return invoices.stream()
            .map(this::mapToInvoiceResponse)
            .collect(Collectors.toList());
    }
    
    @Override
    @Transactional(readOnly = true)
    public PaginatedInvoiceResponse searchInvoices(UUID businessId, InvoiceSearchFilters filters) {
        // For now, implement a basic search that delegates to the repository
        // In a full implementation, this would use a more sophisticated search service
        
        // Set default pagination if not provided
        int page = filters.getPage() != null ? filters.getPage() : 1;
        int limit = filters.getLimit() != null ? filters.getLimit() : 20;
        // TODO: Implement sorting logic using sortBy and sortOrder
        // String sortBy = filters.getSortBy() != null ? filters.getSortBy() : "createdAt";
        // String sortOrder = filters.getSortOrder() != null ? filters.getSortOrder() : "desc";
        
        // TODO: Implement comprehensive search logic
        // This would involve:
        // 1. Building dynamic queries based on filters
        // 2. Applying pagination
        // 3. Sorting
        // 4. Calculating statistics
        
        // For now, return a basic implementation
        List<Invoice> allInvoices = invoiceRepository.findByBusinessId(businessId);
        
        // Apply basic filtering (simplified implementation)
        List<Invoice> filteredInvoices = allInvoices.stream()
            .filter(invoice -> {
                // Apply status filter
                if (filters.getStatus() != null && !filters.getStatus().isEmpty()) {
                    return filters.getStatus().contains(invoice.getStatus().getCode());
                }
                return true;
            })
            .filter(invoice -> {
                // Apply client filter
                if (filters.getClientId() != null && !filters.getClientId().isEmpty()) {
                    return filters.getClientId().contains(invoice.getClientId());
                }
                return true;
            })
            .filter(invoice -> {
                // Apply global search
                if (filters.getGlobalSearch() != null && !filters.getGlobalSearch().trim().isEmpty()) {
                    String searchTerm = filters.getGlobalSearch().toLowerCase();
                    return invoice.getInvoiceNumber().getValue().toLowerCase().contains(searchTerm) ||
                           invoice.getNotes() != null && invoice.getNotes().toLowerCase().contains(searchTerm);
                }
                return true;
            })
            .collect(Collectors.toList());
        
        // Apply pagination
        int total = filteredInvoices.size();
        // int totalPages = (int) Math.ceil((double) total / limit); // TODO: Use in pagination info
        int startIndex = (page - 1) * limit;
        int endIndex = Math.min(startIndex + limit, total);
        
        List<Invoice> paginatedInvoices = filteredInvoices.subList(startIndex, endIndex);
        
        // Convert to response DTOs
        List<EnhancedInvoiceResponse> invoiceResponses = paginatedInvoices.stream()
            .map(this::mapToEnhancedInvoiceResponse)
            .collect(Collectors.toList());
        
        // Create pagination info
        PaginatedInvoiceResponse.PaginationInfo paginationInfo = 
            new PaginatedInvoiceResponse.PaginationInfo(page, limit, (long) total);
        
        // Create statistics (simplified)
        PaginatedInvoiceResponse.InvoiceStats stats = new PaginatedInvoiceResponse.InvoiceStats();
        stats.setTotal((long) total);
        stats.setDraft((long) filteredInvoices.stream().filter(i -> i.getStatus() == InvoiceStatus.DRAFT).count());
        stats.setSent((long) filteredInvoices.stream().filter(i -> i.getStatus() == InvoiceStatus.SENT).count());
        stats.setPaid((long) filteredInvoices.stream().filter(i -> i.getStatus() == InvoiceStatus.PAID).count());
        stats.setOverdue((long) filteredInvoices.stream().filter(i -> i.getStatus() == InvoiceStatus.OVERDUE).count());
        stats.setCancelled((long) filteredInvoices.stream().filter(i -> i.getStatus() == InvoiceStatus.CANCELLED).count());
        stats.setArchived((long) filteredInvoices.stream().filter(i -> i.getStatus() == InvoiceStatus.ARCHIVED).count());
        
        return new PaginatedInvoiceResponse(invoiceResponses, paginationInfo, stats);
    }
    
    @Override
    public InvoiceResponse updateInvoice(UUID invoiceId, UUID businessId, UpdateInvoiceRequest request) {
        Invoice invoice = invoiceRepository.findByIdAndBusinessId(invoiceId, businessId)
            .orElseThrow(() -> new InvoiceNotFoundException(invoiceId, businessId));
        
        // Update fields if provided
        if (request.getClientId() != null) {
            invoice.setClientId(request.getClientId());
        }
        if (request.getQuoteId() != null) {
            invoice.setQuoteId(request.getQuoteId());
        }
        if (request.getInvoiceNumber() != null) {
            InvoiceNumber newInvoiceNumber = new InvoiceNumber(request.getInvoiceNumber());
            if (!invoice.getInvoiceNumber().getValue().equals(request.getInvoiceNumber()) &&
                invoiceRepository.existsByBusinessIdAndInvoiceNumber(businessId, request.getInvoiceNumber())) {
                throw new InvoiceValidationException("Invoice number already exists: " + request.getInvoiceNumber());
            }
            invoice.setInvoiceNumber(newInvoiceNumber);
        }
        if (request.getIssueDate() != null) {
            invoice.setIssueDate(request.getIssueDate());
        }
        if (request.getDueDate() != null) {
            invoice.updateDueDate(request.getDueDate());
        }
        if (request.getPaymentTerms() != null) {
            invoice.updatePaymentTerms(request.getPaymentTerms());
        }
        if (request.getNotes() != null) {
            invoice.updateNotes(request.getNotes());
        }
        
        // Update items if provided
        if (request.getItems() != null) {
            updateInvoiceItems(invoice, request.getItems());
        }
        
        Invoice savedInvoice = invoiceRepository.save(invoice);
        
        // Send WebSocket notification
        InvoiceResponse response = mapToInvoiceResponse(savedInvoice);
        webSocketService.notifyInvoiceUpdated(businessId.toString(), response);
        
        return response;
    }
    
    @Override
    public void deleteInvoice(UUID invoiceId, UUID businessId) {
        if (!invoiceRepository.existsByIdAndBusinessId(invoiceId, businessId)) {
            throw new InvoiceNotFoundException(invoiceId, businessId);
        }
        
        invoiceRepository.deleteByIdAndBusinessId(invoiceId, businessId);
        
        // Send WebSocket notification
        webSocketService.notifyInvoiceDeleted(businessId.toString(), invoiceId.toString());
    }
    
    @Override
    public void archiveInvoice(UUID invoiceId, UUID businessId) {
        Invoice invoice = invoiceRepository.findByIdAndBusinessId(invoiceId, businessId)
            .orElseThrow(() -> new InvoiceNotFoundException(invoiceId, businessId));
        
        invoice.markAsArchived();
        invoiceRepository.save(invoice);
    }
    
    @Override
    public InvoiceResponse markAsSent(UUID invoiceId, UUID businessId) {
        Invoice invoice = invoiceRepository.findByIdAndBusinessId(invoiceId, businessId)
            .orElseThrow(() -> new InvoiceNotFoundException(invoiceId, businessId));
        
        String oldStatus = invoice.getStatus().name();
        invoice.markAsSent();
        Invoice savedInvoice = invoiceRepository.save(invoice);
        
        // Send WebSocket notification
        InvoiceResponse response = mapToInvoiceResponse(savedInvoice);
        webSocketService.notifyInvoiceStatusChanged(businessId.toString(), response, oldStatus, "SENT");
        
        return response;
    }
    
    @Override
    public InvoiceResponse markAsPaid(UUID invoiceId, UUID businessId) {
        Invoice invoice = invoiceRepository.findByIdAndBusinessId(invoiceId, businessId)
            .orElseThrow(() -> new InvoiceNotFoundException(invoiceId, businessId));
        
        String oldStatus = invoice.getStatus().name();
        invoice.markAsPaid();
        Invoice savedInvoice = invoiceRepository.save(invoice);
        
        // Send WebSocket notification
        InvoiceResponse response = mapToInvoiceResponse(savedInvoice);
        webSocketService.notifyInvoiceStatusChanged(businessId.toString(), response, oldStatus, "PAID");
        
        return response;
    }
    
    @Override
    public InvoiceResponse markAsCancelled(UUID invoiceId, UUID businessId) {
        Invoice invoice = invoiceRepository.findByIdAndBusinessId(invoiceId, businessId)
            .orElseThrow(() -> new InvoiceNotFoundException(invoiceId, businessId));
        
        String oldStatus = invoice.getStatus().name();
        invoice.markAsCancelled();
        Invoice savedInvoice = invoiceRepository.save(invoice);
        
        // Send WebSocket notification
        InvoiceResponse response = mapToInvoiceResponse(savedInvoice);
        webSocketService.notifyInvoiceStatusChanged(businessId.toString(), response, oldStatus, "CANCELLED");
        
        return response;
    }
    
    @Override
    public InvoiceResponse addInvoiceItem(UUID invoiceId, UUID businessId, CreateInvoiceItemRequest request) {
        Invoice invoice = invoiceRepository.findByIdAndBusinessId(invoiceId, businessId)
            .orElseThrow(() -> new InvoiceNotFoundException(invoiceId, businessId));
        
        InvoiceItem item = createInvoiceItemFromRequest(request);
        invoice.addItem(item);
        
        Invoice savedInvoice = invoiceRepository.save(invoice);
        
        // Send WebSocket notification
        InvoiceResponse response = mapToInvoiceResponse(savedInvoice);
        webSocketService.notifyInvoiceItemAdded(businessId.toString(), response, mapToInvoiceItemResponse(item));
        
        return response;
    }
    
    @Override
    public InvoiceResponse updateInvoiceItem(UUID invoiceId, UUID businessId, UUID itemId, UpdateInvoiceItemRequest request) {
        Invoice invoice = invoiceRepository.findByIdAndBusinessId(invoiceId, businessId)
            .orElseThrow(() -> new InvoiceNotFoundException(invoiceId, businessId));
        
        InvoiceItem existingItem = findInvoiceItemById(invoice, itemId);
        InvoiceItem updatedItem = updateInvoiceItemFromRequest(existingItem, request);
        
        invoice.updateItem(existingItem, updatedItem);
        
        Invoice savedInvoice = invoiceRepository.save(invoice);
        
        // Send WebSocket notification
        InvoiceResponse response = mapToInvoiceResponse(savedInvoice);
        webSocketService.notifyInvoiceItemUpdated(businessId.toString(), response, mapToInvoiceItemResponse(updatedItem));
        
        return response;
    }
    
    @Override
    public InvoiceResponse removeInvoiceItem(UUID invoiceId, UUID businessId, UUID itemId) {
        Invoice invoice = invoiceRepository.findByIdAndBusinessId(invoiceId, businessId)
            .orElseThrow(() -> new InvoiceNotFoundException(invoiceId, businessId));
        
        InvoiceItem item = findInvoiceItemById(invoice, itemId);
        invoice.removeItem(item);
        
        Invoice savedInvoice = invoiceRepository.save(invoice);
        
        // Send WebSocket notification
        InvoiceResponse response = mapToInvoiceResponse(savedInvoice);
        webSocketService.notifyInvoiceItemRemoved(businessId.toString(), response, itemId.toString());
        
        return response;
    }
    
    @Override
    public InvoiceResponse addPayment(UUID invoiceId, UUID businessId, CreatePaymentRequest request) {
        Invoice invoice = invoiceRepository.findByIdAndBusinessId(invoiceId, businessId)
            .orElseThrow(() -> new InvoiceNotFoundException(invoiceId, businessId));
        
        Money paymentAmount = new Money(request.getAmount());
        Money remainingAmount = invoice.getRemainingAmount();
        
        if (paymentAmount.getAmount().compareTo(remainingAmount.getAmount()) > 0) {
            throw PaymentValidationException.amountExceedsInvoice(
                paymentAmount.getAmount(), remainingAmount.getAmount());
        }
        
        Payment payment = new Payment(
            paymentAmount,
            request.getPaymentDate(),
            request.getPaymentMethod()
        );
        
        if (request.getReference() != null) {
            payment.updateReference(request.getReference());
        }
        if (request.getNotes() != null) {
            payment.updateNotes(request.getNotes());
        }
        
        invoice.addPayment(payment);
        
        Invoice savedInvoice = invoiceRepository.save(invoice);
        
        // Send WebSocket notification
        InvoiceResponse response = mapToInvoiceResponse(savedInvoice);
        webSocketService.notifyPaymentAdded(businessId.toString(), response, mapToPaymentResponse(payment));
        
        return response;
    }
    
    @Override
    public InvoiceResponse updatePayment(UUID invoiceId, UUID businessId, UUID paymentId, UpdatePaymentRequest request) {
        Invoice invoice = invoiceRepository.findByIdAndBusinessId(invoiceId, businessId)
            .orElseThrow(() -> new InvoiceNotFoundException(invoiceId, businessId));
        
        Payment payment = findPaymentById(invoice, paymentId);
        
        if (request.getAmount() != null) {
            payment.updateAmount(new Money(request.getAmount()));
        }
        if (request.getPaymentDate() != null) {
            payment.updatePaymentDate(request.getPaymentDate());
        }
        if (request.getPaymentMethod() != null) {
            payment.updatePaymentMethod(request.getPaymentMethod());
        }
        if (request.getReference() != null) {
            payment.updateReference(request.getReference());
        }
        if (request.getNotes() != null) {
            payment.updateNotes(request.getNotes());
        }
        
        Invoice savedInvoice = invoiceRepository.save(invoice);
        
        // Send WebSocket notification
        InvoiceResponse response = mapToInvoiceResponse(savedInvoice);
        webSocketService.notifyPaymentUpdated(businessId.toString(), response, mapToPaymentResponse(payment));
        
        return response;
    }
    
    @Override
    public InvoiceResponse removePayment(UUID invoiceId, UUID businessId, UUID paymentId) {
        Invoice invoice = invoiceRepository.findByIdAndBusinessId(invoiceId, businessId)
            .orElseThrow(() -> new InvoiceNotFoundException(invoiceId, businessId));
        
        Payment payment = findPaymentById(invoice, paymentId);
        invoice.removePayment(payment);
        
        Invoice savedInvoice = invoiceRepository.save(invoice);
        
        // Send WebSocket notification
        InvoiceResponse response = mapToInvoiceResponse(savedInvoice);
        webSocketService.notifyPaymentRemoved(businessId.toString(), response, paymentId.toString());
        
        return response;
    }
    
    @Override
    @Transactional(readOnly = true)
    public List<PaymentResponse> getInvoicePayments(UUID invoiceId, UUID businessId) {
        Invoice invoice = invoiceRepository.findByIdAndBusinessId(invoiceId, businessId)
            .orElseThrow(() -> new InvoiceNotFoundException(invoiceId, businessId));
        
        return invoice.getPayments().stream()
            .map(this::mapToPaymentResponse)
            .collect(Collectors.toList());
    }
    
    @Override
    public InvoiceResponse createInvoiceFromQuote(UUID businessId, UUID quoteId, CreateInvoiceFromQuoteRequest request) {
        // TODO: Implement quote to invoice conversion
        // This would involve fetching the quote, converting its items to invoice items,
        // and creating a new invoice with the quote's data
        throw new UnsupportedOperationException("Quote to invoice conversion not yet implemented");
    }
    
    @Override
    @Transactional(readOnly = true)
    public InvoiceStatsResponse getInvoiceStats(UUID businessId) {
        long totalInvoices = invoiceRepository.countByBusinessId(businessId);
        long draftInvoices = invoiceRepository.countByBusinessIdAndStatus(businessId, InvoiceStatus.DRAFT);
        long sentInvoices = invoiceRepository.countByBusinessIdAndStatus(businessId, InvoiceStatus.SENT);
        long paidInvoices = invoiceRepository.countByBusinessIdAndStatus(businessId, InvoiceStatus.PAID);
        long overdueInvoices = invoiceRepository.countByBusinessIdAndStatus(businessId, InvoiceStatus.OVERDUE);
        long cancelledInvoices = invoiceRepository.countByBusinessIdAndStatus(businessId, InvoiceStatus.CANCELLED);
        long archivedInvoices = invoiceRepository.countByBusinessIdAndStatus(businessId, InvoiceStatus.ARCHIVED);
        
        // TODO: Calculate financial statistics
        // This would require additional repository methods to calculate totals
        
        InvoiceStatsResponse stats = new InvoiceStatsResponse();
        stats.setTotalInvoices(totalInvoices);
        stats.setDraftInvoices(draftInvoices);
        stats.setSentInvoices(sentInvoices);
        stats.setPaidInvoices(paidInvoices);
        stats.setOverdueInvoices(overdueInvoices);
        stats.setCancelledInvoices(cancelledInvoices);
        stats.setArchivedInvoices(archivedInvoices);
        
        return stats;
    }
    
    @Override
    @Transactional(readOnly = true)
    public List<InvoiceResponse> getOverdueInvoices(UUID businessId) {
        List<Invoice> overdueInvoices = invoiceRepository.findOverdueInvoices(businessId);
        return overdueInvoices.stream()
            .map(this::mapToInvoiceResponse)
            .collect(Collectors.toList());
    }
    
    @Override
    @Transactional(readOnly = true)
    public List<InvoiceResponse> getInvoicesDueSoon(UUID businessId, int daysAhead) {
        LocalDate fromDate = LocalDate.now();
        LocalDate toDate = LocalDate.now().plusDays(daysAhead);
        
        List<Invoice> dueSoonInvoices = invoiceRepository.findInvoicesDueSoon(businessId, fromDate, toDate);
        return dueSoonInvoices.stream()
            .map(this::mapToInvoiceResponse)
            .collect(Collectors.toList());
    }
    
    // Private helper methods
    
    private void validateCreateInvoiceRequest(CreateInvoiceRequest request) {
        if (request == null) {
            throw new InvoiceValidationException("Create invoice request cannot be null");
        }
        if (request.getClientId() == null) {
            throw InvoiceValidationException.missingRequiredField("clientId");
        }
        if (request.getInvoiceNumber() == null || request.getInvoiceNumber().trim().isEmpty()) {
            throw InvoiceValidationException.missingRequiredField("invoiceNumber");
        }
        if (request.getIssueDate() == null) {
            throw InvoiceValidationException.missingRequiredField("issueDate");
        }
        if (request.getItems() == null || request.getItems().isEmpty()) {
            throw InvoiceValidationException.missingRequiredField("items");
        }
    }
    
    private InvoiceItem createInvoiceItemFromRequest(CreateInvoiceItemRequest request) {
        Money unitPrice = new Money(request.getUnitPrice());
        return new InvoiceItem(
            request.getProductId(),
            request.getDescription(),
            request.getQuantity(),
            unitPrice,
            request.getVatRate()
        );
    }
    
    private InvoiceItem updateInvoiceItemFromRequest(InvoiceItem existingItem, UpdateInvoiceItemRequest request) {
        InvoiceItem updatedItem = new InvoiceItem(
            existingItem.getId(),
            request.getProductId() != null ? request.getProductId() : existingItem.getProductId(),
            request.getDescription() != null ? request.getDescription() : existingItem.getDescription(),
            request.getQuantity() != null ? request.getQuantity() : existingItem.getQuantity(),
            request.getUnitPrice() != null ? new Money(request.getUnitPrice()) : existingItem.getUnitPrice(),
            request.getVatRate() != null ? request.getVatRate() : existingItem.getVatRate(),
            existingItem.getLineTotal(),
            request.getSortOrder() != null ? request.getSortOrder() : existingItem.getSortOrder()
        );
        return updatedItem;
    }
    
    private void updateInvoiceItems(Invoice invoice, List<UpdateInvoiceItemRequest> itemRequests) {
        // This is a simplified implementation
        // In a real scenario, you might want to handle item updates more carefully
        for (UpdateInvoiceItemRequest itemRequest : itemRequests) {
            InvoiceItem existingItem = findInvoiceItemById(invoice, itemRequest.getItemId());
            InvoiceItem updatedItem = updateInvoiceItemFromRequest(existingItem, itemRequest);
            invoice.updateItem(existingItem, updatedItem);
        }
    }
    
    private InvoiceItem findInvoiceItemById(Invoice invoice, UUID itemId) {
        return invoice.getItems().stream()
            .filter(item -> item.getId().equals(itemId))
            .findFirst()
            .orElseThrow(() -> new InvoiceValidationException("Invoice item not found: " + itemId));
    }
    
    private Payment findPaymentById(Invoice invoice, UUID paymentId) {
        return invoice.getPayments().stream()
            .filter(payment -> payment.getId().equals(paymentId))
            .findFirst()
            .orElseThrow(() -> PaymentValidationException.paymentNotFound(paymentId.toString()));
    }
    
    private InvoiceResponse mapToInvoiceResponse(Invoice invoice) {
        InvoiceResponse response = new InvoiceResponse();
        response.setId(invoice.getId());
        response.setBusinessId(invoice.getBusinessId());
        response.setClientId(invoice.getClientId());
        response.setQuoteId(invoice.getQuoteId());
        response.setInvoiceNumber(invoice.getInvoiceNumber().getValue());
        response.setIssueDate(invoice.getIssueDate());
        response.setDueDate(invoice.getDueDate());
        response.setStatus(invoice.getStatus());
        response.setSubtotal(invoice.getSubtotal().getAmount());
        response.setTotalVat(invoice.getTotalVat().getAmount());
        response.setTotalAmount(invoice.getTotalAmount().getAmount());
        response.setPaidAmount(invoice.getPaidAmount().getAmount());
        response.setRemainingAmount(invoice.getRemainingAmount().getAmount());
        response.setPaymentTerms(invoice.getPaymentTerms());
        response.setNotes(invoice.getNotes());
        response.setCreatedAt(invoice.getCreatedAt());
        response.setUpdatedAt(invoice.getUpdatedAt());
        
        // Map items
        response.setItems(invoice.getItems().stream()
            .map(this::mapToInvoiceItemResponse)
            .collect(Collectors.toList()));
        
        // Map payments
        response.setPayments(invoice.getPayments().stream()
            .map(this::mapToPaymentResponse)
            .collect(Collectors.toList()));
        
        // Set computed fields
        response.setFullyPaid(invoice.isFullyPaid());
        response.setOverdue(invoice.isOverdue());
        response.setPartiallyPaid(invoice.isPartiallyPaid());
        response.setDaysOverdue(invoice.getDaysOverdue());
        
        return response;
    }
    
    private InvoiceItemResponse mapToInvoiceItemResponse(InvoiceItem item) {
        InvoiceItemResponse response = new InvoiceItemResponse();
        response.setId(item.getId());
        response.setProductId(item.getProductId());
        response.setDescription(item.getDescription());
        response.setQuantity(item.getQuantity());
        response.setUnitPrice(item.getUnitPrice().getAmount());
        response.setVatRate(item.getVatRate());
        response.setSubtotal(item.getSubtotal().getAmount());
        response.setVatAmount(item.getVatAmount().getAmount());
        response.setLineTotal(item.getLineTotal().getAmount());
        response.setSortOrder(item.getSortOrder());
        return response;
    }
    
    private PaymentResponse mapToPaymentResponse(Payment payment) {
        PaymentResponse response = new PaymentResponse();
        response.setId(payment.getId());
        response.setAmount(payment.getAmount().getAmount());
        response.setPaymentDate(payment.getPaymentDate());
        response.setPaymentMethod(payment.getPaymentMethod());
        response.setReference(payment.getReference());
        response.setNotes(payment.getNotes());
        response.setRecent(payment.isRecent());
        response.setOverdue(payment.isOverdue());
        return response;
    }
    
    private EnhancedInvoiceResponse mapToEnhancedInvoiceResponse(Invoice invoice) {
        EnhancedInvoiceResponse response = new EnhancedInvoiceResponse();
        response.setId(invoice.getId());
        response.setInvoiceNumber(invoice.getInvoiceNumber().getValue());
        response.setClientId(invoice.getClientId());
        response.setIssueDate(invoice.getIssueDate());
        response.setDueDate(invoice.getDueDate());
        response.setCreatedAt(invoice.getCreatedAt());
        response.setUpdatedAt(invoice.getUpdatedAt());
        response.setStatus(invoice.getStatus().getCode());
        response.setSubtotal(invoice.getSubtotal().getAmount());
        response.setTotalVat(invoice.getTotalVat().getAmount());
        response.setTotalAmount(invoice.getTotalAmount().getAmount());
        response.setPaidAmount(invoice.getPaidAmount().getAmount());
        response.setRemainingAmount(invoice.getRemainingAmount().getAmount());
        response.setPaymentTerms(invoice.getPaymentTerms());
        response.setNotes(invoice.getNotes());
        response.setQuoteId(invoice.getQuoteId());
        response.setBusinessId(invoice.getBusinessId());
        response.setItemCount(invoice.getItems().size());
        
        // Map items
        response.setItems(invoice.getItems().stream()
            .map(this::mapToInvoiceItemResponse)
            .collect(Collectors.toList()));
        
        // Map payments
        response.setPayments(invoice.getPayments().stream()
            .map(this::mapToPaymentResponse)
            .collect(Collectors.toList()));
        
        // Set default values for new fields (these would be populated from the enhanced entity)
        response.setPriority("medium"); // Default priority
        response.setCurrency("EUR"); // Default currency
        response.setVersion(1); // Default version
        
        return response;
    }
    
    @Override
    @Transactional(readOnly = true)
    public long getTotalInvoiceCount() {
        return invoiceRepository.count();
    }
    
    @Override
    @Transactional(readOnly = true)
    public long getInvoiceCountByBusinessId(UUID businessId) {
        return invoiceRepository.countByBusinessId(businessId);
    }
}
