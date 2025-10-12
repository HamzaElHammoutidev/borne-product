package com.bizsecure.portal.module.invoice.domain.entity;

import com.bizsecure.portal.module.invoice.domain.valueobject.InvoiceNumber;
import com.bizsecure.portal.module.invoice.domain.valueobject.InvoiceStatus;
import com.bizsecure.portal.module.invoice.domain.valueobject.Money;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;

class InvoiceTest {

    private UUID businessId;
    private UUID clientId;
    private InvoiceNumber invoiceNumber;
    private LocalDate issueDate;
    private LocalDate dueDate;
    private Invoice invoice;

    @BeforeEach
    void setUp() {
        businessId = UUID.randomUUID();
        clientId = UUID.randomUUID();
        invoiceNumber = new InvoiceNumber("INV-2024-001");
        issueDate = LocalDate.now().minusDays(1);
        dueDate = LocalDate.now().plusDays(30);
        
        invoice = new Invoice(businessId, clientId, invoiceNumber, issueDate, dueDate);
    }

    @Test
    void shouldCreateInvoiceWithValidData() {
        assertNotNull(invoice);
        assertEquals(businessId, invoice.getBusinessId());
        assertEquals(clientId, invoice.getClientId());
        assertEquals(invoiceNumber, invoice.getInvoiceNumber());
        assertEquals(issueDate, invoice.getIssueDate());
        assertEquals(dueDate, invoice.getDueDate());
        assertEquals(InvoiceStatus.DRAFT, invoice.getStatus());
        assertEquals(Money.zero(), invoice.getSubtotal());
        assertEquals(Money.zero(), invoice.getTotalVat());
        assertEquals(Money.zero(), invoice.getTotalAmount());
        assertEquals(Money.zero(), invoice.getPaidAmount());
    }

    @Test
    void shouldAddInvoiceItem() {
        InvoiceItem item = new InvoiceItem(
            UUID.randomUUID(),
            "Test Service",
            new BigDecimal("10"),
            new Money(new BigDecimal("100.00")),
            20
        );

        invoice.addItem(item);

        assertEquals(1, invoice.getItems().size());
        assertEquals(item, invoice.getItems().get(0));
        assertTrue(invoice.getSubtotal().isPositive());
        assertTrue(invoice.getTotalVat().isPositive());
        assertTrue(invoice.getTotalAmount().isPositive());
    }

    @Test
    void shouldRemoveInvoiceItem() {
        InvoiceItem item = new InvoiceItem(
            UUID.randomUUID(),
            "Test Service",
            new BigDecimal("10"),
            new Money(new BigDecimal("100.00")),
            20
        );

        invoice.addItem(item);
        assertEquals(1, invoice.getItems().size());

        invoice.removeItem(item);
        assertEquals(0, invoice.getItems().size());
        assertTrue(invoice.getSubtotal().isZero());
        assertTrue(invoice.getTotalVat().isZero());
        assertTrue(invoice.getTotalAmount().isZero());
    }

    @Test
    void shouldAddPayment() {
        Payment payment = new Payment(
            new Money(new BigDecimal("500.00")),
            LocalDate.now(),
            Payment.PaymentMethod.BANK_TRANSFER
        );

        // First add an item to have a total amount
        InvoiceItem item = new InvoiceItem(
            UUID.randomUUID(),
            "Test Service",
            new BigDecimal("10"),
            new Money(new BigDecimal("100.00")),
            20
        );
        invoice.addItem(item);

        invoice.addPayment(payment);

        assertEquals(1, invoice.getPayments().size());
        assertEquals(payment, invoice.getPayments().get(0));
        assertEquals(new Money(new BigDecimal("500.00")), invoice.getPaidAmount());
    }

    @Test
    void shouldCalculateRemainingAmount() {
        InvoiceItem item = new InvoiceItem(
            UUID.randomUUID(),
            "Test Service",
            new BigDecimal("10"),
            new Money(new BigDecimal("100.00")),
            20
        );
        invoice.addItem(item);

        Payment payment = new Payment(
            new Money(new BigDecimal("500.00")),
            LocalDate.now(),
            Payment.PaymentMethod.BANK_TRANSFER
        );
        invoice.addPayment(payment);

        Money remainingAmount = invoice.getRemainingAmount();
        assertTrue(remainingAmount.isPositive());
        assertEquals(invoice.getTotalAmount().subtract(invoice.getPaidAmount()), remainingAmount);
    }

    @Test
    void shouldMarkAsFullyPaid() {
        InvoiceItem item = new InvoiceItem(
            UUID.randomUUID(),
            "Test Service",
            new BigDecimal("10"),
            new Money(new BigDecimal("100.00")),
            20
        );
        invoice.addItem(item);

        Payment payment = new Payment(
            invoice.getTotalAmount(),
            LocalDate.now(),
            Payment.PaymentMethod.BANK_TRANSFER
        );
        invoice.addPayment(payment);

        assertTrue(invoice.isFullyPaid());
        assertFalse(invoice.isPartiallyPaid());
    }

