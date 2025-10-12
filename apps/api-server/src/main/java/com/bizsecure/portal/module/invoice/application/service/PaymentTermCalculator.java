package com.bizsecure.portal.module.invoice.application.service;

import com.bizsecure.portal.module.client.infrastructure.persistence.entity.ClientEntity;
import com.bizsecure.portal.module.client.infrastructure.persistence.repository.ClientJpaRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.util.Optional;
import java.util.UUID;

/**
 * Payment Term Calculator Service
 * 
 * Calculates payment terms and due dates based on:
 * - Client-specific payment terms
 * - Morocco business standards (60 days B2B default)
 * - Custom overrides
 * 
 * Morocco Context:
 * - Standard B2B payment terms: 60 days (as per Moroccan commercial law)
 * - B2C payment terms: typically 30 days or immediate
 * - Government clients: may have extended terms (90+ days)
 * 
 * @author BizSecure Engineering Team
 */
@Service
public class PaymentTermCalculator {
    
    private static final Logger logger = LoggerFactory.getLogger(PaymentTermCalculator.class);
    
    // Morocco payment term standards
    private static final int DEFAULT_B2B_DAYS = 60;
    private static final int DEFAULT_B2C_DAYS = 30;
    private static final int DEFAULT_GOVERNMENT_DAYS = 90;
    private static final int DEFAULT_IMMEDIATE_DAYS = 0;
    
    // Standard payment term codes
    public static final String NET_30 = "NET30";
    public static final String NET_60 = "NET60";
    public static final String NET_90 = "NET90";
    public static final String IMMEDIATE = "IMMEDIATE";
    public static final String DUE_ON_RECEIPT = "DUE ON RECEIPT";
    
    private final ClientJpaRepository clientRepository;
    
    public PaymentTermCalculator(ClientJpaRepository clientRepository) {
        this.clientRepository = clientRepository;
    }
    
    /**
     * Calculate due date based on client settings
     * 
     * @param clientId Client UUID
     * @param issueDate Invoice issue date
     * @return Calculated due date
     */
    public LocalDate calculateDueDate(UUID clientId, LocalDate issueDate) {
        int paymentTermDays = getPaymentTermDaysForClient(clientId);
        return issueDate.plusDays(paymentTermDays);
    }
    
    /**
     * Calculate due date with custom payment term days
     * 
     * @param issueDate Invoice issue date
     * @param paymentTermDays Number of days until due
     * @return Calculated due date
     */
    public LocalDate calculateDueDate(LocalDate issueDate, int paymentTermDays) {
        if (paymentTermDays < 0) {
            logger.warn("Invalid payment term days: {}. Using default.", paymentTermDays);
            paymentTermDays = DEFAULT_B2B_DAYS;
        }
        return issueDate.plusDays(paymentTermDays);
    }
    
    /**
     * Get payment term days for a client
     * 
     * @param clientId Client UUID
     * @return Number of days for payment term
     */
    public int getPaymentTermDaysForClient(UUID clientId) {
        try {
            Optional<ClientEntity> clientOpt = clientRepository.findById(clientId);
            if (clientOpt.isPresent()) {
                ClientEntity client = clientOpt.get();
                
                // Use client-specific payment terms if available
                if (client.getPaymentTerms() != null && client.getPaymentTerms() > 0) {
                    logger.debug("Using client-specific payment terms: {} days", client.getPaymentTerms());
                    return client.getPaymentTerms();
                }
                
                // Determine based on client type
                return getDefaultPaymentTermsForClientType(client.getClientType());
            }
        } catch (Exception e) {
            logger.error("Error fetching client payment terms for clientId: {}", clientId, e);
        }
        
        // Default to B2B standard
        logger.debug("Using default B2B payment terms: {} days", DEFAULT_B2B_DAYS);
        return DEFAULT_B2B_DAYS;
    }
    
    /**
     * Get default payment terms based on client type
     * 
     * @param clientType Client type (INDIVIDUAL, COMPANY, GOVERNMENT, etc.)
     * @return Default payment term days
     */
    private int getDefaultPaymentTermsForClientType(String clientType) {
        if (clientType == null) {
            return DEFAULT_B2B_DAYS;
        }
        
        return switch (clientType.toUpperCase()) {
            case "INDIVIDUAL" -> DEFAULT_B2C_DAYS; // 30 days for individuals
            case "COMPANY" -> DEFAULT_B2B_DAYS;    // 60 days for companies (Morocco standard)
            case "GOVERNMENT", "NGO" -> DEFAULT_GOVERNMENT_DAYS; // 90 days for government/NGO
            default -> DEFAULT_B2B_DAYS;
        };
    }
    
    /**
     * Get payment term text from days
     * 
     * @param paymentTermDays Number of days
     * @return Payment term text (e.g., "NET30", "NET60")
     */
    public String getPaymentTermText(int paymentTermDays) {
        if (paymentTermDays == 0) {
            return IMMEDIATE;
        }
        return "NET" + paymentTermDays;
    }
    
    /**
     * Parse payment term text to days
     * 
     * @param paymentTermText Payment term text (e.g., "NET30", "NET 60")
     * @return Number of days, or default if invalid
     */
    public int parsePaymentTermText(String paymentTermText) {
        if (paymentTermText == null || paymentTermText.isBlank()) {
            return DEFAULT_B2B_DAYS;
        }
        
        String normalized = paymentTermText.toUpperCase().replaceAll("\\s+", "");
        
        if (normalized.equals(IMMEDIATE) || normalized.equals("DUEONRECEIPT")) {
            return 0;
        }
        
        // Parse NETxx format
        if (normalized.startsWith("NET")) {
            try {
                String daysStr = normalized.substring(3);
                return Integer.parseInt(daysStr);
            } catch (NumberFormatException e) {
                logger.warn("Could not parse payment term: {}", paymentTermText);
            }
        }
        
        // Try parsing as plain number
        try {
            return Integer.parseInt(normalized);
        } catch (NumberFormatException e) {
            logger.warn("Invalid payment term format: {}. Using default.", paymentTermText);
            return DEFAULT_B2B_DAYS;
        }
    }
    
    /**
     * Validate payment term days
     * 
     * @param days Payment term days
     * @return true if valid (0-365 days)
     */
    public boolean isValidPaymentTermDays(int days) {
        return days >= 0 && days <= 365;
    }
    
    /**
     * Get suggested payment terms for client type
     * 
     * @param clientType Client type
     * @return Array of suggested payment term days
     */
    public int[] getSuggestedPaymentTerms(String clientType) {
        if ("INDIVIDUAL".equalsIgnoreCase(clientType)) {
            return new int[]{0, 7, 15, 30};
        } else if ("GOVERNMENT".equalsIgnoreCase(clientType) || "NGO".equalsIgnoreCase(clientType)) {
            return new int[]{60, 90, 120};
        } else {
            // Company / B2B
            return new int[]{15, 30, 45, 60, 90};
        }
    }
}

