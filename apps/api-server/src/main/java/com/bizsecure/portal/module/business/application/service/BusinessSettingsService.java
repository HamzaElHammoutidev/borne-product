package com.bizsecure.portal.module.business.application.service;

import com.bizsecure.portal.common.error.ResourceNotFoundException;
import com.bizsecure.portal.common.events.DomainEvent;
import com.bizsecure.portal.common.events.DomainEventPublisher;
import com.bizsecure.portal.common.metrics.BusinessMetricsService;
import com.bizsecure.portal.common.security.TenantContextHolder;
import com.bizsecure.portal.module.business.application.dto.BusinessSettingsResponse;
import com.bizsecure.portal.module.business.application.dto.UpdateBusinessSettingsRequest;
import com.bizsecure.portal.module.business.domain.entity.BusinessSettings;
import com.bizsecure.portal.module.business.domain.events.BusinessSettingsUpdatedEvent;
import com.bizsecure.portal.module.business.infrastructure.persistence.entity.BusinessSettingsEntity;
import com.bizsecure.portal.module.business.infrastructure.persistence.repository.BusinessSettingsJpaRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

/**
 * Business Settings Application Service
 * Orchestrates business settings operations with enterprise patterns
 */
@Service
@Slf4j
@RequiredArgsConstructor
public class BusinessSettingsService {
    
    private final BusinessSettingsJpaRepository repository;
    private final BusinessSettingsMapperService mapper;
    private final DomainEventPublisher eventPublisher;
    private final BusinessMetricsService metricsService;
    
    /**
     * Get business settings by business ID
     * Enforces tenant isolation
     * 
     * @param businessId The business ID
     * @return BusinessSettingsResponse
     * @throws ResourceNotFoundException if settings not found
     */
    @Transactional(readOnly = true)
    public BusinessSettingsResponse getSettings(UUID businessId) {
        log.debug("Fetching settings for business: {}", businessId);
        
        // Enforce tenant isolation
        TenantContextHolder.validateTenantAccess(businessId);
        
        BusinessSettingsEntity entity = repository.findByBusinessId(businessId)
                .orElseThrow(() -> {
                    log.warn("Settings not found for business: {}", businessId);
                    return new ResourceNotFoundException("BusinessSettings", businessId.toString());
                });
        
        BusinessSettings domain = mapper.toDomain(entity);
        BusinessSettingsResponse response = mapper.toResponse(domain);
        
        log.debug("Settings retrieved successfully for business: {}", businessId);
        return response;
    }
    
    /**
     * Get or create business settings
     * Idempotent - creates default settings if they don't exist
     * 
     * @param businessId The business ID
     * @return BusinessSettingsResponse
     */
    @Transactional
    public BusinessSettingsResponse getOrCreateSettings(UUID businessId) {
        log.debug("Get or create settings for business: {}", businessId);
        
        // Enforce tenant isolation
        TenantContextHolder.validateTenantAccess(businessId);
        
        BusinessSettingsEntity entity = repository.findByBusinessId(businessId)
                .orElseGet(() -> {
                    log.info("Creating default settings for business: {}", businessId);
                    BusinessSettings defaultSettings = new BusinessSettings(businessId);
                    BusinessSettingsEntity newEntity = mapper.toEntity(defaultSettings);
                    return repository.save(newEntity);
                });
        
        BusinessSettings domain = mapper.toDomain(entity);
        return mapper.toResponse(domain);
    }
    
