package com.bizsecure.portal.module.invoice.domain.exception;

import java.util.UUID;

public class InvoiceNotFoundException extends RuntimeException {
    
    public InvoiceNotFoundException(UUID invoiceId) {
        super("Invoice not found with ID: " + invoiceId);
    }
    
    public InvoiceNotFoundException(String invoiceNumber) {
        super("Invoice not found with number: " + invoiceNumber);
    }
    
    public InvoiceNotFoundException(UUID invoiceId, UUID businessId) {
        super("Invoice not found with ID: " + invoiceId + " for business: " + businessId);
    }
}
