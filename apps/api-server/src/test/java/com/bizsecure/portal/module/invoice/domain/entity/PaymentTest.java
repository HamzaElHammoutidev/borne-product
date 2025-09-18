package com.bizsecure.portal.module.invoice.domain.entity;

import com.bizsecure.portal.module.invoice.domain.valueobject.Money;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.time.LocalDate;

import static org.junit.jupiter.api.Assertions.*;

class PaymentTest {

    private Money amount;
    private LocalDate paymentDate;
    private Payment.PaymentMethod paymentMethod;

    @BeforeEach
    void setUp() {
        amount = new Money(new BigDecimal("500.00"));
        paymentDate = LocalDate.now().minusDays(1);
        paymentMethod = Payment.PaymentMethod.BANK_TRANSFER;
    }

    @Test
    void shouldCreatePaymentWithValidData() {
        Payment payment = new Payment(amount, paymentDate, paymentMethod);

        assertNotNull(payment);
        assertEquals(amount, payment.getAmount());
        assertEquals(paymentDate, payment.getPaymentDate());
        assertEquals(paymentMethod, payment.getPaymentMethod());
        assertEquals("", payment.getReference());
        assertEquals("", payment.getNotes());
    }

    @Test
    void shouldCreatePaymentWithReferenceAndNotes() {
        String reference = "TXN-2024-001";
        String notes = "Payment received via bank transfer";
        
        Payment payment = new Payment(amount, paymentDate, paymentMethod, reference, notes);

        assertEquals(amount, payment.getAmount());
        assertEquals(paymentDate, payment.getPaymentDate());
        assertEquals(paymentMethod, payment.getPaymentMethod());
        assertEquals(reference, payment.getReference());
        assertEquals(notes, payment.getNotes());
    }

    @Test
    void shouldUpdateAmount() {
        Payment payment = new Payment(amount, paymentDate, paymentMethod);
        Money newAmount = new Money(new BigDecimal("750.00"));
        
        payment.updateAmount(newAmount);
        
        assertEquals(newAmount, payment.getAmount());
    }

    @Test
    void shouldUpdatePaymentDate() {
        Payment payment = new Payment(amount, paymentDate, paymentMethod);
        LocalDate newPaymentDate = LocalDate.now().minusDays(2);
        
        payment.updatePaymentDate(newPaymentDate);
        
        assertEquals(newPaymentDate, payment.getPaymentDate());
    }

    @Test
    void shouldUpdatePaymentMethod() {
        Payment payment = new Payment(amount, paymentDate, paymentMethod);
        Payment.PaymentMethod newMethod = Payment.PaymentMethod.CREDIT_CARD;
        
        payment.updatePaymentMethod(newMethod);
        
        assertEquals(newMethod, payment.getPaymentMethod());
    }

    @Test
    void shouldUpdateReference() {
        Payment payment = new Payment(amount, paymentDate, paymentMethod);
        String newReference = "TXN-2024-002";
        
        payment.updateReference(newReference);
        
        assertEquals(newReference, payment.getReference());
    }

    @Test
    void shouldUpdateNotes() {
        Payment payment = new Payment(amount, paymentDate, paymentMethod);
        String newNotes = "Updated payment notes";
        
        payment.updateNotes(newNotes);
        
        assertEquals(newNotes, payment.getNotes());
    }

    @Test
    void shouldTrimReferenceAndNotes() {
        String reference = "  TXN-2024-001  ";
        String notes = "  Payment notes  ";
        
        Payment payment = new Payment(amount, paymentDate, paymentMethod, reference, notes);
        
        assertEquals("TXN-2024-001", payment.getReference());
        assertEquals("Payment notes", payment.getNotes());
    }

    @Test
    void shouldHandleNullReferenceAndNotes() {
        Payment payment = new Payment(amount, paymentDate, paymentMethod, null, null);
        
        assertEquals("", payment.getReference());
        assertEquals("", payment.getNotes());
    }

    @Test
    void shouldDetectRecentPayment() {
        Payment recentPayment = new Payment(amount, LocalDate.now().minusDays(15), paymentMethod);
        
        assertTrue(recentPayment.isRecent());
    }

    @Test
    void shouldNotDetectOldPaymentAsRecent() {
        Payment oldPayment = new Payment(amount, LocalDate.now().minusDays(35), paymentMethod);
        
        assertFalse(oldPayment.isRecent());
    }

    @Test
    void shouldDetectOverduePayment() {
        Payment overduePayment = new Payment(amount, LocalDate.now().minusDays(35), paymentMethod);
        
        assertTrue(overduePayment.isOverdue());
    }

