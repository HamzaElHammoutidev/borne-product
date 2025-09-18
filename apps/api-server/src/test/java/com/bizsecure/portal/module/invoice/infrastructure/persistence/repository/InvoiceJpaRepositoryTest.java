package com.bizsecure.portal.module.invoice.infrastructure.persistence.repository;

import com.bizsecure.portal.module.invoice.infrastructure.persistence.entity.InvoiceEntity;
import com.bizsecure.portal.module.invoice.infrastructure.persistence.entity.InvoiceItemEntity;
import com.bizsecure.portal.module.invoice.infrastructure.persistence.entity.PaymentEntity;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.orm.jpa.DataJpaTest;
import org.springframework.boot.test.autoconfigure.orm.jpa.TestEntityManager;
import org.springframework.test.context.ActiveProfiles;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;

@DataJpaTest
@ActiveProfiles("test")
class InvoiceJpaRepositoryTest {

    @Autowired
    private TestEntityManager entityManager;

    @Autowired
    private InvoiceJpaRepository invoiceJpaRepository;

    private UUID businessId;
    private UUID clientId;
    private InvoiceEntity invoice;

    @BeforeEach
    void setUp() {
        businessId = UUID.randomUUID();
        clientId = UUID.randomUUID();
        
        invoice = new InvoiceEntity();
        invoice.setBusinessId(businessId);
        invoice.setClientId(clientId);
        invoice.setInvoiceNumber("INV-2024-001");
        invoice.setIssueDate(LocalDate.now().minusDays(1));
        invoice.setDueDate(LocalDate.now().plusDays(30));
        invoice.setStatus(InvoiceEntity.InvoiceStatus.DRAFT);
        invoice.setSubtotal(new BigDecimal("1000.00"));
        invoice.setTotalVat(new BigDecimal("200.00"));
        invoice.setTotalAmount(new BigDecimal("1200.00"));
        invoice.setPaidAmount(BigDecimal.ZERO);
        invoice.setPaymentTerms("Payment due within 30 days");
        invoice.setNotes("Test invoice");
    }

    @Test
    void shouldSaveInvoice() {
        InvoiceEntity savedInvoice = invoiceJpaRepository.save(invoice);
        
        assertNotNull(savedInvoice.getId());
        assertEquals(businessId, savedInvoice.getBusinessId());
        assertEquals(clientId, savedInvoice.getClientId());
        assertEquals("INV-2024-001", savedInvoice.getInvoiceNumber());
        assertEquals(InvoiceEntity.InvoiceStatus.DRAFT, savedInvoice.getStatus());
    }

    @Test
    void shouldFindInvoiceById() {
        InvoiceEntity savedInvoice = invoiceJpaRepository.save(invoice);
        
        Optional<InvoiceEntity> foundInvoice = invoiceJpaRepository.findById(savedInvoice.getId());
        
        assertTrue(foundInvoice.isPresent());
        assertEquals(savedInvoice.getId(), foundInvoice.get().getId());
        assertEquals(businessId, foundInvoice.get().getBusinessId());
    }

    @Test
    void shouldFindInvoiceByIdAndBusinessId() {
        InvoiceEntity savedInvoice = invoiceJpaRepository.save(invoice);
        
        Optional<InvoiceEntity> foundInvoice = invoiceJpaRepository.findByIdAndBusinessId(
            savedInvoice.getId(), businessId);
        
        assertTrue(foundInvoice.isPresent());
        assertEquals(savedInvoice.getId(), foundInvoice.get().getId());
    }

    @Test
    void shouldNotFindInvoiceWithWrongBusinessId() {
        InvoiceEntity savedInvoice = invoiceJpaRepository.save(invoice);
        UUID wrongBusinessId = UUID.randomUUID();
        
        Optional<InvoiceEntity> foundInvoice = invoiceJpaRepository.findByIdAndBusinessId(
            savedInvoice.getId(), wrongBusinessId);
        
        assertFalse(foundInvoice.isPresent());
    }

    @Test
    void shouldFindInvoicesByBusinessId() {
        // Create another invoice for a different business
        InvoiceEntity otherInvoice = new InvoiceEntity();
        otherInvoice.setBusinessId(UUID.randomUUID());
        otherInvoice.setClientId(clientId);
        otherInvoice.setInvoiceNumber("INV-2024-002");
        otherInvoice.setIssueDate(LocalDate.now().minusDays(1));
        otherInvoice.setStatus(InvoiceEntity.InvoiceStatus.DRAFT);
        otherInvoice.setSubtotal(new BigDecimal("500.00"));
        otherInvoice.setTotalVat(new BigDecimal("100.00"));
        otherInvoice.setTotalAmount(new BigDecimal("600.00"));
        otherInvoice.setPaidAmount(BigDecimal.ZERO);
        
        invoiceJpaRepository.save(invoice);
        invoiceJpaRepository.save(otherInvoice);
        
        List<InvoiceEntity> invoices = invoiceJpaRepository.findByBusinessId(businessId);
        
        assertEquals(1, invoices.size());
        assertEquals(businessId, invoices.get(0).getBusinessId());
    }

