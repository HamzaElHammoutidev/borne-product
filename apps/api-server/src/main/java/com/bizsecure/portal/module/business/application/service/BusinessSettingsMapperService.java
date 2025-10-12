package com.bizsecure.portal.module.business.application.service;

import com.bizsecure.portal.module.business.application.dto.BusinessSettingsResponse;
import com.bizsecure.portal.module.business.application.dto.UpdateBusinessSettingsRequest;
import com.bizsecure.portal.module.business.domain.entity.BusinessSettings;
import com.bizsecure.portal.module.business.infrastructure.persistence.entity.BusinessSettingsEntity;
import org.springframework.stereotype.Service;

/**
 * Business Settings Mapper Service
 * Handles conversion between Domain, Entity, and DTO layers
 */
@Service
public class BusinessSettingsMapperService {
    
    /**
     * Convert domain entity to response DTO
     */
    public BusinessSettingsResponse toResponse(BusinessSettings domain) {
        if (domain == null) {
            return null;
        }
        
        return BusinessSettingsResponse.builder()
                .id(domain.getId())
                .businessId(domain.getBusinessId())
                .defaultVatRate(domain.getDefaultVatRate())
                .defaultCurrency(domain.getDefaultCurrency())
                .secondaryCurrency(domain.getSecondaryCurrency())
                .quoteValidityDays(domain.getQuoteValidityDays())
                .invoicePaymentTerms(domain.getInvoicePaymentTerms())
                .invoiceDueDays(domain.getInvoiceDueDays())
                .emailSignature(domain.getEmailSignature())
                .footerText(domain.getFooterText())
                .emailFromName(domain.getEmailFromName())
                .emailFromAddress(domain.getEmailFromAddress())
                .invoiceLogoPosition(domain.getInvoiceLogoPosition())
                .invoiceTemplate(domain.getInvoiceTemplate())
                .showTaxBreakdown(domain.getShowTaxBreakdown())
                .showPaymentInstructions(domain.getShowPaymentInstructions())
                .paymentInstructions(domain.getPaymentInstructions())
                .enablePaymentReminders(domain.getEnablePaymentReminders())
                .reminderDaysBeforeDue(domain.getReminderDaysBeforeDue())
                .reminderDaysAfterDue(domain.getReminderDaysAfterDue())
                .enableOverdueNotifications(domain.getEnableOverdueNotifications())
                .enableLowStockAlerts(domain.getEnableLowStockAlerts())
                .stockAlertThreshold(domain.getStockAlertThreshold())
                .resetNumberingAnnually(domain.getResetNumberingAnnually())
                .useFiscalYear(domain.getUseFiscalYear())
                .enableMultiCurrency(domain.getEnableMultiCurrency())
                .enablePartialPayments(domain.getEnablePartialPayments())
                .enableRecurringInvoices(domain.getEnableRecurringInvoices())
                .enableExpenseTracking(domain.getEnableExpenseTracking())
                .enableTimeTracking(domain.getEnableTimeTracking())
                .dateFormat(domain.getDateFormat())
                .timeFormat(domain.getTimeFormat())
                .numberFormat(domain.getNumberFormat())
                .createdAt(domain.getCreatedAt())
                .updatedAt(domain.getUpdatedAt())
                .build();
    }
    
