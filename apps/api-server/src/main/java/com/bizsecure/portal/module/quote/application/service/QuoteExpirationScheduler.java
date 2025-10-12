package com.bizsecure.portal.module.quote.application.service;

import com.bizsecure.portal.module.quote.domain.entity.Quote;
import com.bizsecure.portal.module.quote.domain.entity.Quote.QuoteStatus;
import com.bizsecure.portal.module.quote.infrastructure.persistence.repository.QuoteRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;

/**
 * Quote Expiration Scheduler
 * Automatically expires quotes that have passed their validity date
 * 
 * Enterprise Features:
 * - Runs on schedule (configurable)
 * - Transactional processing
 * - Batch processing with error isolation
 * - Comprehensive logging
 * - Metrics tracking
 * 
 * Default schedule: Every hour at minute 0
 * Can be overridden in application.yml:
 *   quote.expiration.cron: "0 0 * * * *"
 * 
 * @author BizSecure Engineering Team
 * @version 1.0
 */
@Component
@RequiredArgsConstructor
@Slf4j
public class QuoteExpirationScheduler {
    
    private final QuoteRepository quoteRepository;
    private final QuoteStatusService quoteStatusService;
    
    /**
     * Check and expire quotes past their validity date
     * Runs hourly by default
     * 
     * Cron expression: "0 0 * * * *" = At minute 0 of every hour
     */
    @Scheduled(cron = "${quote.expiration.cron:0 0 * * * *}")
    @Transactional
    public void expireQuotes() {
        log.info("Starting quote expiration job");
        
        long startTime = System.currentTimeMillis();
        int processedCount = 0;
        int expiredCount = 0;
        int errorCount = 0;
        
        try {
            // Find all SENT quotes that are past their valid_until date
            List<Quote> expirableQuotes = findExpirableQuotes();
            
            log.info("Found {} quotes eligible for expiration", expirableQuotes.size());
            
            for (Quote quote : expirableQuotes) {
                try {
                    processedCount++;
                    
                    if (quoteStatusService.shouldAutoExpire(quote)) {
                        quoteStatusService.markAsExpired(quote);
                        quoteRepository.save(quote);
                        expiredCount++;
                        
                        log.info("Expired quote: {} (Quote Number: {}, Valid Until: {})",
                            quote.getId(), quote.getQuoteNumber(), quote.getValidUntil());
                    }
                    
                } catch (Exception e) {
                    errorCount++;
                    log.error("Failed to expire quote {}: {}", quote.getId(), e.getMessage(), e);
                    // Continue processing other quotes even if one fails
                }
            }
            
            long duration = System.currentTimeMillis() - startTime;
            
            log.info("Quote expiration job completed: processed={}, expired={}, errors={}, duration={}ms",
                processedCount, expiredCount, errorCount, duration);
            
            // Metrics tracking (if Micrometer is available)
            try {
                recordMetrics(processedCount, expiredCount, errorCount, duration);
            } catch (Exception e) {
                log.debug("Metrics recording failed (non-critical): {}", e.getMessage());
            }
            
        } catch (Exception e) {
            log.error("Quote expiration job failed: {}", e.getMessage(), e);
            throw e; // Re-throw to trigger Spring's error handling
        }
    }
    
    /**
     * Find quotes that are eligible for expiration
     * - Status must be SENT
     * - valid_until date must be in the past
     */
    private List<Quote> findExpirableQuotes() {
        LocalDate today = LocalDate.now();
        
        // Query for SENT quotes with validUntil < today
        return quoteRepository.findByStatusAndValidUntilBefore(QuoteStatus.SENT, today);
    }
    
    /**
     * Record metrics for monitoring
     * Integration point for Micrometer or custom metrics
     */
    private void recordMetrics(int processed, int expired, int errors, long duration) {
        // Future enhancement: Integrate with Micrometer
        // meterRegistry.counter("quote.expiration.processed").increment(processed);
        // meterRegistry.counter("quote.expiration.expired").increment(expired);
        // meterRegistry.counter("quote.expiration.errors").increment(errors);
        // meterRegistry.timer("quote.expiration.duration").record(duration, TimeUnit.MILLISECONDS);
        
        log.debug("Metrics recorded: processed={}, expired={}, errors={}, duration={}ms",
            processed, expired, errors, duration);
    }
    
    /**
     * Manual trigger for expiration (for testing or admin actions)
     * Can be called via admin API endpoint
     */
    public void triggerExpiration() {
        log.info("Manual quote expiration triggered");
        expireQuotes();
    }
    
    /**
     * Get count of quotes eligible for expiration (for monitoring)
     */
    public long getExpirableQuotesCount() {
        LocalDate today = LocalDate.now();
        return quoteRepository.countByStatusAndValidUntilBefore(QuoteStatus.SENT, today);
    }
}