    @Test
    void shouldFindInvoicesByStatus() {
        invoice.setStatus(InvoiceEntity.InvoiceStatus.SENT);
        invoiceJpaRepository.save(invoice);
        
        // Create another invoice with different status
        InvoiceEntity draftInvoice = new InvoiceEntity();
        draftInvoice.setBusinessId(businessId);
        draftInvoice.setClientId(clientId);
        draftInvoice.setInvoiceNumber("INV-2024-002");
        draftInvoice.setIssueDate(LocalDate.now().minusDays(1));
        draftInvoice.setStatus(InvoiceEntity.InvoiceStatus.DRAFT);
        draftInvoice.setSubtotal(new BigDecimal("500.00"));
        draftInvoice.setTotalVat(new BigDecimal("100.00"));
        draftInvoice.setTotalAmount(new BigDecimal("600.00"));
        draftInvoice.setPaidAmount(BigDecimal.ZERO);
        invoiceJpaRepository.save(draftInvoice);
        
        List<InvoiceEntity> sentInvoices = invoiceJpaRepository.findByBusinessIdAndStatus(
            businessId, InvoiceEntity.InvoiceStatus.SENT);
        
        assertEquals(1, sentInvoices.size());
        assertEquals(InvoiceEntity.InvoiceStatus.SENT, sentInvoices.get(0).getStatus());
    }

    @Test
    void shouldFindInvoicesByClientId() {
        invoiceJpaRepository.save(invoice);
        
        // Create another invoice for different client
        InvoiceEntity otherClientInvoice = new InvoiceEntity();
        otherClientInvoice.setBusinessId(businessId);
        otherClientInvoice.setClientId(UUID.randomUUID());
        otherClientInvoice.setInvoiceNumber("INV-2024-002");
        otherClientInvoice.setIssueDate(LocalDate.now().minusDays(1));
        otherClientInvoice.setStatus(InvoiceEntity.InvoiceStatus.DRAFT);
        otherClientInvoice.setSubtotal(new BigDecimal("500.00"));
        otherClientInvoice.setTotalVat(new BigDecimal("100.00"));
        otherClientInvoice.setTotalAmount(new BigDecimal("600.00"));
        otherClientInvoice.setPaidAmount(BigDecimal.ZERO);
        invoiceJpaRepository.save(otherClientInvoice);
        
        List<InvoiceEntity> clientInvoices = invoiceJpaRepository.findByBusinessIdAndClientId(
            businessId, clientId);
        
        assertEquals(1, clientInvoices.size());
        assertEquals(clientId, clientInvoices.get(0).getClientId());
    }

    @Test
    void shouldFindInvoiceByInvoiceNumber() {
        invoiceJpaRepository.save(invoice);
        
        Optional<InvoiceEntity> foundInvoice = invoiceJpaRepository.findByBusinessIdAndInvoiceNumber(
            businessId, "INV-2024-001");
        
        assertTrue(foundInvoice.isPresent());
        assertEquals("INV-2024-001", foundInvoice.get().getInvoiceNumber());
    }

    @Test
    void shouldCheckIfInvoiceNumberExists() {
        invoiceJpaRepository.save(invoice);
        
        assertTrue(invoiceJpaRepository.existsByBusinessIdAndInvoiceNumber(businessId, "INV-2024-001"));
        assertFalse(invoiceJpaRepository.existsByBusinessIdAndInvoiceNumber(businessId, "INV-2024-002"));
    }

    @Test
    void shouldFindInvoicesByIssueDateRange() {
        LocalDate startDate = LocalDate.now().minusDays(2);
        LocalDate endDate = LocalDate.now();
        
        invoice.setIssueDate(LocalDate.now().minusDays(1));
        invoiceJpaRepository.save(invoice);
        
        // Create invoice outside date range
        InvoiceEntity oldInvoice = new InvoiceEntity();
        oldInvoice.setBusinessId(businessId);
        oldInvoice.setClientId(clientId);
        oldInvoice.setInvoiceNumber("INV-2024-002");
        oldInvoice.setIssueDate(LocalDate.now().minusDays(5));
        oldInvoice.setStatus(InvoiceEntity.InvoiceStatus.DRAFT);
        oldInvoice.setSubtotal(new BigDecimal("500.00"));
        oldInvoice.setTotalVat(new BigDecimal("100.00"));
        oldInvoice.setTotalAmount(new BigDecimal("600.00"));
        oldInvoice.setPaidAmount(BigDecimal.ZERO);
        invoiceJpaRepository.save(oldInvoice);
        
        List<InvoiceEntity> invoices = invoiceJpaRepository.findByBusinessIdAndIssueDateBetween(
            businessId, startDate, endDate);
        
        assertEquals(1, invoices.size());
        assertEquals("INV-2024-001", invoices.get(0).getInvoiceNumber());
    }