    @Test
    void shouldNotDetectRecentPaymentAsOverdue() {
        Payment recentPayment = new Payment(amount, LocalDate.now().minusDays(15), paymentMethod);
        
        assertFalse(recentPayment.isOverdue());
    }

    @Test
    void shouldValidateAmount() {
        assertThrows(IllegalArgumentException.class, () -> {
            new Payment(null, paymentDate, paymentMethod);
        });

        assertThrows(IllegalArgumentException.class, () -> {
            new Payment(Money.zero(), paymentDate, paymentMethod);
        });

        assertThrows(IllegalArgumentException.class, () -> {
            new Payment(new Money(new BigDecimal("-100")), paymentDate, paymentMethod);
        });
    }

    @Test
    void shouldValidatePaymentDate() {
        assertThrows(IllegalArgumentException.class, () -> {
            new Payment(amount, null, paymentMethod);
        });

        assertThrows(IllegalArgumentException.class, () -> {
            new Payment(amount, LocalDate.now().plusDays(1), paymentMethod);
        });
    }

    @Test
    void shouldValidatePaymentMethod() {
        assertThrows(IllegalArgumentException.class, () -> {
            new Payment(amount, paymentDate, null);
        });
    }

    @Test
    void shouldValidateUpdatedAmount() {
        Payment payment = new Payment(amount, paymentDate, paymentMethod);
        
        assertThrows(IllegalArgumentException.class, () -> {
            payment.updateAmount(null);
        });

        assertThrows(IllegalArgumentException.class, () -> {
            payment.updateAmount(Money.zero());
        });

        assertThrows(IllegalArgumentException.class, () -> {
            payment.updateAmount(new Money(new BigDecimal("-100")));
        });
    }

    @Test
    void shouldValidateUpdatedPaymentDate() {
        Payment payment = new Payment(amount, paymentDate, paymentMethod);
        
        assertThrows(IllegalArgumentException.class, () -> {
            payment.updatePaymentDate(null);
        });

        assertThrows(IllegalArgumentException.class, () -> {
            payment.updatePaymentDate(LocalDate.now().plusDays(1));
        });
    }

    @Test
    void shouldValidateUpdatedPaymentMethod() {
        Payment payment = new Payment(amount, paymentDate, paymentMethod);
        
        assertThrows(IllegalArgumentException.class, () -> {
            payment.updatePaymentMethod(null);
        });
    }

    @Test
    void shouldHaveAllPaymentMethods() {
        Payment.PaymentMethod[] methods = Payment.PaymentMethod.values();
        
        assertEquals(6, methods.length);
        assertTrue(containsMethod(methods, "BANK_TRANSFER"));
        assertTrue(containsMethod(methods, "CASH"));
        assertTrue(containsMethod(methods, "CHECK"));
        assertTrue(containsMethod(methods, "CREDIT_CARD"));
        assertTrue(containsMethod(methods, "PAYPAL"));
        assertTrue(containsMethod(methods, "OTHER"));
    }

    @Test
    void shouldGetPaymentMethodFromCode() {
        assertEquals(Payment.PaymentMethod.BANK_TRANSFER, Payment.PaymentMethod.fromCode("bank_transfer"));
        assertEquals(Payment.PaymentMethod.CASH, Payment.PaymentMethod.fromCode("cash"));
        assertEquals(Payment.PaymentMethod.CHECK, Payment.PaymentMethod.fromCode("check"));
        assertEquals(Payment.PaymentMethod.CREDIT_CARD, Payment.PaymentMethod.fromCode("credit_card"));
        assertEquals(Payment.PaymentMethod.PAYPAL, Payment.PaymentMethod.fromCode("paypal"));
        assertEquals(Payment.PaymentMethod.OTHER, Payment.PaymentMethod.fromCode("other"));
    }

    @Test
    void shouldThrowExceptionForInvalidPaymentMethodCode() {
        assertThrows(IllegalArgumentException.class, () -> {
            Payment.PaymentMethod.fromCode("invalid_method");
        });
    }

    @Test
    void shouldGetPaymentMethodCode() {
        assertEquals("bank_transfer", Payment.PaymentMethod.BANK_TRANSFER.getCode());
        assertEquals("cash", Payment.PaymentMethod.CASH.getCode());
        assertEquals("check", Payment.PaymentMethod.CHECK.getCode());
        assertEquals("credit_card", Payment.PaymentMethod.CREDIT_CARD.getCode());
        assertEquals("paypal", Payment.PaymentMethod.PAYPAL.getCode());
        assertEquals("other", Payment.PaymentMethod.OTHER.getCode());
    }

    private boolean containsMethod(Payment.PaymentMethod[] methods, String methodName) {
        for (Payment.PaymentMethod method : methods) {
            if (method.name().equals(methodName)) {
                return true;
            }
        }
        return false;
    }
}
