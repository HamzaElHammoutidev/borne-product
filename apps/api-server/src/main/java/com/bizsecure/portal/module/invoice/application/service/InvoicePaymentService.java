package com.bizsecure.portal.module.invoice.application.service;

import com.bizsecure.portal.module.invoice.domain.entity.Invoice;
import com.bizsecure.portal.module.invoice.domain.entity.Payment;
import com.bizsecure.portal.module.invoice.domain.valueobject.Money;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

/**
 * Service for managing invoice payments and advance payments (Acomptes)
 */
@Service
@Transactional
public class InvoicePaymentService {
    
    private static final Logger logger = LoggerFactory.getLogger(InvoicePaymentService.class);
    
    @Autowired
    private InvoiceStatusService invoiceStatusService;
    
    /**
     * Add a payment to an invoice
     */
    public void addPayment(Invoice invoice, Payment payment, UUID userId) {
        logger.info("Adding payment of {} to invoice {}", payment.getAmount(), invoice.getId());
        
        // Validate payment
        validatePayment(invoice, payment);
        
        // Set payment metadata
        payment.setCreatedBy(userId);
        
        // Add payment to invoice
        invoice.addPayment(payment);
        
        // Update invoice status based on payments
        invoiceStatusService.updateStatusBasedOnPayments(invoice);
        
        // Update last payment date
        invoice.setLastPaymentDate(payment.getPaymentDate());
        
        logger.info("Successfully added payment to invoice {}", invoice.getId());
    }
    
    /**
     * Add an advance payment (Acompte) to an invoice
     */
    public void addAdvancePayment(Invoice invoice, Money amount, LocalDate paymentDate, 
                                 Payment.PaymentMethod paymentMethod, String reference, 
                                 String notes, UUID userId) {
        logger.info("Adding advance payment of {} to invoice {}", amount, invoice.getId());
        
        // Create advance payment
        Payment advancePayment = new Payment(
            amount, 
            paymentDate, 
            paymentMethod, 
            reference, 
            notes, 
            true, // isAdvancePayment = true
            userId
        );
        
        // Add as advance payment
        addPayment(invoice, advancePayment, userId);
        
        logger.info("Successfully added advance payment to invoice {}", invoice.getId());
    }
    
    /**
     * Add advance payment as percentage of total amount
     */
    public void addAdvancePaymentAsPercentage(Invoice invoice, BigDecimal percentage, 
                                            LocalDate paymentDate, 
                                            Payment.PaymentMethod paymentMethod, 
                                            String reference, String notes, UUID userId) {
        logger.info("Adding advance payment of {}% to invoice {}", percentage, invoice.getId());
        
        // Calculate amount from percentage
        Money advanceAmount = invoice.getTotalAmount().percentage(percentage);
        
        // Add advance payment
        addAdvancePayment(invoice, advanceAmount, paymentDate, paymentMethod, reference, notes, userId);
    }
    
    /**
     * Remove a payment from an invoice
     */
    public void removePayment(Invoice invoice, Payment payment) {
        logger.info("Removing payment {} from invoice {}", payment.getId(), invoice.getId());
        
        // Remove payment from invoice
        invoice.removePayment(payment);
        
        // Update invoice status based on remaining payments
        invoiceStatusService.updateStatusBasedOnPayments(invoice);
        
        logger.info("Successfully removed payment from invoice {}", invoice.getId());
    }
    
    /**
     * Update a payment
     */
    public void updatePayment(Invoice invoice, Payment payment, Money newAmount, 
                            LocalDate newPaymentDate, Payment.PaymentMethod newPaymentMethod,
                            String newReference, String newNotes) {
        logger.info("Updating payment {} for invoice {}", payment.getId(), invoice.getId());
        
        // Update payment details
        payment.updateAmount(newAmount);
        payment.updatePaymentDate(newPaymentDate);
        payment.updatePaymentMethod(newPaymentMethod);
        payment.updateReference(newReference);
        payment.updateNotes(newNotes);
        
        // Update invoice status based on payments
        invoiceStatusService.updateStatusBasedOnPayments(invoice);
        
        logger.info("Successfully updated payment for invoice {}", invoice.getId());
    }
    
