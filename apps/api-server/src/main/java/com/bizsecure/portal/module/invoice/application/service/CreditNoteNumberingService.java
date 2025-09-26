package com.bizsecure.portal.module.invoice.application.service;

import com.bizsecure.portal.dto.GenerateNumberRequest;
import com.bizsecure.portal.dto.GenerateNumberResponse;
import com.bizsecure.portal.entity.NumberingSequence;
import com.bizsecure.portal.service.NumberingService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.UUID;

/**
 * Service for generating automatic credit note numbers
 * Format: AVR-{Year}-{SequentialNumber}
 * Example: AVR-2024-00001
 */
@Service
@Transactional
public class CreditNoteNumberingService {
    
    private static final Logger logger = LoggerFactory.getLogger(CreditNoteNumberingService.class);
    private static final String CREDIT_NOTE_PREFIX = "AVR";
    
    @Autowired
    private NumberingService numberingService;
    
    /**
     * Generate the next credit note number for a business
     * Format: AVR-{Year}-{SequentialNumber}
     * Example: AVR-2024-00001
     * 
     * @param businessId The ID of the business
     * @param issueDate The issue date of the credit note
     * @return The generated credit note number
     */
    public String generateCreditNoteNumber(UUID businessId, LocalDate issueDate) {
        logger.info("Generating credit note number for business: {} and date: {}", businessId, issueDate);
        
        try {
            // Create request for credit note numbering
            GenerateNumberRequest request = new GenerateNumberRequest();
            request.setBusinessId(businessId);
            request.setSequenceType(NumberingSequence.SequenceType.CREDIT_NOTE);
            
            // Generate the number using the existing numbering service
            GenerateNumberResponse response = numberingService.generateNextNumber(request);
            
            // Format the number according to specification: AVR-{Year}-{SequentialNumber}
            String year = String.valueOf(issueDate.getYear());
            String sequentialNumber = String.format("%05d", response.getNextNumber());
            
            String formattedNumber = String.format("%s-%s-%s", CREDIT_NOTE_PREFIX, year, sequentialNumber);
            
            logger.info("Generated credit note number: {} for business: {}", formattedNumber, businessId);
            
            return formattedNumber;
            
        } catch (Exception e) {
            logger.error("Failed to generate credit note number for business: {}", businessId, e);
            throw new RuntimeException("Failed to generate credit note number: " + e.getMessage(), e);
        }
    }
    
    /**
     * Validate if a credit note number follows the expected format
     * 
     * @param creditNoteNumber The credit note number to validate
     * @return true if the format is valid, false otherwise
     */
    public boolean isValidCreditNoteNumberFormat(String creditNoteNumber) {
        if (creditNoteNumber == null || creditNoteNumber.trim().isEmpty()) {
            return false;
        }
        
        // Pattern: AVR-YYYY-NNNNN
        String regex = "^" + CREDIT_NOTE_PREFIX + "-\\d{4}-\\d{5}$";
        return creditNoteNumber.matches(regex);
    }
    
    /**
     * Extract the year from a credit note number
     * 
     * @param creditNoteNumber The credit note number
     * @return The year as integer, or null if invalid format
     */
    public Integer extractYearFromCreditNoteNumber(String creditNoteNumber) {
        if (!isValidCreditNoteNumberFormat(creditNoteNumber)) {
            return null;
        }
        
        try {
            // Format: AVR-YYYY-NNNNN
            String[] parts = creditNoteNumber.split("-");
            if (parts.length == 3) {
                return Integer.parseInt(parts[1]);
            }
        } catch (NumberFormatException e) {
            logger.warn("Failed to extract year from credit note number: {}", creditNoteNumber);
        }
        
        return null;
    }
    
    /**
     * Extract the sequential number from a credit note number
     * 
     * @param creditNoteNumber The credit note number
     * @return The sequential number as integer, or null if invalid format
     */
    public Integer extractSequentialNumberFromCreditNoteNumber(String creditNoteNumber) {
        if (!isValidCreditNoteNumberFormat(creditNoteNumber)) {
            return null;
        }
        
        try {
            // Format: AVR-YYYY-NNNNN
            String[] parts = creditNoteNumber.split("-");
            if (parts.length == 3) {
                return Integer.parseInt(parts[2]);
            }
        } catch (NumberFormatException e) {
            logger.warn("Failed to extract sequential number from credit note number: {}", creditNoteNumber);
        }
        
        return null;
    }
}
