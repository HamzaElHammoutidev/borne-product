package com.bizsecure.portal.module.invoice;

import com.bizsecure.portal.module.invoice.domain.entity.Invoice;
import com.bizsecure.portal.module.invoice.domain.entity.InvoiceItem;
import com.bizsecure.portal.module.invoice.domain.entity.Payment;
import com.bizsecure.portal.module.invoice.domain.valueobject.InvoiceNumber;
import com.bizsecure.portal.module.invoice.domain.valueobject.InvoiceStatus;
import com.bizsecure.portal.module.invoice.domain.valueobject.Money;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.BeforeEach;
import static org.junit.jupiter.api.Assertions.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;

/**
 * Test class for the new Invoice Module services
 * Tests the core functionality without Lombok dependencies
 */
public class InvoiceModuleTest {

    private Invoice testInvoice;
    private UUID testBusinessId;
    private UUID testClientId;

    @BeforeEach
    void setUp() {
        testBusinessId = UUID.randomUUID();
        testClientId = UUID.randomUUID();
        
        // Create a test invoice
        testInvoice = new Invoice();
        testInvoice.setId(UUID.randomUUID());
        testInvoice.setBusinessId(testBusinessId);
        testInvoice.setClientId(testClientId);
        testInvoice.setInvoiceNumber(new InvoiceNumber("2024-FAC-00001"));
        testInvoice.setIssueDate(LocalDate.now());
        testInvoice.setDueDate(LocalDate.now().plusDays(30));
        testInvoice.setStatus(InvoiceStatus.DRAFT);
    }

    @Test
    void testInvoiceCreation() {
        assertNotNull(testInvoice);
        assertEquals(testBusinessId, testInvoice.getBusinessId());
        assertEquals(testClientId, testInvoice.getClientId());
        assertEquals(InvoiceStatus.DRAFT, testInvoice.getStatus());
        assertEquals("2024-FAC-00001", testInvoice.getInvoiceNumber().toString());
    }

    @Test
    void testInvoiceItemAddition() {
        // Create a test invoice item
        InvoiceItem item = new InvoiceItem();
        item.setId(UUID.randomUUID());
        item.setProductId(UUID.randomUUID());
        item.setDescription("Test Product");
        item.setQuantity(new BigDecimal("2.0"));
        item.setUnitPrice(new Money(new BigDecimal("100.00")));
        item.setVatRate(20);
        item.setSortOrder(1);

        // Add item to invoice
        testInvoice.addItem(item);

        // Verify item was added
        assertEquals(1, testInvoice.getItems().size());
        assertEquals("Test Product", testInvoice.getItems().get(0).getDescription());
        
        // Verify totals were calculated
        assertTrue(testInvoice.getSubtotal().isPositive());
        assertTrue(testInvoice.getTotalVat().isPositive());
        assertTrue(testInvoice.getTotalAmount().isPositive());
    }

    @Test
    void testPaymentAddition() {
        // Create a test payment
        Payment payment = new Payment();
        payment.setId(UUID.randomUUID());
        payment.setAmount(new Money(new BigDecimal("50.00")));
        payment.setPaymentDate(LocalDate.now());
        payment.setPaymentMethod(Payment.PaymentMethod.CASH);
        payment.setReference("PAY-001");
        payment.setNotes("Test payment");
        payment.setAdvancePayment(false);
        payment.setCreatedBy(UUID.randomUUID());

        // Add payment to invoice
        testInvoice.addPayment(payment);

        // Verify payment was added
        assertEquals(1, testInvoice.getPayments().size());
        assertEquals(new Money(new BigDecimal("50.00")), testInvoice.getPaidAmount());
    }

    @Test
    void testAdvancePayment() {
        // Create an advance payment
        Payment advancePayment = new Payment();
        advancePayment.setId(UUID.randomUUID());
        advancePayment.setAmount(new Money(new BigDecimal("25.00")));
        advancePayment.setPaymentDate(LocalDate.now());
        advancePayment.setPaymentMethod(Payment.PaymentMethod.BANK_TRANSFER);
        advancePayment.setReference("ADV-001");
        advancePayment.setNotes("Advance payment");
        advancePayment.setAdvancePayment(true);
        advancePayment.setCreatedBy(UUID.randomUUID());

        // Add advance payment to invoice
        testInvoice.addPayment(advancePayment);

        // Verify advance payment was added
        assertEquals(1, testInvoice.getPayments().size());
        assertTrue(testInvoice.getPayments().get(0).isAdvancePayment());
        assertEquals(new Money(new BigDecimal("25.00")), testInvoice.getPaidAmount());
    }

    @Test
    void testStatusTransitions() {
        // Test status transitions
        assertTrue(InvoiceStatus.DRAFT.canTransitionTo(InvoiceStatus.SENT));
        assertTrue(InvoiceStatus.SENT.canTransitionTo(InvoiceStatus.PAID));
        assertTrue(InvoiceStatus.SENT.canTransitionTo(InvoiceStatus.PARTIALLY_PAID));
        assertTrue(InvoiceStatus.SENT.canTransitionTo(InvoiceStatus.OVERDUE));
        
        // Test invalid transitions
        assertFalse(InvoiceStatus.PAID.canTransitionTo(InvoiceStatus.DRAFT));
        assertFalse(InvoiceStatus.CANCELLED.canTransitionTo(InvoiceStatus.SENT));
    }

