package com.bizsecure.portal.module.invoice.application.service;

import com.bizsecure.portal.module.invoice.domain.valueobject.InvoiceNumber;
import com.bizsecure.portal.service.NumberingService;
import com.bizsecure.portal.dto.GenerateNumberRequest;
import com.bizsecure.portal.dto.GenerateNumberResponse;
import com.bizsecure.portal.entity.NumberingSequence;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.UUID;

/**
 * Service for generating automatic invoice numbers
 * Format: {Année}-{PartieFixe}-{NuméroSéquentiel}
 * Example: 2024-FAC-00001
 */
@Service
@Transactional
public class InvoiceNumberingService {
    
    private static final Logger logger = LoggerFactory.getLogger(InvoiceNumberingService.class);
    
    @Autowired
    private NumberingService numberingService;
    
    /**
     * Generate the next invoice number for a business
     * Format: {Year}-{Prefix}-{SequentialNumber}
     * Example: 2024-FAC-00001
     */
    public InvoiceNumber generateInvoiceNumber(UUID businessId, LocalDate issueDate) {
        logger.info("Generating invoice number for business: {} and date: {}", businessId, issueDate);
        
        try {
            // Create request for invoice numbering
            GenerateNumberRequest request = new GenerateNumberRequest();
            request.setBusinessId(businessId);
            request.setSequenceType(NumberingSequence.SequenceType.INVOICE);
            
            // Generate the number using the existing numbering service
            GenerateNumberResponse response = numberingService.generateNextNumber(request);
            
            // Format the number according to specification: {Year}-{Prefix}-{SequentialNumber}
            String year = String.valueOf(issueDate.getYear());
            String prefix = getBusinessInvoicePrefix(businessId);
            String sequentialNumber = String.format("%05d", response.getNextNumber());
            
            String formattedNumber = String.format("%s-%s-%s", year, prefix, sequentialNumber);
            
            logger.info("Generated invoice number: {} for business: {}", formattedNumber, businessId);
            
            return new InvoiceNumber(formattedNumber);
            
        } catch (Exception e) {
            logger.error("Failed to generate invoice number for business: {}", businessId, e);
            throw new RuntimeException("Failed to generate invoice number: " + e.getMessage(), e);
        }
    }
    
    /**
     * Get the invoice prefix for a business
     * Default: "FAC" for Facture
     * Can be configured per business
     */
    private String getBusinessInvoicePrefix(UUID businessId) {
        // TODO: Get from business configuration
        // For now, return default prefix
        return "FAC";
    }
    
    /**
     * Validate if an invoice number is in the correct format
     */
    public boolean isValidInvoiceNumberFormat(String invoiceNumber) {
        if (invoiceNumber == null || invoiceNumber.trim().isEmpty()) {
            return false;
        }
        
        // Pattern: YYYY-PREFIX-NNNNN
        // Example: 2024-FAC-00001
        String pattern = "^\\d{4}-[A-Z]{2,10}-\\d{5}$";
        return invoiceNumber.matches(pattern);
    }
    
    /**
     * Extract year from invoice number
     */
    public Integer extractYearFromInvoiceNumber(String invoiceNumber) {
        if (!isValidInvoiceNumberFormat(invoiceNumber)) {
            throw new IllegalArgumentException("Invalid invoice number format: " + invoiceNumber);
        }
        
        String yearPart = invoiceNumber.substring(0, 4);
        return Integer.parseInt(yearPart);
    }
    
    /**
     * Extract prefix from invoice number
     */
    public String extractPrefixFromInvoiceNumber(String invoiceNumber) {
        if (!isValidInvoiceNumberFormat(invoiceNumber)) {
            throw new IllegalArgumentException("Invalid invoice number format: " + invoiceNumber);
        }
        
        int firstDash = invoiceNumber.indexOf('-');
        int secondDash = invoiceNumber.indexOf('-', firstDash + 1);
        return invoiceNumber.substring(firstDash + 1, secondDash);
    }
    
    /**
     * Extract sequential number from invoice number
     */
    public Integer extractSequentialNumberFromInvoiceNumber(String invoiceNumber) {
        if (!isValidInvoiceNumberFormat(invoiceNumber)) {
            throw new IllegalArgumentException("Invalid invoice number format: " + invoiceNumber);
        }
        
        int lastDash = invoiceNumber.lastIndexOf('-');
        String sequentialPart = invoiceNumber.substring(lastDash + 1);
        return Integer.parseInt(sequentialPart);
    }
}
