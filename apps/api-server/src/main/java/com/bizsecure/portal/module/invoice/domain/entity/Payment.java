package com.bizsecure.portal.module.invoice.domain.entity;

import com.bizsecure.portal.module.invoice.domain.valueobject.Money;
import java.time.LocalDate;
import java.util.UUID;

public class Payment {
    private UUID id;
    private Money amount;
    private LocalDate paymentDate;
    private PaymentMethod paymentMethod;
    private String reference;
    private String notes;
    private UUID createdBy;
    private boolean advancePayment;

    public Payment() {}

    public Payment(Money amount, LocalDate paymentDate, PaymentMethod paymentMethod) {
        this.amount = validateAmount(amount);
        this.paymentDate = validatePaymentDate(paymentDate);
        this.paymentMethod = validatePaymentMethod(paymentMethod);
        this.reference = "";
        this.notes = "";
    }

    public Payment(Money amount, LocalDate paymentDate, PaymentMethod paymentMethod,
                   String reference, String notes) {
        this.amount = validateAmount(amount);
        this.paymentDate = validatePaymentDate(paymentDate);
        this.paymentMethod = validatePaymentMethod(paymentMethod);
        this.reference = reference != null ? reference.trim() : "";
        this.notes = notes != null ? notes.trim() : "";
    }

    public Payment(UUID id, Money amount, LocalDate paymentDate, PaymentMethod paymentMethod,
                   String reference, String notes) {
        this.id = id;
        this.amount = validateAmount(amount);
        this.paymentDate = validatePaymentDate(paymentDate);
        this.paymentMethod = validatePaymentMethod(paymentMethod);
        this.reference = reference != null ? reference.trim() : "";
        this.notes = notes != null ? notes.trim() : "";
    }

    public Payment(Money amount, LocalDate paymentDate, PaymentMethod paymentMethod,
                   String reference, String notes, boolean advancePayment, UUID createdBy) {
        this.amount = validateAmount(amount);
        this.paymentDate = validatePaymentDate(paymentDate);
        this.paymentMethod = validatePaymentMethod(paymentMethod);
        this.reference = reference != null ? reference.trim() : "";
        this.notes = notes != null ? notes.trim() : "";
        this.advancePayment = advancePayment;
        this.createdBy = createdBy;
    }

    public void updateAmount(Money newAmount) {
        this.amount = validateAmount(newAmount);
    }

    public void updatePaymentDate(LocalDate newPaymentDate) {
        this.paymentDate = validatePaymentDate(newPaymentDate);
    }

    public void updatePaymentMethod(PaymentMethod newPaymentMethod) {
        this.paymentMethod = validatePaymentMethod(newPaymentMethod);
    }

    public void updateReference(String newReference) {
        this.reference = newReference != null ? newReference.trim() : "";
    }

    public void updateNotes(String newNotes) {
        this.notes = newNotes != null ? newNotes.trim() : "";
    }

    public boolean isRecent() {
        return paymentDate.isAfter(LocalDate.now().minusDays(30));
    }

    public boolean isOverdue() {
        return paymentDate.isBefore(LocalDate.now().minusDays(30));
    }

    private Money validateAmount(Money amount) {
        if (amount == null) {
            throw new IllegalArgumentException("Payment amount cannot be null");
        }
        if (amount.isZero() || amount.isNegative()) {
            throw new IllegalArgumentException("Payment amount must be positive");
        }
        return amount;
    }

    private LocalDate validatePaymentDate(LocalDate paymentDate) {
        if (paymentDate == null) {
            throw new IllegalArgumentException("Payment date cannot be null");
        }
        if (paymentDate.isAfter(LocalDate.now())) {
            throw new IllegalArgumentException("Payment date cannot be in the future");
        }
        return paymentDate;
    }

    private PaymentMethod validatePaymentMethod(PaymentMethod paymentMethod) {
        if (paymentMethod == null) {
            throw new IllegalArgumentException("Payment method cannot be null");
        }
        return paymentMethod;
    }

    // Getters and Setters
    public UUID getId() {
        return id;
    }

    public void setId(UUID id) {
        this.id = id;
    }

    public Money getAmount() {
        return amount;
    }

    public void setAmount(Money amount) {
        this.amount = validateAmount(amount);
    }

    public LocalDate getPaymentDate() {
        return paymentDate;
    }

    public void setPaymentDate(LocalDate paymentDate) {
        this.paymentDate = validatePaymentDate(paymentDate);
    }

    public PaymentMethod getPaymentMethod() {
        return paymentMethod;
    }

    public void setPaymentMethod(PaymentMethod paymentMethod) {
        this.paymentMethod = validatePaymentMethod(paymentMethod);
    }

    public String getReference() {
        return reference;
    }

    public void setReference(String reference) {
        this.reference = reference != null ? reference.trim() : "";
    }

    public String getNotes() {
        return notes;
    }

    public void setNotes(String notes) {
        this.notes = notes != null ? notes.trim() : "";
    }

    public UUID getCreatedBy() {
        return createdBy;
    }

    public void setCreatedBy(UUID createdBy) {
        this.createdBy = createdBy;
    }

    public boolean isAdvancePayment() {
        return advancePayment;
    }

    public void setAdvancePayment(boolean advancePayment) {
        this.advancePayment = advancePayment;
    }

    public enum PaymentMethod {
        BANK_TRANSFER("bank_transfer", "Virement bancaire"),
        CASH("cash", "Espèces"),
        CHECK("check", "Chèque"),
        CREDIT_CARD("credit_card", "Carte de crédit"),
        PAYPAL("paypal", "PayPal"),
        OTHER("other", "Autre");

        private final String code;
        private final String displayName;

        PaymentMethod(String code, String displayName) {
            this.code = code;
            this.displayName = displayName;
        }

        public String getCode() {
            return code;
        }

        public String getDisplayName() {
            return displayName;
        }

        public static PaymentMethod fromCode(String code) {
            for (PaymentMethod method : values()) {
                if (method.code.equals(code)) {
                    return method;
                }
            }
            throw new IllegalArgumentException("Invalid payment method code: " + code);
        }
    }
}