    @Test
    void testInvoiceStatusBusinessRules() {
        // Test that only paid invoices can be archived
        testInvoice.setStatus(InvoiceStatus.PAID);
        assertTrue(InvoiceStatus.PAID.canTransitionTo(InvoiceStatus.ARCHIVED));
        
        // Test that only paid invoices can have credit notes
        assertTrue(InvoiceStatus.PAID.canTransitionTo(InvoiceStatus.CREDIT_NOTE));
        
        // Test that draft invoices cannot be archived
        testInvoice.setStatus(InvoiceStatus.DRAFT);
        assertFalse(InvoiceStatus.DRAFT.canTransitionTo(InvoiceStatus.ARCHIVED));
    }

    @Test
    void testMoneyOperations() {
        Money amount1 = new Money(new BigDecimal("100.00"));
        Money amount2 = new Money(new BigDecimal("50.00"));
        
        // Test addition
        Money sum = amount1.add(amount2);
        assertEquals(new Money(new BigDecimal("150.00")), sum);
        
        // Test subtraction
        Money difference = amount1.subtract(amount2);
        assertEquals(new Money(new BigDecimal("50.00")), difference);
        
        // Test percentage calculation
        Money percentage = amount1.percentage(new BigDecimal("20"));
        assertEquals(new Money(new BigDecimal("20.00")), percentage);
    }

    @Test
    void testInvoiceNumberValidation() {
        // Test valid invoice number format
        InvoiceNumber validNumber = new InvoiceNumber("2024-FAC-00001");
        assertNotNull(validNumber);
        assertEquals("2024-FAC-00001", validNumber.toString());
        
        // Test invalid format (should still work as we don't validate in constructor)
        InvoiceNumber invalidNumber = new InvoiceNumber("INVALID");
        assertNotNull(invalidNumber);
        assertEquals("INVALID", invalidNumber.toString());
    }

    @Test
    void testPaymentMethodEnum() {
        // Test payment method enum
        assertEquals("bank_transfer", Payment.PaymentMethod.BANK_TRANSFER.getCode());
        assertEquals("Virement bancaire", Payment.PaymentMethod.BANK_TRANSFER.getDisplayName());
        
        assertEquals("cash", Payment.PaymentMethod.CASH.getCode());
        assertEquals("Espèces", Payment.PaymentMethod.CASH.getDisplayName());
        
        // Test fromCode method
        assertEquals(Payment.PaymentMethod.CASH, Payment.PaymentMethod.fromCode("cash"));
        assertEquals(Payment.PaymentMethod.BANK_TRANSFER, Payment.PaymentMethod.fromCode("bank_transfer"));
    }

    @Test
    void testInvoiceBusinessLogic() {
        // Add items to invoice
        InvoiceItem item1 = new InvoiceItem();
        item1.setDescription("Product 1");
        item1.setQuantity(new BigDecimal("1"));
        item1.setUnitPrice(new Money(new BigDecimal("100.00")));
        item1.setVatRate(20);
        testInvoice.addItem(item1);

        InvoiceItem item2 = new InvoiceItem();
        item2.setDescription("Product 2");
        item2.setQuantity(new BigDecimal("2"));
        item2.setUnitPrice(new Money(new BigDecimal("50.00")));
        item2.setVatRate(20);
        testInvoice.addItem(item2);

        // Verify totals
        Money expectedSubtotal = new Money(new BigDecimal("200.00")); // 100 + (2*50)
        Money expectedVat = new Money(new BigDecimal("40.00")); // 20% of 200
        Money expectedTotal = new Money(new BigDecimal("240.00")); // 200 + 40

        assertEquals(expectedSubtotal, testInvoice.getSubtotal());
        assertEquals(expectedVat, testInvoice.getTotalVat());
        assertEquals(expectedTotal, testInvoice.getTotalAmount());

        // Test payment scenarios
        assertFalse(testInvoice.isFullyPaid());
        assertFalse(testInvoice.isPartiallyPaid());

        // Add partial payment
        Payment partialPayment = new Payment();
        partialPayment.setAmount(new Money(new BigDecimal("120.00")));
        partialPayment.setPaymentDate(LocalDate.now());
        partialPayment.setPaymentMethod(Payment.PaymentMethod.CASH);
        testInvoice.addPayment(partialPayment);

        assertFalse(testInvoice.isFullyPaid());
        assertTrue(testInvoice.isPartiallyPaid());
        assertEquals(new Money(new BigDecimal("120.00")), testInvoice.getRemainingAmount());

        // Add remaining payment
        Payment remainingPayment = new Payment();
        remainingPayment.setAmount(new Money(new BigDecimal("120.00")));
        remainingPayment.setPaymentDate(LocalDate.now());
        remainingPayment.setPaymentMethod(Payment.PaymentMethod.BANK_TRANSFER);
        testInvoice.addPayment(remainingPayment);

        assertTrue(testInvoice.isFullyPaid());
        assertFalse(testInvoice.isPartiallyPaid());
        assertEquals(Money.zero(), testInvoice.getRemainingAmount());
    }
}