    /**
     * Update business settings (partial update via PATCH semantics)
     * Uses domain validation and tenant isolation
     * 
     * @param businessId The business ID
     * @param request The update request (only non-null fields are updated)
     * @return Updated BusinessSettingsResponse
     * @throws ResourceNotFoundException if settings not found
     */
    @Transactional
    public BusinessSettingsResponse updateSettings(UUID businessId, UpdateBusinessSettingsRequest request) {
        log.info("Updating settings for business: {}", businessId);
        
        // Enforce tenant isolation
        TenantContextHolder.validateTenantAccess(businessId);
        
        // Fetch existing settings
        BusinessSettingsEntity entity = repository.findByBusinessId(businessId)
                .orElseThrow(() -> {
                    log.error("Cannot update settings - not found for business: {}", businessId);
                    return new ResourceNotFoundException("BusinessSettings", businessId.toString());
                });
        
        // Convert to domain for validation
        BusinessSettings domain = mapper.toDomain(entity);
        
        // Apply updates (domain validation happens here)
        try {
            mapper.applyUpdate(request, domain);
        } catch (IllegalArgumentException e) {
            log.warn("Validation error updating settings for business {}: {}", businessId, e.getMessage());
            throw e; // Will be caught by GlobalExceptionHandler
        }
        
        // Convert back to entity and save
        BusinessSettingsEntity updatedEntity = mapper.toEntity(domain);
        updatedEntity = repository.save(updatedEntity);
        
        // Convert to response
        BusinessSettings updatedDomain = mapper.toDomain(updatedEntity);
        BusinessSettingsResponse response = mapper.toResponse(updatedDomain);
        
        log.info("Settings updated successfully for business: {}", businessId);
        
        // Build changed fields map for events and metrics
        Map<String, Object> changedFields = buildChangedFieldsMap(request);
        
        // Track metrics
        metricsService.recordSettingsUpdated(businessId, changedFields.size());
        
        // Emit domain event - business.settings.updated
        DomainEvent event = BusinessSettingsUpdatedEvent.create(
                businessId,
                updatedEntity.getId(),
                changedFields
        );
        eventPublisher.publish(event);
        
        return response;
    }
    
    /**
     * Initialize default settings for a new business
     * Called during business creation
     * 
     * @param businessId The business ID
     * @return Created BusinessSettingsResponse
     */
    @Transactional
    public BusinessSettingsResponse initializeSettings(UUID businessId) {
        log.info("Initializing default settings for business: {}", businessId);
        
        // Check if settings already exist (idempotency)
        if (repository.existsByBusinessId(businessId)) {
            log.debug("Settings already exist for business: {}, returning existing", businessId);
            return getSettings(businessId);
        }
        
        // Create default settings
        BusinessSettings defaultSettings = new BusinessSettings(businessId);
        BusinessSettingsEntity entity = mapper.toEntity(defaultSettings);
        entity = repository.save(entity);
        
        BusinessSettings domain = mapper.toDomain(entity);
        BusinessSettingsResponse response = mapper.toResponse(domain);
        
        log.info("Default settings initialized for business: {}", businessId);
        
        // TODO: Emit domain event - business.settings.created
        
        return response;
    }
    
    /**
     * Delete business settings
     * Called during business deletion (cascade)
     * 
     * @param businessId The business ID
     */
    @Transactional
    public void deleteSettings(UUID businessId) {
        log.info("Deleting settings for business: {}", businessId);
        
        // Enforce tenant isolation
        TenantContextHolder.validateTenantAccess(businessId);
        
        if (repository.existsByBusinessId(businessId)) {
            repository.deleteByBusinessId(businessId);
            log.info("Settings deleted for business: {}", businessId);
        } else {
            log.debug("No settings to delete for business: {}", businessId);
        }
    }
    
    /**
     * Check if settings exist for a business
     * 
     * @param businessId The business ID
     * @return true if settings exist
     */
    @Transactional(readOnly = true)
    public boolean settingsExist(UUID businessId) {
        return repository.existsByBusinessId(businessId);
    }
    
    /**
     * Calculate VAT amount based on business settings
     * Utility method for other services
     * 
     * @param businessId The business ID
     * @param amountExcludingVat The amount without VAT
     * @return VAT amount
     */
    @Transactional(readOnly = true)
    public Double calculateVat(UUID businessId, Double amountExcludingVat) {
        BusinessSettingsEntity entity = repository.findByBusinessId(businessId)
                .orElseThrow(() -> new ResourceNotFoundException("BusinessSettings", businessId.toString()));
        
        BusinessSettings domain = mapper.toDomain(entity);
        return domain.calculateVatAmount(amountExcludingVat);
    }
    
    /**
     * Get default currency for a business
     * Utility method for other services
     * 
     * @param businessId The business ID
     * @return Currency code (e.g., "MAD")
     */
    @Transactional(readOnly = true)
    public String getDefaultCurrency(UUID businessId) {
        BusinessSettingsEntity entity = repository.findByBusinessId(businessId)
                .orElseThrow(() -> new ResourceNotFoundException("BusinessSettings", businessId.toString()));
        
        return entity.getDefaultCurrency();
    }
    
    /**
     * Get quote validity days for a business
     * Utility method for quote generation
     * 
     * @param businessId The business ID
     * @return Number of days
     */
    @Transactional(readOnly = true)
    public Integer getQuoteValidityDays(UUID businessId) {
        BusinessSettingsEntity entity = repository.findByBusinessId(businessId)
                .orElseThrow(() -> new ResourceNotFoundException("BusinessSettings", businessId.toString()));
        
        return entity.getQuoteValidityDays();
    }
    