    /**
     * Convert JPA entity to domain entity
     */
    public BusinessSettings toDomain(BusinessSettingsEntity entity) {
        if (entity == null) {
            return null;
        }
        
        BusinessSettings domain = new BusinessSettings();
        domain.setId(entity.getId());
        domain.setBusinessId(entity.getBusinessId());
        domain.setDefaultVatRate(entity.getDefaultVatRate());
        domain.setDefaultCurrency(entity.getDefaultCurrency());
        domain.setSecondaryCurrency(entity.getSecondaryCurrency());
        domain.setQuoteValidityDays(entity.getQuoteValidityDays());
        domain.setInvoicePaymentTerms(entity.getInvoicePaymentTerms());
        domain.setInvoiceDueDays(entity.getInvoiceDueDays());
        domain.setEmailSignature(entity.getEmailSignature());
        domain.setFooterText(entity.getFooterText());
        domain.setEmailFromName(entity.getEmailFromName());
        domain.setEmailFromAddress(entity.getEmailFromAddress());
        domain.setInvoiceLogoPosition(entity.getInvoiceLogoPosition());
        domain.setInvoiceTemplate(entity.getInvoiceTemplate());
        domain.setShowTaxBreakdown(entity.getShowTaxBreakdown());
        domain.setShowPaymentInstructions(entity.getShowPaymentInstructions());
        domain.setPaymentInstructions(entity.getPaymentInstructions());
        domain.setEnablePaymentReminders(entity.getEnablePaymentReminders());
        domain.setReminderDaysBeforeDue(entity.getReminderDaysBeforeDue());
        domain.setReminderDaysAfterDue(entity.getReminderDaysAfterDue());
        domain.setEnableOverdueNotifications(entity.getEnableOverdueNotifications());
        domain.setEnableLowStockAlerts(entity.getEnableLowStockAlerts());
        domain.setStockAlertThreshold(entity.getStockAlertThreshold());
        domain.setResetNumberingAnnually(entity.getResetNumberingAnnually());
        domain.setUseFiscalYear(entity.getUseFiscalYear());
        domain.setEnableMultiCurrency(entity.getEnableMultiCurrency());
        domain.setEnablePartialPayments(entity.getEnablePartialPayments());
        domain.setEnableRecurringInvoices(entity.getEnableRecurringInvoices());
        domain.setEnableExpenseTracking(entity.getEnableExpenseTracking());
        domain.setEnableTimeTracking(entity.getEnableTimeTracking());
        domain.setDateFormat(entity.getDateFormat());
        domain.setTimeFormat(entity.getTimeFormat());
        domain.setNumberFormat(entity.getNumberFormat());
        domain.setCreatedAt(entity.getCreatedAt());
        domain.setUpdatedAt(entity.getUpdatedAt());
        
        return domain;
    }
    
    /**
     * Convert domain entity to JPA entity
     */
    public BusinessSettingsEntity toEntity(BusinessSettings domain) {
        if (domain == null) {
            return null;
        }
        
        BusinessSettingsEntity entity = new BusinessSettingsEntity();
        entity.setId(domain.getId());
        entity.setBusinessId(domain.getBusinessId());
        entity.setDefaultVatRate(domain.getDefaultVatRate());
        entity.setDefaultCurrency(domain.getDefaultCurrency());
        entity.setSecondaryCurrency(domain.getSecondaryCurrency());
        entity.setQuoteValidityDays(domain.getQuoteValidityDays());
        entity.setInvoicePaymentTerms(domain.getInvoicePaymentTerms());
        entity.setInvoiceDueDays(domain.getInvoiceDueDays());
        entity.setEmailSignature(domain.getEmailSignature());
        entity.setFooterText(domain.getFooterText());
        entity.setEmailFromName(domain.getEmailFromName());
        entity.setEmailFromAddress(domain.getEmailFromAddress());
        entity.setInvoiceLogoPosition(domain.getInvoiceLogoPosition());
        entity.setInvoiceTemplate(domain.getInvoiceTemplate());
        entity.setShowTaxBreakdown(domain.getShowTaxBreakdown());
        entity.setShowPaymentInstructions(domain.getShowPaymentInstructions());
        entity.setPaymentInstructions(domain.getPaymentInstructions());
        entity.setEnablePaymentReminders(domain.getEnablePaymentReminders());
        entity.setReminderDaysBeforeDue(domain.getReminderDaysBeforeDue());
        entity.setReminderDaysAfterDue(domain.getReminderDaysAfterDue());
        entity.setEnableOverdueNotifications(domain.getEnableOverdueNotifications());
        entity.setEnableLowStockAlerts(domain.getEnableLowStockAlerts());
        entity.setStockAlertThreshold(domain.getStockAlertThreshold());
        entity.setResetNumberingAnnually(domain.getResetNumberingAnnually());
        entity.setUseFiscalYear(domain.getUseFiscalYear());
        entity.setEnableMultiCurrency(domain.getEnableMultiCurrency());
        entity.setEnablePartialPayments(domain.getEnablePartialPayments());
        entity.setEnableRecurringInvoices(domain.getEnableRecurringInvoices());
        entity.setEnableExpenseTracking(domain.getEnableExpenseTracking());
        entity.setEnableTimeTracking(domain.getEnableTimeTracking());
        entity.setDateFormat(domain.getDateFormat());
        entity.setTimeFormat(domain.getTimeFormat());
        entity.setNumberFormat(domain.getNumberFormat());
        entity.setCreatedAt(domain.getCreatedAt());
        entity.setUpdatedAt(domain.getUpdatedAt());
        
        return entity;
    }
    
