package com.bizsecure.portal.module.invoice.infrastructure.adapter.secondary;

import com.bizsecure.portal.module.invoice.application.port.secondary.InvoiceRepositoryPort;
import com.bizsecure.portal.module.invoice.domain.entity.Invoice;
import com.bizsecure.portal.module.invoice.domain.entity.InvoiceItem;
import com.bizsecure.portal.module.invoice.domain.entity.Payment;
import com.bizsecure.portal.module.invoice.domain.valueobject.InvoiceNumber;
import com.bizsecure.portal.module.invoice.domain.valueobject.InvoiceStatus;
import com.bizsecure.portal.module.invoice.domain.valueobject.Money;
import com.bizsecure.portal.module.invoice.infrastructure.persistence.entity.InvoiceEntity;
import com.bizsecure.portal.module.invoice.infrastructure.persistence.entity.InvoiceItemEntity;
import com.bizsecure.portal.module.invoice.infrastructure.persistence.entity.PaymentEntity;
import com.bizsecure.portal.module.invoice.infrastructure.persistence.repository.InvoiceJpaRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Component;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import java.util.stream.Collectors;

@Component
public class InvoiceRepositoryAdapter implements InvoiceRepositoryPort {
    
    private final InvoiceJpaRepository invoiceJpaRepository;
    
    public InvoiceRepositoryAdapter(InvoiceJpaRepository invoiceJpaRepository) {
        this.invoiceJpaRepository = invoiceJpaRepository;
    }
    
    @Override
    public Invoice save(Invoice invoice) {
        InvoiceEntity entity = mapToEntity(invoice);
        InvoiceEntity savedEntity = invoiceJpaRepository.save(entity);
        return mapToDomain(savedEntity);
    }
    
    @Override
    public Optional<Invoice> findById(UUID invoiceId) {
        return invoiceJpaRepository.findById(invoiceId)
            .map(this::mapToDomain);
    }
    
    @Override
    public Optional<Invoice> findByIdAndBusinessId(UUID invoiceId, UUID businessId) {
        return invoiceJpaRepository.findByIdAndBusinessId(invoiceId, businessId)
            .map(this::mapToDomain);
    }
    
    @Override
    public List<Invoice> findByBusinessId(UUID businessId) {
        return invoiceJpaRepository.findByBusinessId(businessId).stream()
            .map(entity -> mapToDomain(entity))
            .collect(Collectors.toList());
    }
    
    @Override
    public void deleteById(UUID invoiceId) {
        invoiceJpaRepository.deleteById(invoiceId);
    }
    
    @Override
    public void deleteByIdAndBusinessId(UUID invoiceId, UUID businessId) {
        invoiceJpaRepository.deleteByIdAndBusinessId(invoiceId, businessId);
    }
    
    @Override
    public List<Invoice> findByBusinessIdAndStatus(UUID businessId, InvoiceStatus status) {
        InvoiceEntity.InvoiceStatus entityStatus = mapToEntityStatus(status);
        return invoiceJpaRepository.findByBusinessIdAndStatus(businessId, entityStatus).stream()
            .map(entity -> mapToDomain(entity))
            .collect(Collectors.toList());
    }
    
    @Override
    public List<Invoice> findByBusinessIdAndClientId(UUID businessId, UUID clientId) {
        return invoiceJpaRepository.findByBusinessIdAndClientId(businessId, clientId).stream()
            .map(entity -> mapToDomain(entity))
            .collect(Collectors.toList());
    }
    
    @Override
    public List<Invoice> findByBusinessIdAndQuoteId(UUID businessId, UUID quoteId) {
        return invoiceJpaRepository.findByBusinessIdAndQuoteId(businessId, quoteId).stream()
            .map(entity -> mapToDomain(entity))
            .collect(Collectors.toList());
    }
    
    @Override
    public Optional<Invoice> findByBusinessIdAndInvoiceNumber(UUID businessId, String invoiceNumber) {
        return invoiceJpaRepository.findByBusinessIdAndInvoiceNumber(businessId, invoiceNumber)
            .map(entity -> mapToDomain(entity));
    }
    
    @Override
    public List<Invoice> findByBusinessIdAndIssueDateBetween(UUID businessId, LocalDate startDate, LocalDate endDate) {
        return invoiceJpaRepository.findByBusinessIdAndIssueDateBetween(businessId, startDate, endDate).stream()
            .map(entity -> mapToDomain(entity))
            .collect(Collectors.toList());
    }
    
    @Override
    public List<Invoice> findByBusinessIdAndDueDateBetween(UUID businessId, LocalDate startDate, LocalDate endDate) {
        return invoiceJpaRepository.findByBusinessIdAndDueDateBetween(businessId, startDate, endDate).stream()
            .map(entity -> mapToDomain(entity))
            .collect(Collectors.toList());
    }
    