    @Test
    void shouldMarkAsPartiallyPaid() {
        InvoiceItem item = new InvoiceItem(
            UUID.randomUUID(),
            "Test Service",
            new BigDecimal("10"),
            new Money(new BigDecimal("100.00")),
            20
        );
        invoice.addItem(item);

        Payment payment = new Payment(
            new Money(new BigDecimal("500.00")),
            LocalDate.now(),
            Payment.PaymentMethod.BANK_TRANSFER
        );
        invoice.addPayment(payment);

        assertFalse(invoice.isFullyPaid());
        assertTrue(invoice.isPartiallyPaid());
    }

    @Test
    void shouldDetectOverdueInvoice() {
        // Add an item so the invoice has an amount due
        InvoiceItem item = new InvoiceItem(
            UUID.randomUUID(),
            "Test Service",
            new BigDecimal("1"),
            new Money(new BigDecimal("100.00")),
            20
        );
        invoice.addItem(item);
        
        invoice.updateStatus(InvoiceStatus.SENT);
        invoice.updateDueDate(LocalDate.now().minusDays(1));

        // The invoice should either be detected as overdue via isOverdue() method
        // OR the status should have been automatically updated to OVERDUE
        assertTrue(invoice.isOverdue() || invoice.getStatus() == InvoiceStatus.OVERDUE, 
                  "Invoice should be overdue or have OVERDUE status");
        assertTrue(invoice.getDaysOverdue() > 0);
    }

    @Test
    void shouldNotDetectOverdueForPaidInvoice() {
        invoice.markAsSent(); // First transition to SENT
        invoice.markAsPaid(); // Then transition to PAID
        invoice.updateDueDate(LocalDate.now().minusDays(1));

        assertFalse(invoice.isOverdue());
    }

    @Test
    void shouldTransitionStatusFromDraftToSent() {
        invoice.markAsSent();
        assertEquals(InvoiceStatus.SENT, invoice.getStatus());
    }

    @Test
    void shouldTransitionStatusFromSentToPaid() {
        invoice.markAsSent();
        invoice.markAsPaid();
        assertEquals(InvoiceStatus.PAID, invoice.getStatus());
    }

    @Test
    void shouldTransitionStatusFromPaidToArchived() {
        invoice.markAsSent();
        invoice.markAsPaid();
        invoice.markAsArchived();
        assertEquals(InvoiceStatus.ARCHIVED, invoice.getStatus());
    }

    @Test
    void shouldNotAllowInvalidStatusTransition() {
        invoice.markAsSent();
        invoice.markAsPaid();
        
        assertThrows(IllegalStateException.class, () -> {
            invoice.markAsSent(); // Cannot go back to sent from paid
        });
    }

    @Test
    void shouldNotAllowAddingItemsToFinalStatus() {
        invoice.markAsSent();
        invoice.markAsPaid();

        InvoiceItem item = new InvoiceItem(
            UUID.randomUUID(),
            "Test Service",
            new BigDecimal("10"),
            new Money(new BigDecimal("100.00")),
            20
        );

        assertThrows(IllegalStateException.class, () -> {
            invoice.addItem(item);
        });
    }

    @Test
    void shouldNotAllowAddingPaymentToCancelledInvoice() {
        invoice.markAsCancelled();

        Payment payment = new Payment(
            new Money(new BigDecimal("100.00")),
            LocalDate.now(),
            Payment.PaymentMethod.BANK_TRANSFER
        );

        assertThrows(IllegalStateException.class, () -> {
            invoice.addPayment(payment);
        });
    }

    @Test
    void shouldValidateBusinessId() {
        assertThrows(IllegalArgumentException.class, () -> {
            new Invoice(null, clientId, invoiceNumber, issueDate, dueDate);
        });
    }

    @Test
    void shouldValidateClientId() {
        assertThrows(IllegalArgumentException.class, () -> {
            new Invoice(businessId, null, invoiceNumber, issueDate, dueDate);
        });
    }

    @Test
    void shouldValidateInvoiceNumber() {
        assertThrows(IllegalArgumentException.class, () -> {
            new Invoice(businessId, clientId, null, issueDate, dueDate);
        });
    }

    @Test
    void shouldValidateIssueDate() {
        assertThrows(IllegalArgumentException.class, () -> {
            new Invoice(businessId, clientId, invoiceNumber, null, dueDate);
        });
    }

    @Test
    void shouldNotAllowFutureIssueDate() {
        assertThrows(IllegalArgumentException.class, () -> {
            new Invoice(businessId, clientId, invoiceNumber, LocalDate.now().plusDays(1), dueDate);
        });
    }

    @Test
    void shouldNotAllowDueDateBeforeIssueDate() {
        assertThrows(IllegalArgumentException.class, () -> {
            new Invoice(businessId, clientId, invoiceNumber, issueDate, issueDate.minusDays(1));
        });
    }
}