    /**
     * Apply update request to domain entity (partial update)
     * Only updates fields that are non-null in the request
     */
    public void applyUpdate(UpdateBusinessSettingsRequest request, BusinessSettings domain) {
        if (request == null || domain == null) {
            return;
        }
        
        // Tax and Currency
        if (request.getDefaultVatRate() != null || request.getDefaultCurrency() != null) {
            domain.updateTaxAndCurrency(
                    request.getDefaultVatRate() != null ? request.getDefaultVatRate() : domain.getDefaultVatRate(),
                    request.getDefaultCurrency() != null ? request.getDefaultCurrency() : domain.getDefaultCurrency(),
                    request.getSecondaryCurrency()
            );
        }
        
        // Document settings
        if (request.getQuoteValidityDays() != null || request.getInvoicePaymentTerms() != null) {
            domain.updateDocumentSettings(
                    request.getQuoteValidityDays() != null ? request.getQuoteValidityDays() : domain.getQuoteValidityDays(),
                    request.getInvoicePaymentTerms() != null ? request.getInvoicePaymentTerms() : domain.getInvoicePaymentTerms(),
                    request.getInvoiceDueDays()
            );
        }
        
        // Email settings
        if (request.getEmailSignature() != null || request.getFooterText() != null || 
            request.getEmailFromName() != null || request.getEmailFromAddress() != null) {
            domain.updateEmailSettings(
                    request.getEmailSignature(),
                    request.getFooterText(),
                    request.getEmailFromName(),
                    request.getEmailFromAddress()
            );
        }
        
        // Invoice customization
        if (request.getInvoiceLogoPosition() != null || request.getInvoiceTemplate() != null ||
            request.getShowTaxBreakdown() != null || request.getShowPaymentInstructions() != null) {
            domain.updateInvoiceCustomization(
                    request.getInvoiceLogoPosition(),
                    request.getInvoiceTemplate(),
                    request.getShowTaxBreakdown(),
                    request.getShowPaymentInstructions(),
                    request.getPaymentInstructions()
            );
        }
        
        // Notification settings
        if (request.getEnablePaymentReminders() != null || request.getReminderDaysBeforeDue() != null ||
            request.getReminderDaysAfterDue() != null || request.getEnableOverdueNotifications() != null ||
            request.getEnableLowStockAlerts() != null || request.getStockAlertThreshold() != null) {
            domain.updateNotificationSettings(
                    request.getEnablePaymentReminders(),
                    request.getReminderDaysBeforeDue(),
                    request.getReminderDaysAfterDue(),
                    request.getEnableOverdueNotifications(),
                    request.getEnableLowStockAlerts(),
                    request.getStockAlertThreshold()
            );
        }
        
        // Feature flags
        if (request.getEnableMultiCurrency() != null || request.getEnablePartialPayments() != null ||
            request.getEnableRecurringInvoices() != null || request.getEnableExpenseTracking() != null ||
            request.getEnableTimeTracking() != null) {
            domain.updateFeatureFlags(
                    request.getEnableMultiCurrency(),
                    request.getEnablePartialPayments(),
                    request.getEnableRecurringInvoices(),
                    request.getEnableExpenseTracking(),
                    request.getEnableTimeTracking()
            );
        }
        
        // Locale settings
        if (request.getDateFormat() != null || request.getTimeFormat() != null || request.getNumberFormat() != null) {
            domain.updateLocaleSettings(
                    request.getDateFormat(),
                    request.getTimeFormat(),
                    request.getNumberFormat()
            );
        }
    }
}