    /**
     * Get invoice payment terms for a business
     * Utility method for invoice generation
     * 
     * @param businessId The business ID
     * @return Number of days
     */
    @Transactional(readOnly = true)
    public Integer getInvoicePaymentTerms(UUID businessId) {
        BusinessSettingsEntity entity = repository.findByBusinessId(businessId)
                .orElseThrow(() -> new ResourceNotFoundException("BusinessSettings", businessId.toString()));
        
        return entity.getInvoicePaymentTerms();
    }
    
    /**
     * Build map of changed fields from update request
     * Used for domain event payload
     */
    private Map<String, Object> buildChangedFieldsMap(UpdateBusinessSettingsRequest request) {
        Map<String, Object> changes = new HashMap<>();
        
        if (request.getDefaultVatRate() != null) changes.put("default_vat_rate", request.getDefaultVatRate());
        if (request.getDefaultCurrency() != null) changes.put("default_currency", request.getDefaultCurrency());
        if (request.getSecondaryCurrency() != null) changes.put("secondary_currency", request.getSecondaryCurrency());
        if (request.getQuoteValidityDays() != null) changes.put("quote_validity_days", request.getQuoteValidityDays());
        if (request.getInvoicePaymentTerms() != null) changes.put("invoice_payment_terms", request.getInvoicePaymentTerms());
        if (request.getInvoiceDueDays() != null) changes.put("invoice_due_days", request.getInvoiceDueDays());
        if (request.getEmailSignature() != null) changes.put("email_signature", request.getEmailSignature());
        if (request.getFooterText() != null) changes.put("footer_text", request.getFooterText());
        if (request.getEmailFromName() != null) changes.put("email_from_name", request.getEmailFromName());
        if (request.getEmailFromAddress() != null) changes.put("email_from_address", request.getEmailFromAddress());
        if (request.getInvoiceLogoPosition() != null) changes.put("invoice_logo_position", request.getInvoiceLogoPosition());
        if (request.getInvoiceTemplate() != null) changes.put("invoice_template", request.getInvoiceTemplate());
        if (request.getShowTaxBreakdown() != null) changes.put("show_tax_breakdown", request.getShowTaxBreakdown());
        if (request.getShowPaymentInstructions() != null) changes.put("show_payment_instructions", request.getShowPaymentInstructions());
        if (request.getPaymentInstructions() != null) changes.put("payment_instructions", request.getPaymentInstructions());
        if (request.getEnablePaymentReminders() != null) changes.put("enable_payment_reminders", request.getEnablePaymentReminders());
        if (request.getReminderDaysBeforeDue() != null) changes.put("reminder_days_before_due", request.getReminderDaysBeforeDue());
        if (request.getReminderDaysAfterDue() != null) changes.put("reminder_days_after_due", request.getReminderDaysAfterDue());
        if (request.getEnableOverdueNotifications() != null) changes.put("enable_overdue_notifications", request.getEnableOverdueNotifications());
        if (request.getEnableLowStockAlerts() != null) changes.put("enable_low_stock_alerts", request.getEnableLowStockAlerts());
        if (request.getStockAlertThreshold() != null) changes.put("stock_alert_threshold", request.getStockAlertThreshold());
        if (request.getResetNumberingAnnually() != null) changes.put("reset_numbering_annually", request.getResetNumberingAnnually());
        if (request.getUseFiscalYear() != null) changes.put("use_fiscal_year", request.getUseFiscalYear());
        if (request.getEnableMultiCurrency() != null) changes.put("enable_multi_currency", request.getEnableMultiCurrency());
        if (request.getEnablePartialPayments() != null) changes.put("enable_partial_payments", request.getEnablePartialPayments());
        if (request.getEnableRecurringInvoices() != null) changes.put("enable_recurring_invoices", request.getEnableRecurringInvoices());
        if (request.getEnableExpenseTracking() != null) changes.put("enable_expense_tracking", request.getEnableExpenseTracking());
        if (request.getEnableTimeTracking() != null) changes.put("enable_time_tracking", request.getEnableTimeTracking());
        if (request.getDateFormat() != null) changes.put("date_format", request.getDateFormat());
        if (request.getTimeFormat() != null) changes.put("time_format", request.getTimeFormat());
        if (request.getNumberFormat() != null) changes.put("number_format", request.getNumberFormat());
        
        return changes;
    }
}

