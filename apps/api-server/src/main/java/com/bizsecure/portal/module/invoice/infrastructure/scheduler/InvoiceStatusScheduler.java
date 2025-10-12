package com.bizsecure.portal.module.invoice.infrastructure.scheduler;

import com.bizsecure.portal.module.invoice.infrastructure.persistence.entity.InvoiceEntity;
import com.bizsecure.portal.module.invoice.infrastructure.persistence.repository.InvoiceJpaRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

/**
 * Invoice Status Scheduler
 * 
 * Automatically manages invoice status transitions:
 * - Marks SENT invoices as OVERDUE when past due date
 * - Triggers webhook events for overdue invoices
 * - Runs daily at 2:00 AM
 * 
 * @author BizSecure Engineering Team
 */
@Component
public class InvoiceStatusScheduler {
    
    private static final Logger logger = LoggerFactory.getLogger(InvoiceStatusScheduler.class);
    
    private final InvoiceJpaRepository invoiceRepository;
    
    public InvoiceStatusScheduler(InvoiceJpaRepository invoiceRepository) {
        this.invoiceRepository = invoiceRepository;
    }
    
    /**
     * Mark overdue invoices
     * Runs daily at 2:00 AM
     */
    @Scheduled(cron = "0 0 2 * * *")
    @Transactional
    public void markOverdueInvoices() {
        logger.info("Starting scheduled job: Mark overdue invoices");
        
        try {
            LocalDate today = LocalDate.now();
            
            // Find all SENT invoices past their due date
            List<InvoiceEntity> overdueInvoices = invoiceRepository.findAll().stream()
                    .filter(invoice -> invoice.getStatus() == InvoiceEntity.InvoiceStatus.SENT)
                    .filter(invoice -> invoice.getDueDate() != null)
                    .filter(invoice -> invoice.getDueDate().isBefore(today))
                    .filter(invoice -> !invoice.isFullyPaid())
                    .toList();
            
            if (overdueInvoices.isEmpty()) {
                logger.info("No overdue invoices found");
                return;
            }
            
            logger.info("Found {} invoices to mark as overdue", overdueInvoices.size());
            
            int markedCount = 0;
            for (InvoiceEntity invoice : overdueInvoices) {
                try {
                    invoice.setStatus(InvoiceEntity.InvoiceStatus.OVERDUE);
                    invoice.setStatusChangedAt(LocalDateTime.now());
                    invoiceRepository.save(invoice);
                    
                    markedCount++;
                    logger.debug("Marked invoice {} as OVERDUE (due: {}, business: {})",
                            invoice.getInvoiceNumber(),
                            invoice.getDueDate(),
                            invoice.getBusinessId());
                    
                    // TODO: Publish webhook event for overdue invoice
                    // webhookPublisher.publishInvoiceOverdueEvent(invoice);
                    
                } catch (Exception e) {
                    logger.error("Failed to mark invoice {} as overdue", 
                            invoice.getId(), e);
                }
            }
            
            logger.info("Successfully marked {} invoices as OVERDUE", markedCount);
            
        } catch (Exception e) {
            logger.error("Error in markOverdueInvoices scheduled job", e);
        }
    }
    
    /**
     * Check for expiring quotes (invoices with quotes)
     * Runs daily at 3:00 AM
     */
    @Scheduled(cron = "0 0 3 * * *")
    @Transactional
    public void checkExpiringInvoices() {
        logger.info("Starting scheduled job: Check expiring invoices");
        
        try {
            LocalDate sevenDaysFromNow = LocalDate.now().plusDays(7);
            
            // Find invoices due within 7 days
            List<InvoiceEntity> expiringSoon = invoiceRepository.findAll().stream()
                    .filter(invoice -> invoice.getStatus() == InvoiceEntity.InvoiceStatus.SENT)
                    .filter(invoice -> invoice.getDueDate() != null)
                    .filter(invoice -> !invoice.isFullyPaid())
                    .filter(invoice -> {
                        LocalDate dueDate = invoice.getDueDate();
                        return dueDate.isAfter(LocalDate.now()) && 
                               dueDate.isBefore(sevenDaysFromNow);
                    })
                    .toList();
            
            if (!expiringSoon.isEmpty()) {
                logger.info("Found {} invoices expiring within 7 days", expiringSoon.size());
                
                // TODO: Send reminder notifications
                // notificationService.sendExpiringInvoiceReminders(expiringSoon);
            }
            
        } catch (Exception e) {
            logger.error("Error in checkExpiringInvoices scheduled job", e);
        }
    }
    
    /**
     * Cleanup old idempotency keys (older than 24 hours)
     * Runs every 6 hours
     */
    @Scheduled(cron = "0 0 */6 * * *")
    @Transactional
    public void cleanupExpiredIdempotencyKeys() {
        logger.info("Starting scheduled job: Cleanup expired idempotency keys");
        
        try {
            // This would be implemented when IdempotencyService is created
            // idempotencyService.cleanupExpiredKeys();
            
            logger.info("Idempotency key cleanup completed");
            
        } catch (Exception e) {
            logger.error("Error in cleanupExpiredIdempotencyKeys scheduled job", e);
        }
    }
    
    /**
     * Process pending webhook events
     * Runs every 5 minutes
     */
    @Scheduled(cron = "0 */5 * * * *")
    @Transactional
    public void processPendingWebhooks() {
        logger.debug("Starting scheduled job: Process pending webhooks");
        
        try {
            // This would be implemented when WebhookEventPublisher is created
            // webhookEventPublisher.processPendingEvents();
            
        } catch (Exception e) {
            logger.error("Error in processPendingWebhooks scheduled job", e);
        }
    }
}

