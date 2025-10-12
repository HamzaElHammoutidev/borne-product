package com.bizsecure.portal.module.client.application.service;

import com.bizsecure.portal.module.client.domain.entity.Client;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;

/**
 * Client Scoring Service
 * 
 * Calculates client scores based on business value metrics:
 * - Payment history and reliability
 * - Total invoice volume
 * - Outstanding balance vs credit limit
 * - Recency of activity (last invoice date)
 * - Client tenure (how long they've been a client)
 * 
 * Score Range: 0-100
 * - 0-30: Low value / risky clients
 * - 31-60: Medium value clients
 * - 61-85: High value clients
 * - 86-100: VIP / Strategic clients
 * 
 * @author BizSecure Engineering Team
 */
@Service
@Slf4j
public class ClientScoringService {
    
    // Scoring weights (total = 100)
    private static final double WEIGHT_PAYMENT_RELIABILITY = 30.0; // On-time payments
    private static final double WEIGHT_INVOICE_VOLUME = 25.0;      // Total revenue
    private static final double WEIGHT_RECENCY = 20.0;             // Recent activity
    private static final double WEIGHT_TENURE = 15.0;              // How long a client
    private static final double WEIGHT_CREDIT_USAGE = 10.0;        // Credit utilization
    
    /**
     * Calculate comprehensive client score (0-100)
     * 
     * @param client Client to score
     * @return Score between 0 and 100
     */
    public int calculateClientScore(Client client) {
        double score = 0.0;
        
        try {
            // Component 1: Payment Reliability (30 points)
            score += calculatePaymentReliabilityScore(client) * WEIGHT_PAYMENT_RELIABILITY / 100.0;
            
            // Component 2: Invoice Volume (25 points)
            score += calculateInvoiceVolumeScore(client) * WEIGHT_INVOICE_VOLUME / 100.0;
            
            // Component 3: Recency (20 points)
            score += calculateRecencyScore(client) * WEIGHT_RECENCY / 100.0;
            
            // Component 4: Tenure (15 points)
            score += calculateTenureScore(client) * WEIGHT_TENURE / 100.0;
            
            // Component 5: Credit Usage (10 points)
            score += calculateCreditUsageScore(client) * WEIGHT_CREDIT_USAGE / 100.0;
            
            // Cap at 100
            return Math.min(100, (int) Math.round(score));
            
        } catch (Exception e) {
            log.error("Error calculating client score for client: {}", client.getId(), e);
            return 50; // Default middle score on error
        }
    }
    
    /**
     * Calculate payment reliability score (0-100)
     * Based on paid vs invoiced ratio
     */
    private double calculatePaymentReliabilityScore(Client client) {
        BigDecimal totalInvoiced = client.getTotalInvoiced();
        BigDecimal totalPaid = client.getTotalPaid();
        
        if (totalInvoiced == null || totalInvoiced.compareTo(BigDecimal.ZERO) == 0) {
            return 50.0; // Neutral score for new clients
        }
        
        // Payment ratio: totalPaid / totalInvoiced
        BigDecimal paymentRatio = totalPaid.divide(totalInvoiced, 4, RoundingMode.HALF_UP);
        
        // Convert to 0-100 scale
        // 100% paid = 100 points
        // 90% paid = 90 points
        // 80% paid = 80 points, etc.
        double score = paymentRatio.multiply(BigDecimal.valueOf(100)).doubleValue();
        
        // Penalty for outstanding balance > 30 days
        if (client.hasOutstandingBalance()) {
            score = score * 0.9; // 10% penalty
        }
        
        return Math.max(0, Math.min(100, score));
    }
    
    /**
     * Calculate invoice volume score (0-100)
     * Based on total revenue generated
     */
    private double calculateInvoiceVolumeScore(Client client) {
        BigDecimal totalInvoiced = client.getTotalInvoiced();
        
        if (totalInvoiced == null || totalInvoiced.compareTo(BigDecimal.ZERO) == 0) {
            return 0.0; // New clients
        }
        
        // Logarithmic scale: $10K = 50 pts, $100K = 75 pts, $1M = 100 pts
        double logVolume = Math.log10(totalInvoiced.doubleValue() + 1);
        double score = Math.min(100, logVolume * 20); // Scale factor
        
        return Math.max(0, score);
    }
    
