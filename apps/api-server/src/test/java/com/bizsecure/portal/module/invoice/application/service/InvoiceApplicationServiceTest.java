package com.bizsecure.portal.module.invoice.application.service;

import com.bizsecure.portal.module.invoice.application.dto.*;
import com.bizsecure.portal.module.invoice.application.port.secondary.InvoiceRepositoryPort;
import com.bizsecure.portal.module.invoice.domain.entity.Invoice;
import com.bizsecure.portal.module.invoice.domain.entity.InvoiceItem;
import com.bizsecure.portal.module.invoice.domain.entity.Payment;
import com.bizsecure.portal.module.invoice.domain.exception.InvoiceNotFoundException;
import com.bizsecure.portal.module.invoice.domain.exception.InvoiceValidationException;
import com.bizsecure.portal.module.invoice.domain.valueobject.InvoiceNumber;
import com.bizsecure.portal.module.invoice.domain.valueobject.InvoiceStatus;
import com.bizsecure.portal.module.invoice.domain.valueobject.Money;
import com.bizsecure.portal.websocket.service.WebSocketService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Arrays;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class InvoiceApplicationServiceTest {

    @Mock
    private InvoiceRepositoryPort invoiceRepository;
    
    @Mock
    private WebSocketService webSocketService;

    private InvoiceApplicationService invoiceApplicationService;

    private UUID businessId;
    private UUID clientId;
    private UUID invoiceId;
    private Invoice invoice;
    private CreateInvoiceRequest createRequest;

    @BeforeEach
    void setUp() {
        invoiceApplicationService = new InvoiceApplicationService(invoiceRepository, webSocketService);
        businessId = UUID.randomUUID();
        clientId = UUID.randomUUID();
        invoiceId = UUID.randomUUID();

        invoice = new Invoice(
            invoiceId,
            businessId,
            clientId,
            null,
            new InvoiceNumber("INV-2024-001"),
            LocalDate.now().minusDays(1),
            LocalDate.now().plusDays(30),
            InvoiceStatus.DRAFT,
            new Money(new BigDecimal("1000.00")),
            new Money(new BigDecimal("200.00")),
            new Money(new BigDecimal("1200.00")),
            Money.zero(),
            "Payment due within 30 days",
            "Test invoice",
            LocalDateTime.now(),
            LocalDateTime.now()
        );

        createRequest = new CreateInvoiceRequest();
        createRequest.setClientId(clientId);
        createRequest.setInvoiceNumber("INV-2024-001");
        createRequest.setIssueDate(LocalDate.now().minusDays(1));
        createRequest.setDueDate(LocalDate.now().plusDays(30));
        createRequest.setPaymentTerms("Payment due within 30 days");
        createRequest.setNotes("Test invoice");

        CreateInvoiceItemRequest itemRequest = new CreateInvoiceItemRequest();
        itemRequest.setDescription("Test Service");
        itemRequest.setQuantity(new BigDecimal("10"));
        itemRequest.setUnitPrice(new BigDecimal("100.00"));
        itemRequest.setVatRate(20);
        createRequest.setItems(Arrays.asList(itemRequest));
    }

    @Test
    void shouldCreateInvoice() {
        when(invoiceRepository.existsByBusinessIdAndInvoiceNumber(businessId, "INV-2024-001"))
            .thenReturn(false);
        when(invoiceRepository.save(any(Invoice.class))).thenReturn(invoice);

        InvoiceResponse response = invoiceApplicationService.createInvoice(businessId, createRequest);

        assertNotNull(response);
        assertEquals(invoiceId, response.getId());
        assertEquals(businessId, response.getBusinessId());
        assertEquals(clientId, response.getClientId());
        assertEquals("INV-2024-001", response.getInvoiceNumber());
        assertEquals(InvoiceStatus.DRAFT, response.getStatus());

        verify(invoiceRepository).existsByBusinessIdAndInvoiceNumber(businessId, "INV-2024-001");
        verify(invoiceRepository).save(any(Invoice.class));
    }

    @Test
    void shouldThrowExceptionWhenInvoiceNumberExists() {
        when(invoiceRepository.existsByBusinessIdAndInvoiceNumber(businessId, "INV-2024-001"))
            .thenReturn(true);

        assertThrows(InvoiceValidationException.class, () -> {
            invoiceApplicationService.createInvoice(businessId, createRequest);
        });

        verify(invoiceRepository).existsByBusinessIdAndInvoiceNumber(businessId, "INV-2024-001");
        verify(invoiceRepository, never()).save(any(Invoice.class));
    }

    @Test
    void shouldGetInvoiceById() {
        when(invoiceRepository.findByIdAndBusinessId(invoiceId, businessId))
            .thenReturn(Optional.of(invoice));

        InvoiceResponse response = invoiceApplicationService.getInvoiceById(invoiceId, businessId);

        assertNotNull(response);
        assertEquals(invoiceId, response.getId());
        assertEquals(businessId, response.getBusinessId());
        assertEquals(clientId, response.getClientId());

        verify(invoiceRepository).findByIdAndBusinessId(invoiceId, businessId);
    }

    @Test
    void shouldThrowExceptionWhenInvoiceNotFound() {
        when(invoiceRepository.findByIdAndBusinessId(invoiceId, businessId))
            .thenReturn(Optional.empty());

        assertThrows(InvoiceNotFoundException.class, () -> {
            invoiceApplicationService.getInvoiceById(invoiceId, businessId);
        });

        verify(invoiceRepository).findByIdAndBusinessId(invoiceId, businessId);
    }

    @Test
    void shouldGetAllInvoices() {
        List<Invoice> invoices = Arrays.asList(invoice);
        when(invoiceRepository.findByBusinessId(businessId)).thenReturn(invoices);

        List<InvoiceResponse> responses = invoiceApplicationService.getAllInvoices(businessId);

        assertNotNull(responses);
        assertEquals(1, responses.size());
        assertEquals(invoiceId, responses.get(0).getId());

        verify(invoiceRepository).findByBusinessId(businessId);
    }

    @Test
    void shouldGetInvoicesByStatus() {
        List<Invoice> invoices = Arrays.asList(invoice);
        when(invoiceRepository.findByBusinessIdAndStatus(businessId, InvoiceStatus.DRAFT))
            .thenReturn(invoices);

        List<InvoiceResponse> responses = invoiceApplicationService.getInvoicesByStatus(businessId, InvoiceStatus.DRAFT);

        assertNotNull(responses);
        assertEquals(1, responses.size());
        assertEquals(InvoiceStatus.DRAFT, responses.get(0).getStatus());

        verify(invoiceRepository).findByBusinessIdAndStatus(businessId, InvoiceStatus.DRAFT);
    }

    @Test
    void shouldGetInvoicesByClient() {
        List<Invoice> invoices = Arrays.asList(invoice);
        when(invoiceRepository.findByBusinessIdAndClientId(businessId, clientId))
            .thenReturn(invoices);

        List<InvoiceResponse> responses = invoiceApplicationService.getInvoicesByClient(businessId, clientId);

        assertNotNull(responses);
        assertEquals(1, responses.size());
        assertEquals(clientId, responses.get(0).getClientId());

        verify(invoiceRepository).findByBusinessIdAndClientId(businessId, clientId);
    }

    @Test
    void shouldUpdateInvoice() {
        UpdateInvoiceRequest updateRequest = new UpdateInvoiceRequest();
        updateRequest.setNotes("Updated notes");
        updateRequest.setPaymentTerms("Updated payment terms");

        when(invoiceRepository.findByIdAndBusinessId(invoiceId, businessId))
            .thenReturn(Optional.of(invoice));
        when(invoiceRepository.save(any(Invoice.class))).thenReturn(invoice);

        InvoiceResponse response = invoiceApplicationService.updateInvoice(invoiceId, businessId, updateRequest);

        assertNotNull(response);
        assertEquals(invoiceId, response.getId());

        verify(invoiceRepository).findByIdAndBusinessId(invoiceId, businessId);
        verify(invoiceRepository).save(any(Invoice.class));
    }

    @Test
    void shouldDeleteInvoice() {
        when(invoiceRepository.existsByIdAndBusinessId(invoiceId, businessId))
            .thenReturn(true);

        invoiceApplicationService.deleteInvoice(invoiceId, businessId);

        verify(invoiceRepository).existsByIdAndBusinessId(invoiceId, businessId);
        verify(invoiceRepository).deleteByIdAndBusinessId(invoiceId, businessId);
    }

    @Test
    void shouldThrowExceptionWhenDeletingNonExistentInvoice() {
        when(invoiceRepository.existsByIdAndBusinessId(invoiceId, businessId))
            .thenReturn(false);

        assertThrows(InvoiceNotFoundException.class, () -> {
            invoiceApplicationService.deleteInvoice(invoiceId, businessId);
        });

        verify(invoiceRepository).existsByIdAndBusinessId(invoiceId, businessId);
        verify(invoiceRepository, never()).deleteByIdAndBusinessId(any(), any());
    }

    @Test
    void shouldMarkInvoiceAsSent() {
        when(invoiceRepository.findByIdAndBusinessId(invoiceId, businessId))
            .thenReturn(Optional.of(invoice));
        when(invoiceRepository.save(any(Invoice.class))).thenReturn(invoice);

        InvoiceResponse response = invoiceApplicationService.markAsSent(invoiceId, businessId);

        assertNotNull(response);
        assertEquals(invoiceId, response.getId());

        verify(invoiceRepository).findByIdAndBusinessId(invoiceId, businessId);
        verify(invoiceRepository).save(any(Invoice.class));
    }

    @Test
    void shouldMarkInvoiceAsPaid() {
        // First mark as sent, then as paid
        invoice.markAsSent();
        
        when(invoiceRepository.findByIdAndBusinessId(invoiceId, businessId))
            .thenReturn(Optional.of(invoice));
        when(invoiceRepository.save(any(Invoice.class))).thenReturn(invoice);

        InvoiceResponse response = invoiceApplicationService.markAsPaid(invoiceId, businessId);

        assertNotNull(response);
        assertEquals(invoiceId, response.getId());

        verify(invoiceRepository).findByIdAndBusinessId(invoiceId, businessId);
        verify(invoiceRepository).save(any(Invoice.class));
    }

    @Test
    void shouldMarkInvoiceAsCancelled() {
        when(invoiceRepository.findByIdAndBusinessId(invoiceId, businessId))
            .thenReturn(Optional.of(invoice));
        when(invoiceRepository.save(any(Invoice.class))).thenReturn(invoice);

        InvoiceResponse response = invoiceApplicationService.markAsCancelled(invoiceId, businessId);

        assertNotNull(response);
        assertEquals(invoiceId, response.getId());

        verify(invoiceRepository).findByIdAndBusinessId(invoiceId, businessId);
        verify(invoiceRepository).save(any(Invoice.class));
    }

    @Test
    void shouldAddInvoiceItem() {
        CreateInvoiceItemRequest itemRequest = new CreateInvoiceItemRequest();
        itemRequest.setDescription("New Service");
        itemRequest.setQuantity(new BigDecimal("5"));
        itemRequest.setUnitPrice(new BigDecimal("50.00"));
        itemRequest.setVatRate(20);

        when(invoiceRepository.findByIdAndBusinessId(invoiceId, businessId))
            .thenReturn(Optional.of(invoice));
        when(invoiceRepository.save(any(Invoice.class))).thenReturn(invoice);

        InvoiceResponse response = invoiceApplicationService.addInvoiceItem(invoiceId, businessId, itemRequest);

        assertNotNull(response);
        assertEquals(invoiceId, response.getId());

        verify(invoiceRepository).findByIdAndBusinessId(invoiceId, businessId);
        verify(invoiceRepository).save(any(Invoice.class));
    }

    @Test
    void shouldAddPayment() {
        CreatePaymentRequest paymentRequest = new CreatePaymentRequest();
        paymentRequest.setAmount(new BigDecimal("600.00"));
        paymentRequest.setPaymentDate(LocalDate.now());
        paymentRequest.setPaymentMethod(Payment.PaymentMethod.BANK_TRANSFER);
        paymentRequest.setReference("TXN-001");
        paymentRequest.setNotes("Test payment");

        when(invoiceRepository.findByIdAndBusinessId(invoiceId, businessId))
            .thenReturn(Optional.of(invoice));
        when(invoiceRepository.save(any(Invoice.class))).thenReturn(invoice);

        InvoiceResponse response = invoiceApplicationService.addPayment(invoiceId, businessId, paymentRequest);

        assertNotNull(response);
        assertEquals(invoiceId, response.getId());

        verify(invoiceRepository).findByIdAndBusinessId(invoiceId, businessId);
        verify(invoiceRepository).save(any(Invoice.class));
    }

    @Test
    void shouldGetInvoicePayments() {
        Payment payment = new Payment(
            new Money(new BigDecimal("600.00")),
            LocalDate.now(),
            Payment.PaymentMethod.BANK_TRANSFER
        );
        payment.setId(UUID.randomUUID());
        payment.setReference("TXN-001");
        payment.setNotes("Test payment");

        invoice.addPayment(payment);

        when(invoiceRepository.findByIdAndBusinessId(invoiceId, businessId))
            .thenReturn(Optional.of(invoice));

        List<PaymentResponse> responses = invoiceApplicationService.getInvoicePayments(invoiceId, businessId);

        assertNotNull(responses);
        assertEquals(1, responses.size());
        assertEquals(payment.getId(), responses.get(0).getId());
        assertEquals(new BigDecimal("600.00"), responses.get(0).getAmount());

        verify(invoiceRepository).findByIdAndBusinessId(invoiceId, businessId);
    }

    @Test
    void shouldGetInvoiceStats() {
        when(invoiceRepository.countByBusinessId(businessId)).thenReturn(10L);
        when(invoiceRepository.countByBusinessIdAndStatus(businessId, InvoiceStatus.DRAFT)).thenReturn(3L);
        when(invoiceRepository.countByBusinessIdAndStatus(businessId, InvoiceStatus.SENT)).thenReturn(4L);
        when(invoiceRepository.countByBusinessIdAndStatus(businessId, InvoiceStatus.PAID)).thenReturn(2L);
        when(invoiceRepository.countByBusinessIdAndStatus(businessId, InvoiceStatus.OVERDUE)).thenReturn(1L);
        when(invoiceRepository.countByBusinessIdAndStatus(businessId, InvoiceStatus.CANCELLED)).thenReturn(0L);
        when(invoiceRepository.countByBusinessIdAndStatus(businessId, InvoiceStatus.ARCHIVED)).thenReturn(0L);

        InvoiceStatsResponse stats = invoiceApplicationService.getInvoiceStats(businessId);

        assertNotNull(stats);
        assertEquals(10L, stats.getTotalInvoices());
        assertEquals(3L, stats.getDraftInvoices());
        assertEquals(4L, stats.getSentInvoices());
        assertEquals(2L, stats.getPaidInvoices());
        assertEquals(1L, stats.getOverdueInvoices());
        assertEquals(0L, stats.getCancelledInvoices());
        assertEquals(0L, stats.getArchivedInvoices());

        verify(invoiceRepository).countByBusinessId(businessId);
        verify(invoiceRepository).countByBusinessIdAndStatus(businessId, InvoiceStatus.DRAFT);
        verify(invoiceRepository).countByBusinessIdAndStatus(businessId, InvoiceStatus.SENT);
        verify(invoiceRepository).countByBusinessIdAndStatus(businessId, InvoiceStatus.PAID);
        verify(invoiceRepository).countByBusinessIdAndStatus(businessId, InvoiceStatus.OVERDUE);
        verify(invoiceRepository).countByBusinessIdAndStatus(businessId, InvoiceStatus.CANCELLED);
        verify(invoiceRepository).countByBusinessIdAndStatus(businessId, InvoiceStatus.ARCHIVED);
    }

    @Test
    void shouldGetOverdueInvoices() {
        List<Invoice> overdueInvoices = Arrays.asList(invoice);
        when(invoiceRepository.findOverdueInvoices(businessId)).thenReturn(overdueInvoices);

        List<InvoiceResponse> responses = invoiceApplicationService.getOverdueInvoices(businessId);

        assertNotNull(responses);
        assertEquals(1, responses.size());
        assertEquals(invoiceId, responses.get(0).getId());

        verify(invoiceRepository).findOverdueInvoices(businessId);
    }

    @Test
    void shouldGetInvoicesDueSoon() {
        List<Invoice> dueSoonInvoices = Arrays.asList(invoice);
        when(invoiceRepository.findInvoicesDueSoon(eq(businessId), any(LocalDate.class), any(LocalDate.class)))
            .thenReturn(dueSoonInvoices);

        List<InvoiceResponse> responses = invoiceApplicationService.getInvoicesDueSoon(businessId, 7);

        assertNotNull(responses);
        assertEquals(1, responses.size());
        assertEquals(invoiceId, responses.get(0).getId());

        verify(invoiceRepository).findInvoicesDueSoon(eq(businessId), any(LocalDate.class), any(LocalDate.class));
    }

    @Test
    void shouldValidateCreateInvoiceRequest() {
        createRequest.setClientId(null);

        assertThrows(InvoiceValidationException.class, () -> {
            invoiceApplicationService.createInvoice(businessId, createRequest);
        });

        verify(invoiceRepository, never()).save(any(Invoice.class));
    }

    @Test
    void shouldValidateCreateInvoiceRequestWithEmptyItems() {
        createRequest.setItems(Arrays.asList());

        assertThrows(InvoiceValidationException.class, () -> {
            invoiceApplicationService.createInvoice(businessId, createRequest);
        });

        verify(invoiceRepository, never()).save(any(Invoice.class));
    }
}