    @Test
    void shouldCountInvoicesByBusinessId() {
        invoiceJpaRepository.save(invoice);
        
        // Create another invoice for same business
        InvoiceEntity anotherInvoice = new InvoiceEntity();
        anotherInvoice.setBusinessId(businessId);
        anotherInvoice.setClientId(clientId);
        anotherInvoice.setInvoiceNumber("INV-2024-002");
        anotherInvoice.setIssueDate(LocalDate.now().minusDays(1));
        anotherInvoice.setStatus(InvoiceEntity.InvoiceStatus.DRAFT);
        anotherInvoice.setSubtotal(new BigDecimal("500.00"));
        anotherInvoice.setTotalVat(new BigDecimal("100.00"));
        anotherInvoice.setTotalAmount(new BigDecimal("600.00"));
        anotherInvoice.setPaidAmount(BigDecimal.ZERO);
        invoiceJpaRepository.save(anotherInvoice);
        
        long count = invoiceJpaRepository.countByBusinessId(businessId);
        
        assertEquals(2, count);
    }

    @Test
    void shouldCountInvoicesByStatus() {
        invoice.setStatus(InvoiceEntity.InvoiceStatus.SENT);
        invoiceJpaRepository.save(invoice);
        
        // Create another invoice with different status
        InvoiceEntity draftInvoice = new InvoiceEntity();
        draftInvoice.setBusinessId(businessId);
        draftInvoice.setClientId(clientId);
        draftInvoice.setInvoiceNumber("INV-2024-002");
        draftInvoice.setIssueDate(LocalDate.now().minusDays(1));
        draftInvoice.setStatus(InvoiceEntity.InvoiceStatus.DRAFT);
        draftInvoice.setSubtotal(new BigDecimal("500.00"));
        draftInvoice.setTotalVat(new BigDecimal("100.00"));
        draftInvoice.setTotalAmount(new BigDecimal("600.00"));
        draftInvoice.setPaidAmount(BigDecimal.ZERO);
        invoiceJpaRepository.save(draftInvoice);
        
        long sentCount = invoiceJpaRepository.countByBusinessIdAndStatus(
            businessId, InvoiceEntity.InvoiceStatus.SENT);
        long draftCount = invoiceJpaRepository.countByBusinessIdAndStatus(
            businessId, InvoiceEntity.InvoiceStatus.DRAFT);
        
        assertEquals(1, sentCount);
        assertEquals(1, draftCount);
    }

    @Test
    void shouldDeleteInvoiceByIdAndBusinessId() {
        InvoiceEntity savedInvoice = invoiceJpaRepository.save(invoice);
        
        invoiceJpaRepository.deleteByIdAndBusinessId(savedInvoice.getId(), businessId);
        
        Optional<InvoiceEntity> foundInvoice = invoiceJpaRepository.findById(savedInvoice.getId());
        assertFalse(foundInvoice.isPresent());
    }

    @Test
    void shouldNotDeleteInvoiceWithWrongBusinessId() {
        InvoiceEntity savedInvoice = invoiceJpaRepository.save(invoice);
        UUID wrongBusinessId = UUID.randomUUID();
        
        invoiceJpaRepository.deleteByIdAndBusinessId(savedInvoice.getId(), wrongBusinessId);
        
        Optional<InvoiceEntity> foundInvoice = invoiceJpaRepository.findById(savedInvoice.getId());
        assertTrue(foundInvoice.isPresent());
    }

    @Test
    void shouldSaveInvoiceWithItems() {
        InvoiceItemEntity item = new InvoiceItemEntity();
        item.setDescription("Test Service");
        item.setQuantity(new BigDecimal("10"));
        item.setUnitPrice(new BigDecimal("100.00"));
        item.setVatRate(20);
        item.setLineTotal(new BigDecimal("1200.00"));
        item.setSortOrder(1);
        
        invoice.addItem(item);
        InvoiceEntity savedInvoice = invoiceJpaRepository.save(invoice);
        
        assertNotNull(savedInvoice.getId());
        assertEquals(1, savedInvoice.getItems().size());
        assertEquals("Test Service", savedInvoice.getItems().get(0).getDescription());
    }

    @Test
    void shouldSaveInvoiceWithPayments() {
        PaymentEntity payment = new PaymentEntity();
        payment.setAmount(new BigDecimal("600.00"));
        payment.setPaymentDate(LocalDate.now().minusDays(1));
        payment.setPaymentMethod(PaymentEntity.PaymentMethod.BANK_TRANSFER);
        payment.setReference("TXN-001");
        payment.setNotes("Partial payment");
        
        invoice.addPayment(payment);
        InvoiceEntity savedInvoice = invoiceJpaRepository.save(invoice);
        
        assertNotNull(savedInvoice.getId());
        assertEquals(1, savedInvoice.getPayments().size());
        assertEquals(new BigDecimal("600.00"), savedInvoice.getPayments().get(0).getAmount());
    }
}