    @Override
    public List<Invoice> findOverdueInvoices(UUID businessId) {
        return invoiceJpaRepository.findOverdueInvoices(businessId, LocalDate.now()).stream()
            .map(entity -> mapToDomain(entity))
            .collect(Collectors.toList());
    }
    
    @Override
    public List<Invoice> findInvoicesDueSoon(UUID businessId, LocalDate fromDate, LocalDate toDate) {
        return invoiceJpaRepository.findInvoicesDueSoon(businessId, fromDate, toDate).stream()
            .map(entity -> mapToDomain(entity))
            .collect(Collectors.toList());
    }
    
    @Override
    public List<Invoice> findUnpaidInvoices(UUID businessId) {
        return invoiceJpaRepository.findUnpaidInvoices(businessId).stream()
            .map(entity -> mapToDomain(entity))
            .collect(Collectors.toList());
    }
    
    @Override
    public List<Invoice> findPartiallyPaidInvoices(UUID businessId) {
        return invoiceJpaRepository.findPartiallyPaidInvoices(businessId).stream()
            .map(entity -> mapToDomain(entity))
            .collect(Collectors.toList());
    }
    
    @Override
    public long count() {
        return invoiceJpaRepository.count();
    }
    
    @Override
    public long countByBusinessId(UUID businessId) {
        return invoiceJpaRepository.countByBusinessId(businessId);
    }
    
    @Override
    public long countByBusinessIdAndStatus(UUID businessId, InvoiceStatus status) {
        InvoiceEntity.InvoiceStatus entityStatus = mapToEntityStatus(status);
        return invoiceJpaRepository.countByBusinessIdAndStatus(businessId, entityStatus);
    }
    
    @Override
    public boolean existsByIdAndBusinessId(UUID invoiceId, UUID businessId) {
        return invoiceJpaRepository.findByIdAndBusinessId(invoiceId, businessId).isPresent();
    }
    
    @Override
    public boolean existsByBusinessIdAndInvoiceNumber(UUID businessId, String invoiceNumber) {
        return invoiceJpaRepository.existsByBusinessIdAndInvoiceNumber(businessId, invoiceNumber);
    }
    
    @Override
    public List<Invoice> findByBusinessIdWithPagination(UUID businessId, int page, int size) {
        Pageable pageable = PageRequest.of(page, size);
        return invoiceJpaRepository.findByBusinessId(businessId, pageable).stream()
            .map(entity -> mapToDomain(entity))
            .collect(Collectors.toList());
    }
    
    @Override
    public List<Invoice> findByBusinessIdAndStatusWithPagination(UUID businessId, InvoiceStatus status, int page, int size) {
        InvoiceEntity.InvoiceStatus entityStatus = mapToEntityStatus(status);
        Pageable pageable = PageRequest.of(page, size);
        return invoiceJpaRepository.findByBusinessIdAndStatus(businessId, entityStatus, pageable).stream()
            .map(entity -> mapToDomain(entity))
            .collect(Collectors.toList());
    }
    
    @Override
    public Page<Invoice> findByBusinessIdWithFilters(Object searchQuery, Pageable pageable) {
        // TODO: Implement actual filtered search
        // For now, return a basic implementation that gets all invoices for the business
        // In a real implementation, this would use the searchQuery object to build dynamic queries
        
        // This is a placeholder implementation
        // The actual implementation would parse the searchQuery and build appropriate JPA queries
        Page<InvoiceEntity> entityPage = invoiceJpaRepository.findAll(pageable);
        
        return entityPage.map(this::mapToDomain);
    }
    
    // Mapping methods
    
    private Invoice mapToDomain(InvoiceEntity entity) {
        Invoice invoice = new Invoice(
            entity.getId(),
            entity.getBusinessId(),
            entity.getClientId(),
            entity.getQuoteId(),
            new InvoiceNumber(entity.getInvoiceNumber()),
            entity.getIssueDate(),
            entity.getDueDate(),
            mapToDomainStatus(entity.getStatus()),
            new Money(entity.getSubtotal()),
            new Money(entity.getTotalVat()),
            new Money(entity.getTotalAmount()),
            new Money(entity.getPaidAmount()),
            entity.getPaymentTerms(),
            entity.getNotes(),
            entity.getCreatedAt(),
            entity.getUpdatedAt()
        );
        
        // Map items
        List<InvoiceItem> items = entity.getItems().stream()
            .map(this::mapItemToDomain)
            .collect(Collectors.toList());
        invoice.setItems(items);
        
        // Map payments
        List<Payment> payments = entity.getPayments().stream()
            .map(this::mapPaymentToDomain)
            .collect(Collectors.toList());
        invoice.setPayments(payments);
        
        return invoice;
    }
    
