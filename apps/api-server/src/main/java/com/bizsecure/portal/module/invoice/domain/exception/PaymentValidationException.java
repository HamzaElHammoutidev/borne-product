package com.bizsecure.portal.module.invoice.domain.exception;

import java.math.BigDecimal;

public class PaymentValidationException extends RuntimeException {
    
    public PaymentValidationException(String message) {
        super(message);
    }
    
    public PaymentValidationException(String message, Throwable cause) {
        super(message, cause);
    }
    
    public static PaymentValidationException invalidAmount(BigDecimal amount) {
        return new PaymentValidationException("Invalid payment amount: " + amount);
    }
    
    public static PaymentValidationException amountExceedsInvoice(BigDecimal paymentAmount, BigDecimal invoiceAmount) {
        return new PaymentValidationException("Payment amount " + paymentAmount + " exceeds invoice amount " + invoiceAmount);
    }
    
    public static PaymentValidationException invalidPaymentMethod(String method) {
        return new PaymentValidationException("Invalid payment method: " + method);
    }
    
    public static PaymentValidationException invalidPaymentDate(String date) {
        return new PaymentValidationException("Invalid payment date: " + date);
    }
    
    public static PaymentValidationException paymentNotFound(String paymentId) {
        return new PaymentValidationException("Payment not found: " + paymentId);
    }
}
