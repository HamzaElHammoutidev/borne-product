package com.bizsecure.portal.module.invoice.domain.exception;

public class InvoiceValidationException extends RuntimeException {
    
    public InvoiceValidationException(String message) {
        super(message);
    }
    
    public InvoiceValidationException(String message, Throwable cause) {
        super(message, cause);
    }
    
    public static InvoiceValidationException invalidInvoiceNumber(String invoiceNumber) {
        return new InvoiceValidationException("Invalid invoice number: " + invoiceNumber);
    }
    
    public static InvoiceValidationException invalidAmount(String field, Object value) {
        return new InvoiceValidationException("Invalid " + field + ": " + value);
    }
    
    public static InvoiceValidationException invalidDate(String field, Object value) {
        return new InvoiceValidationException("Invalid " + field + ": " + value);
    }
    
    public static InvoiceValidationException missingRequiredField(String field) {
        return new InvoiceValidationException("Required field is missing: " + field);
    }
    
    public static InvoiceValidationException invalidStatusTransition(String from, String to) {
        return new InvoiceValidationException("Invalid status transition from " + from + " to " + to);
    }
}
