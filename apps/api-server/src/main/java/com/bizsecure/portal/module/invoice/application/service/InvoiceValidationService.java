package com.bizsecure.portal.module.invoice.application.service;

import com.bizsecure.portal.module.invoice.infrastructure.persistence.entity.InvoiceEntity;
import com.bizsecure.portal.module.invoice.infrastructure.persistence.repository.InvoiceJpaRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import java.util.regex.Pattern;

/**
 * Invoice Validation Service
 * 
 * Validates Morocco-specific business identifiers and invoice data:
 * - ICE (Identifiant Commun de l'Entreprise): 15 digits
 * - IF (Identifiant Fiscal): 8 digits
 * - RC (Registre de Commerce): alphanumeric format
 * - VAT rates: Morocco standard rates (0%, 7%, 10%, 14%, 20%)
 * - Duplicate invoice numbers within business
 * 
 * @author BizSecure Engineering Team
 */
@Service
public class InvoiceValidationService {
    
    private static final Logger logger = LoggerFactory.getLogger(InvoiceValidationService.class);
    
    // Morocco identifier validation patterns
    private static final Pattern ICE_PATTERN = Pattern.compile("^[0-9]{15}$");
    private static final Pattern IF_PATTERN = Pattern.compile("^[0-9]{8}$");
    private static final Pattern RC_PATTERN = Pattern.compile("^[A-Za-z0-9/-]+$");
    
    // Morocco VAT rates
    private static final List<BigDecimal> VALID_VAT_RATES = List.of(
        BigDecimal.ZERO,           // 0% - Exempt
        new BigDecimal("7.00"),    // 7% - Reduced rate
        new BigDecimal("10.00"),   // 10% - Reduced rate
        new BigDecimal("14.00"),   // 14% - Reduced rate
        new BigDecimal("20.00")    // 20% - Standard rate
    );
    
    private final InvoiceJpaRepository invoiceRepository;
    
    public InvoiceValidationService(InvoiceJpaRepository invoiceRepository) {
        this.invoiceRepository = invoiceRepository;
    }
    
    /**
     * Validate ICE (Identifiant Commun de l'Entreprise)
     * 
     * @param ice ICE number to validate
     * @return ValidationResult with errors if invalid
     */
    public ValidationResult validateICE(String ice) {
        ValidationResult result = new ValidationResult();
        
        if (ice == null || ice.isBlank()) {
            // ICE is optional
            return result;
        }
        
        if (!ICE_PATTERN.matcher(ice).matches()) {
            result.addError("ice", "ICE must be exactly 15 digits");
            logger.warn("Invalid ICE format: {}", ice);
        }
        
        return result;
    }
    
    /**
     * Validate IF (Identifiant Fiscal)
     * 
     * @param ifNumber IF number to validate
     * @return ValidationResult with errors if invalid
     */
    public ValidationResult validateIF(String ifNumber) {
        ValidationResult result = new ValidationResult();
        
        if (ifNumber == null || ifNumber.isBlank()) {
            // IF is optional
            return result;
        }
        
        if (!IF_PATTERN.matcher(ifNumber).matches()) {
            result.addError("ifNumber", "IF must be exactly 8 digits");
            logger.warn("Invalid IF format: {}", ifNumber);
        }
        
        return result;
    }
    
    /**
     * Validate RC (Registre de Commerce)
     * 
     * @param rc RC number to validate
     * @return ValidationResult with errors if invalid
     */
    public ValidationResult validateRC(String rc) {
        ValidationResult result = new ValidationResult();
        
        if (rc == null || rc.isBlank()) {
            // RC is optional
            return result;
        }
        
        if (!RC_PATTERN.matcher(rc).matches()) {
            result.addError("rc", "RC must contain only letters, numbers, hyphens, and slashes");
            logger.warn("Invalid RC format: {}", rc);
        }
        
        if (rc.length() > 50) {
            result.addError("rc", "RC cannot exceed 50 characters");
        }
        
        return result;
    }
    
    /**
     * Validate VAT rate against Morocco standards
     * 
     * @param vatRate VAT rate to validate
     * @return ValidationResult with errors if invalid
     */
    public ValidationResult validateVATRate(BigDecimal vatRate) {
        ValidationResult result = new ValidationResult();
        
        if (vatRate == null) {
            result.addError("vatRate", "VAT rate cannot be null");
            return result;
        }
        
        boolean isValid = VALID_VAT_RATES.stream()
                .anyMatch(validRate -> validRate.compareTo(vatRate) == 0);
        
        if (!isValid) {
            result.addError("vatRate", 
                String.format("Invalid Morocco VAT rate: %s. Valid rates are: 0%%, 7%%, 10%%, 14%%, 20%%", vatRate));
            logger.warn("Invalid VAT rate: {}", vatRate);
        }
        
        return result;
    }
    