    /**
     * Calculate recency score (0-100)
     * Based on how recently the client was active
     */
    private double calculateRecencyScore(Client client) {
        LocalDate lastInvoice = client.getLastInvoiceDate();
        
        if (lastInvoice == null) {
            return 0.0; // Never invoiced
        }
        
        long daysSinceLastInvoice = ChronoUnit.DAYS.between(lastInvoice, LocalDate.now());
        
        // Scoring:
        // 0-30 days = 100 points
        // 31-60 days = 80 points
        // 61-90 days = 60 points
        // 91-180 days = 40 points
        // 181-365 days = 20 points
        // >365 days = 0 points
        
        if (daysSinceLastInvoice <= 30) {
            return 100.0;
        } else if (daysSinceLastInvoice <= 60) {
            return 80.0;
        } else if (daysSinceLastInvoice <= 90) {
            return 60.0;
        } else if (daysSinceLastInvoice <= 180) {
            return 40.0;
        } else if (daysSinceLastInvoice <= 365) {
            return 20.0;
        } else {
            return 0.0;
        }
    }
    
    /**
     * Calculate tenure score (0-100)
     * Based on how long they've been a client
     */
    private double calculateTenureScore(Client client) {
        if (client.getCreatedAt() == null) {
            return 0.0;
        }
        
        long daysSinceCreation = ChronoUnit.DAYS.between(
                client.getCreatedAt().toLocalDate(), 
                LocalDate.now()
        );
        
        // Scoring:
        // 0-30 days = 20 points (new client)
        // 31-90 days = 40 points
        // 91-180 days = 60 points
        // 181-365 days = 80 points
        // >365 days = 100 points (loyal customer)
        
        if (daysSinceCreation <= 30) {
            return 20.0;
        } else if (daysSinceCreation <= 90) {
            return 40.0;
        } else if (daysSinceCreation <= 180) {
            return 60.0;
        } else if (daysSinceCreation <= 365) {
            return 80.0;
        } else {
            return 100.0;
        }
    }
    
    /**
     * Calculate credit usage score (0-100)
     * Based on outstanding balance vs credit limit
     */
    private double calculateCreditUsageScore(Client client) {
        BigDecimal creditLimit = client.getCreditLimit();
        BigDecimal outstanding = client.getOutstandingBalance();
        
        if (creditLimit == null || creditLimit.compareTo(BigDecimal.ZERO) == 0) {
            return 100.0; // No credit = no risk
        }
        
        if (outstanding == null || outstanding.compareTo(BigDecimal.ZERO) == 0) {
            return 100.0; // No outstanding = perfect
        }
        
        // Credit utilization ratio
        BigDecimal utilizationRatio = outstanding.divide(creditLimit, 4, RoundingMode.HALF_UP);
        
        // Scoring (inverse):
        // 0-25% utilization = 100 points
        // 26-50% = 80 points
        // 51-75% = 60 points
        // 76-90% = 40 points
        // 91-100% = 20 points
        // >100% = 0 points (over limit!)
        
        double utilization = utilizationRatio.doubleValue();
        
        if (utilization <= 0.25) {
            return 100.0;
        } else if (utilization <= 0.50) {
            return 80.0;
        } else if (utilization <= 0.75) {
            return 60.0;
        } else if (utilization <= 0.90) {
            return 40.0;
        } else if (utilization <= 1.00) {
            return 20.0;
        } else {
            return 0.0; // Over credit limit
        }
    }
    
    /**
     * Get score category/tier
     * 
     * @param score Numeric score (0-100)
     * @return Category: PLATINUM, GOLD, SILVER, BRONZE, INACTIVE
     */
    public String getScoreCategory(int score) {
        if (score >= 86) {
            return "PLATINUM"; // VIP / Strategic
        } else if (score >= 61) {
            return "GOLD";     // High value
        } else if (score >= 31) {
            return "SILVER";   // Medium value
        } else if (score >= 1) {
            return "BRONZE";   // Low value / New
        } else {
            return "INACTIVE"; // No activity
        }
    }
    
    /**
     * Determine if client qualifies for VIP status
     * 
     * Criteria:
     * - Score >= 80
     * - Total invoiced >= $50K
     * - Active in last 60 days
     */
    public boolean isVipClient(Client client) {
        int score = calculateClientScore(client);
        BigDecimal totalInvoiced = client.getTotalInvoiced();
        LocalDate lastInvoice = client.getLastInvoiceDate();
        
        if (score < 80) {
            return false;
        }
        
        if (totalInvoiced == null || totalInvoiced.compareTo(new BigDecimal("50000")) < 0) {
            return false;
        }
        
        if (lastInvoice == null) {
            return false;
        }
        
        long daysSinceLastInvoice = ChronoUnit.DAYS.between(lastInvoice, LocalDate.now());
        if (daysSinceLastInvoice > 60) {
            return false;
        }
        
        return true;
    }
}