    private InvoiceEntity mapToEntity(Invoice invoice) {
        InvoiceEntity entity = new InvoiceEntity();
        entity.setId(invoice.getId());
        entity.setBusinessId(invoice.getBusinessId());
        entity.setClientId(invoice.getClientId());
        entity.setQuoteId(invoice.getQuoteId());
        entity.setInvoiceNumber(invoice.getInvoiceNumber().getValue());
        entity.setIssueDate(invoice.getIssueDate());
        entity.setDueDate(invoice.getDueDate());
        entity.setStatus(mapToEntityStatus(invoice.getStatus()));
        entity.setSubtotal(invoice.getSubtotal().getAmount());
        entity.setTotalVat(invoice.getTotalVat().getAmount());
        entity.setTotalAmount(invoice.getTotalAmount().getAmount());
        entity.setPaidAmount(invoice.getPaidAmount().getAmount());
        entity.setPaymentTerms(invoice.getPaymentTerms());
        entity.setNotes(invoice.getNotes());
        entity.setCreatedAt(invoice.getCreatedAt());
        entity.setUpdatedAt(invoice.getUpdatedAt());
        
        // Map items
        List<InvoiceItemEntity> itemEntities = invoice.getItems().stream()
            .map(item -> mapItemToEntity(item, entity))
            .collect(Collectors.toList());
        entity.setItems(itemEntities);
        
        // Map payments
        List<PaymentEntity> paymentEntities = invoice.getPayments().stream()
            .map(payment -> mapPaymentToEntity(payment, entity))
            .collect(Collectors.toList());
        entity.setPayments(paymentEntities);
        
        return entity;
    }
    
    private InvoiceItem mapItemToDomain(InvoiceItemEntity entity) {
        return new InvoiceItem(
            entity.getId(),
            entity.getProductId(),
            entity.getDescription(),
            entity.getQuantity(),
            new Money(entity.getUnitPrice()),
            entity.getVatRate(),
            new Money(entity.getLineTotal()),
            entity.getSortOrder()
        );
    }
    
    private InvoiceItemEntity mapItemToEntity(InvoiceItem item, InvoiceEntity invoice) {
        InvoiceItemEntity entity = new InvoiceItemEntity();
        entity.setId(item.getId());
        entity.setProductId(item.getProductId());
        entity.setDescription(item.getDescription());
        entity.setQuantity(item.getQuantity());
        entity.setUnitPrice(item.getUnitPrice().getAmount());
        entity.setVatRate(item.getVatRate());
        entity.setLineTotal(item.getLineTotal().getAmount());
        entity.setSortOrder(item.getSortOrder());
        entity.setInvoice(invoice);
        return entity;
    }
    
    private Payment mapPaymentToDomain(PaymentEntity entity) {
        return new Payment(
            entity.getId(),
            new Money(entity.getAmount()),
            entity.getPaymentDate(),
            mapToDomainPaymentMethod(entity.getPaymentMethod()),
            entity.getReference(),
            entity.getNotes()
        );
    }
    
    private PaymentEntity mapPaymentToEntity(Payment payment, InvoiceEntity invoice) {
        PaymentEntity entity = new PaymentEntity();
        entity.setId(payment.getId());
        entity.setAmount(payment.getAmount().getAmount());
        entity.setPaymentDate(payment.getPaymentDate());
        entity.setPaymentMethod(mapToEntityPaymentMethod(payment.getPaymentMethod()));
        entity.setReference(payment.getReference());
        entity.setNotes(payment.getNotes());
        entity.setInvoice(invoice);
        return entity;
    }
    
    private InvoiceStatus mapToDomainStatus(InvoiceEntity.InvoiceStatus entityStatus) {
        return InvoiceStatus.fromCode(entityStatus.getCode());
    }
    
    private InvoiceEntity.InvoiceStatus mapToEntityStatus(InvoiceStatus domainStatus) {
        return InvoiceEntity.InvoiceStatus.valueOf(domainStatus.name());
    }
    
    private Payment.PaymentMethod mapToDomainPaymentMethod(PaymentEntity.PaymentMethod entityMethod) {
        return Payment.PaymentMethod.fromCode(entityMethod.getCode());
    }
    
    private PaymentEntity.PaymentMethod mapToEntityPaymentMethod(Payment.PaymentMethod domainMethod) {
        return PaymentEntity.PaymentMethod.fromCode(domainMethod.getCode());
    }
}