    /**
     * Validate VAT rate (integer percentage)
     * 
     * @param vatRatePercent VAT rate percentage
     * @return ValidationResult with errors if invalid
     */
    public ValidationResult validateVATRate(int vatRatePercent) {
        return validateVATRate(new BigDecimal(vatRatePercent));
    }
    
    /**
     * Check for duplicate invoice number within business
     * 
     * @param invoiceNumber Invoice number to check
     * @param businessId Business ID
     * @param excludeInvoiceId Invoice ID to exclude from check (for updates)
     * @return ValidationResult with errors if duplicate found
     */
    public ValidationResult validateUniqueInvoiceNumber(
            String invoiceNumber, 
            UUID businessId, 
            UUID excludeInvoiceId) {
        
        ValidationResult result = new ValidationResult();
        
        if (invoiceNumber == null || invoiceNumber.isBlank()) {
            result.addError("invoiceNumber", "Invoice number is required");
            return result;
        }
        
        // Find invoice with this number
        Optional<InvoiceEntity> existingInvoice = invoiceRepository.findByBusinessIdAndInvoiceNumber(businessId, invoiceNumber);
        
        // Check if it exists and is not the same invoice we're updating
        if (existingInvoice.isPresent()) {
            boolean isDuplicate = excludeInvoiceId == null || !existingInvoice.get().getId().equals(excludeInvoiceId);
            
            if (isDuplicate) {
                result.addError("invoiceNumber", 
                    String.format("Invoice number '%s' already exists for this business", invoiceNumber));
                logger.warn("Duplicate invoice number detected: {} for business: {}", invoiceNumber, businessId);
            }
        }
        
        return result;
    }
    
    /**
     * Validate all Morocco compliance fields
     * 
     * @param ice ICE number
     * @param ifNumber IF number
     * @param rc RC number
     * @return Combined validation result
     */
    public ValidationResult validateMoroccoCompliance(String ice, String ifNumber, String rc) {
        ValidationResult result = new ValidationResult();
        
        result.merge(validateICE(ice));
        result.merge(validateIF(ifNumber));
        result.merge(validateRC(rc));
        
        return result;
    }
    
    /**
     * Get list of valid Morocco VAT rates
     * 
     * @return List of valid VAT rates
     */
    public List<BigDecimal> getValidVATRates() {
        return new ArrayList<>(VALID_VAT_RATES);
    }
    
    /**
     * Check if VAT rate is valid
     * 
     * @param vatRate VAT rate to check
     * @return true if valid
     */
    public boolean isValidVATRate(BigDecimal vatRate) {
        if (vatRate == null) {
            return false;
        }
        return VALID_VAT_RATES.stream()
                .anyMatch(validRate -> validRate.compareTo(vatRate) == 0);
    }
    
    /**
     * Validation Result class
     */
    public static class ValidationResult {
        private final List<ValidationError> errors = new ArrayList<>();
        
        public void addError(String field, String message) {
            errors.add(new ValidationError(field, message));
        }
        
        public void merge(ValidationResult other) {
            this.errors.addAll(other.errors);
        }
        
        public boolean isValid() {
            return errors.isEmpty();
        }
        
        public List<ValidationError> getErrors() {
            return new ArrayList<>(errors);
        }
        
        public boolean hasErrors() {
            return !errors.isEmpty();
        }
        
        public String getErrorMessage() {
            if (errors.isEmpty()) {
                return "";
            }
            StringBuilder sb = new StringBuilder();
            for (ValidationError error : errors) {
                if (sb.length() > 0) {
                    sb.append("; ");
                }
                sb.append(error.field).append(": ").append(error.message);
            }
            return sb.toString();
        }
        
        @Override
        public String toString() {
            return "ValidationResult{" +
                    "valid=" + isValid() +
                    ", errors=" + errors +
                    '}';
        }
    }
    
    /**
     * Validation Error class
     */
    public static class ValidationError {
        private final String field;
        private final String message;
        
        public ValidationError(String field, String message) {
            this.field = field;
            this.message = message;
        }
        
        public String getField() {
            return field;
        }
        
        public String getMessage() {
            return message;
        }
        
        @Override
        public String toString() {
            return field + ": " + message;
        }
    }
}