    /**
     * Get all advance payments for an invoice
     */
    public List<Payment> getAdvancePayments(Invoice invoice) {
        return invoice.getPayments().stream()
                .filter(Payment::isAdvancePayment)
                .toList();
    }
    
    /**
     * Get all regular payments (non-advance) for an invoice
     */
    public List<Payment> getRegularPayments(Invoice invoice) {
        return invoice.getPayments().stream()
                .filter(payment -> !payment.isAdvancePayment())
                .toList();
    }
    
    /**
     * Get total advance payments amount
     */
    public Money getTotalAdvancePayments(Invoice invoice) {
        return getAdvancePayments(invoice).stream()
                .map(Payment::getAmount)
                .reduce(Money.zero(), Money::add);
    }
    
    /**
     * Get total regular payments amount
     */
    public Money getTotalRegularPayments(Invoice invoice) {
        return getRegularPayments(invoice).stream()
                .map(Payment::getAmount)
                .reduce(Money.zero(), Money::add);
    }
    
    /**
     * Check if invoice has advance payments
     */
    public boolean hasAdvancePayments(Invoice invoice) {
        return !getAdvancePayments(invoice).isEmpty();
    }
    
    /**
     * Get payment summary for an invoice
     */
    public PaymentSummary getPaymentSummary(Invoice invoice) {
        Money totalAdvancePayments = getTotalAdvancePayments(invoice);
        Money totalRegularPayments = getTotalRegularPayments(invoice);
        Money totalPaid = invoice.getPaidAmount();
        Money remaining = invoice.getRemainingAmount();
        
        return new PaymentSummary(
            totalAdvancePayments,
            totalRegularPayments,
            totalPaid,
            remaining,
            getAdvancePayments(invoice).size(),
            getRegularPayments(invoice).size()
        );
    }
    
    /**
     * Validate payment before adding to invoice
     */
    private void validatePayment(Invoice invoice, Payment payment) {
        // Check if invoice is cancelled
        if (invoice.getStatus().name().equals("CANCELLED")) {
            throw new IllegalStateException("Cannot add payment to cancelled invoice");
        }
        
        // Check if payment amount is positive
        if (payment.getAmount().isZero() || payment.getAmount().isNegative()) {
            throw new IllegalArgumentException("Payment amount must be positive");
        }
        
        // Check if payment would exceed invoice total
        Money newTotalPaid = invoice.getPaidAmount().add(payment.getAmount());
        if (newTotalPaid.compareTo(invoice.getTotalAmount()) > 0) {
            throw new IllegalArgumentException(
                String.format("Payment amount %s would exceed invoice total %s", 
                            payment.getAmount(), invoice.getTotalAmount()));
        }
        
        // Check if payment date is not in the future
        if (payment.getPaymentDate().isAfter(LocalDate.now())) {
            throw new IllegalArgumentException("Payment date cannot be in the future");
        }
    }
    
    /**
     * Payment summary data class
     */
    public static class PaymentSummary {
        private final Money totalAdvancePayments;
        private final Money totalRegularPayments;
        private final Money totalPaid;
        private final Money remaining;
        private final int advancePaymentCount;
        private final int regularPaymentCount;
        
        public PaymentSummary(Money totalAdvancePayments, Money totalRegularPayments, 
                            Money totalPaid, Money remaining, 
                            int advancePaymentCount, int regularPaymentCount) {
            this.totalAdvancePayments = totalAdvancePayments;
            this.totalRegularPayments = totalRegularPayments;
            this.totalPaid = totalPaid;
            this.remaining = remaining;
            this.advancePaymentCount = advancePaymentCount;
            this.regularPaymentCount = regularPaymentCount;
        }
        
        // Getters
        public Money getTotalAdvancePayments() { return totalAdvancePayments; }
        public Money getTotalRegularPayments() { return totalRegularPayments; }
        public Money getTotalPaid() { return totalPaid; }
        public Money getRemaining() { return remaining; }
        public int getAdvancePaymentCount() { return advancePaymentCount; }
        public int getRegularPaymentCount() { return regularPaymentCount; }
    }
}
