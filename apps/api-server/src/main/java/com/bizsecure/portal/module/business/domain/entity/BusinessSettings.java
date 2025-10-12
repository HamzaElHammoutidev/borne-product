package com.bizsecure.portal.module.business.domain.entity;

import java.time.LocalDateTime;
import java.util.UUID;

/**
 * BusinessSettings Domain Entity
 * Represents configurable business settings with enterprise-level validation
 */
public class BusinessSettings {
    
    private UUID id;
    private UUID businessId;
    
    // Tax and Currency
    private Integer defaultVatRate; // 0-100 (stored as integer, represents percentage)
    private String defaultCurrency; // ISO 4217 code (e.g., MAD, EUR, USD)
    private String secondaryCurrency;
    
    // Document Configuration
    private Integer quoteValidityDays;
    private Integer invoicePaymentTerms;
    private Integer invoiceDueDays;
    
    // Email and Communication
    private String emailSignature;
    private String footerText;
    private String emailFromName;
    private String emailFromAddress;
    
    // Invoice Customization
    private String invoiceLogoPosition; // top-left, top-center, top-right
    private String invoiceTemplate; // standard, modern, classic, minimal
    private Boolean showTaxBreakdown;
    private Boolean showPaymentInstructions;
    private String paymentInstructions;
    
    // Notification Settings
    private Boolean enablePaymentReminders;
    private Integer reminderDaysBeforeDue;
    private Integer[] reminderDaysAfterDue;
    private Boolean enableOverdueNotifications;
    private Boolean enableLowStockAlerts;
    private Integer stockAlertThreshold;
    
    // Numbering Preferences
    private Boolean resetNumberingAnnually;
    private Boolean useFiscalYear;
    
    // Feature Flags
    private Boolean enableMultiCurrency;
    private Boolean enablePartialPayments;
    private Boolean enableRecurringInvoices;
    private Boolean enableExpenseTracking;
    private Boolean enableTimeTracking;
    
    // Locale and Format
    private String dateFormat; // dd/MM/yyyy, MM/dd/yyyy, yyyy-MM-dd
    private String timeFormat; // HH:mm, hh:mm a
    private String numberFormat; // #,##0.00, #.##0,00
    
    // Audit
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    
    // Constructor
    public BusinessSettings() {}
    
    public BusinessSettings(UUID businessId) {
        this.id = UUID.randomUUID();
        this.businessId = businessId;
        this.createdAt = LocalDateTime.now();
        this.updatedAt = LocalDateTime.now();
        
        // Set Morocco-specific defaults
        this.defaultVatRate = 20;
        this.defaultCurrency = "MAD";
        this.quoteValidityDays = 30;
        this.invoicePaymentTerms = 30;
        this.invoiceLogoPosition = "top-left";
        this.invoiceTemplate = "standard";
        this.showTaxBreakdown = true;
        this.showPaymentInstructions = true;
        this.enablePaymentReminders = true;
        this.reminderDaysBeforeDue = 3;
        this.reminderDaysAfterDue = new Integer[]{1, 7, 15, 30};
        this.enableOverdueNotifications = true;
        this.enableLowStockAlerts = true;
        this.stockAlertThreshold = 10;
        this.resetNumberingAnnually = true;
        this.useFiscalYear = false;
        this.enableMultiCurrency = false;
        this.enablePartialPayments = true;
        this.enableRecurringInvoices = false;
        this.enableExpenseTracking = false;
        this.enableTimeTracking = false;
        this.dateFormat = "dd/MM/yyyy";
        this.timeFormat = "HH:mm";
        this.numberFormat = "#,##0.00";
    }
    
    // ===================== Business Methods =====================
    
    /**
     * Update tax and currency settings
     */
    public void updateTaxAndCurrency(Integer vatRate, String currency, String secondaryCurrency) {
        validateVatRate(vatRate);
        validateCurrency(currency);
        
        this.defaultVatRate = vatRate;
        this.defaultCurrency = currency;
        this.secondaryCurrency = secondaryCurrency;
        this.updatedAt = LocalDateTime.now();
    }
    
    /**
     * Update document settings
     */
    public void updateDocumentSettings(Integer quoteValidity, Integer paymentTerms, Integer dueDays) {
        validateQuoteValidity(quoteValidity);
        validatePaymentTerms(paymentTerms);
        
        this.quoteValidityDays = quoteValidity;
        this.invoicePaymentTerms = paymentTerms;
        this.invoiceDueDays = dueDays;
        this.updatedAt = LocalDateTime.now();
    }
    
    /**
     * Update email settings
     */
    public void updateEmailSettings(String signature, String footer, String fromName, String fromAddress) {
        this.emailSignature = signature;
        this.footerText = footer;
        this.emailFromName = fromName;
        this.emailFromAddress = fromAddress;
        this.updatedAt = LocalDateTime.now();
    }
    
    /**
     * Update invoice customization
     */
    public void updateInvoiceCustomization(String logoPosition, String template, 
                                           Boolean showTax, Boolean showPayment, String instructions) {
        validateLogoPosition(logoPosition);
        validateTemplate(template);
        
        this.invoiceLogoPosition = logoPosition;
        this.invoiceTemplate = template;
        this.showTaxBreakdown = showTax;
        this.showPaymentInstructions = showPayment;
        this.paymentInstructions = instructions;
        this.updatedAt = LocalDateTime.now();
    }
    
    /**
     * Update notification settings
     */
    public void updateNotificationSettings(Boolean paymentReminders, Integer beforeDue, 
                                           Integer[] afterDue, Boolean overdue, 
                                           Boolean lowStock, Integer stockThreshold) {
        if (beforeDue != null && beforeDue < 0) {
            throw new IllegalArgumentException("Reminder days before due cannot be negative");
        }
        
        if (stockThreshold != null && stockThreshold < 0) {
            throw new IllegalArgumentException("Stock alert threshold cannot be negative");
        }
        
        this.enablePaymentReminders = paymentReminders;
        this.reminderDaysBeforeDue = beforeDue;
        this.reminderDaysAfterDue = afterDue;
        this.enableOverdueNotifications = overdue;
        this.enableLowStockAlerts = lowStock;
        this.stockAlertThreshold = stockThreshold;
        this.updatedAt = LocalDateTime.now();
    }
    
    /**
     * Update feature flags
     */
    public void updateFeatureFlags(Boolean multiCurrency, Boolean partialPayments, 
                                   Boolean recurring, Boolean expenses, Boolean time) {
        this.enableMultiCurrency = multiCurrency;
        this.enablePartialPayments = partialPayments;
        this.enableRecurringInvoices = recurring;
        this.enableExpenseTracking = expenses;
        this.enableTimeTracking = time;
        this.updatedAt = LocalDateTime.now();
    }
    
    /**
     * Update locale and format settings
     */
    public void updateLocaleSettings(String dateFormat, String timeFormat, String numberFormat) {
        this.dateFormat = dateFormat;
        this.timeFormat = timeFormat;
        this.numberFormat = numberFormat;
        this.updatedAt = LocalDateTime.now();
    }
    
    /**
     * Calculate VAT amount from total
     */
    public Double calculateVatAmount(Double amountExcludingVat) {
        if (amountExcludingVat == null || defaultVatRate == null) {
            return 0.0;
        }
        return amountExcludingVat * (defaultVatRate / 100.0);
    }
    
    /**
     * Calculate amount including VAT
     */
    public Double calculateAmountIncludingVat(Double amountExcludingVat) {
        if (amountExcludingVat == null) {
            return 0.0;
        }
        return amountExcludingVat + calculateVatAmount(amountExcludingVat);
    }
    
    // ===================== Validation Methods =====================
    
    private void validateVatRate(Integer rate) {
        if (rate == null) {
            throw new IllegalArgumentException("VAT rate cannot be null");
        }
        if (rate < 0 || rate > 100) {
            throw new IllegalArgumentException("VAT rate must be between 0 and 100");
        }
    }
    
    private void validateCurrency(String currency) {
        if (currency == null || currency.trim().isEmpty()) {
            throw new IllegalArgumentException("Currency cannot be empty");
        }
        if (currency.length() != 3) {
            throw new IllegalArgumentException("Currency must be a 3-letter ISO 4217 code");
        }
    }
    
    private void validateQuoteValidity(Integer days) {
        if (days == null) {
            throw new IllegalArgumentException("Quote validity days cannot be null");
        }
        if (days < 1) {
            throw new IllegalArgumentException("Quote validity must be at least 1 day");
        }
    }
    
    private void validatePaymentTerms(Integer days) {
        if (days == null) {
            throw new IllegalArgumentException("Payment terms cannot be null");
        }
        if (days < 1) {
            throw new IllegalArgumentException("Payment terms must be at least 1 day");
        }
    }
    
    private void validateLogoPosition(String position) {
        if (position == null) return;
        String[] valid = {"top-left", "top-center", "top-right"};
        for (String v : valid) {
            if (v.equals(position)) return;
        }
        throw new IllegalArgumentException("Invalid logo position: " + position);
    }
    
    private void validateTemplate(String template) {
        if (template == null) return;
        String[] valid = {"standard", "modern", "classic", "minimal"};
        for (String v : valid) {
            if (v.equals(template)) return;
        }
        throw new IllegalArgumentException("Invalid template: " + template);
    }
    
    // ===================== Getters and Setters =====================
    
    public UUID getId() {
        return id;
    }
    
    public void setId(UUID id) {
        this.id = id;
    }
    
    public UUID getBusinessId() {
        return businessId;
    }
    
    public void setBusinessId(UUID businessId) {
        this.businessId = businessId;
    }
    
    public Integer getDefaultVatRate() {
        return defaultVatRate;
    }
    
    public void setDefaultVatRate(Integer defaultVatRate) {
        this.defaultVatRate = defaultVatRate;
    }
    
    public String getDefaultCurrency() {
        return defaultCurrency;
    }
    
    public void setDefaultCurrency(String defaultCurrency) {
        this.defaultCurrency = defaultCurrency;
    }
    
    public String getSecondaryCurrency() {
        return secondaryCurrency;
    }
    
    public void setSecondaryCurrency(String secondaryCurrency) {
        this.secondaryCurrency = secondaryCurrency;
    }
    
    public Integer getQuoteValidityDays() {
        return quoteValidityDays;
    }
    
    public void setQuoteValidityDays(Integer quoteValidityDays) {
        this.quoteValidityDays = quoteValidityDays;
    }
    
    public Integer getInvoicePaymentTerms() {
        return invoicePaymentTerms;
    }
    
    public void setInvoicePaymentTerms(Integer invoicePaymentTerms) {
        this.invoicePaymentTerms = invoicePaymentTerms;
    }
    
    public Integer getInvoiceDueDays() {
        return invoiceDueDays;
    }
    
    public void setInvoiceDueDays(Integer invoiceDueDays) {
        this.invoiceDueDays = invoiceDueDays;
    }
    
    public String getEmailSignature() {
        return emailSignature;
    }
    
    public void setEmailSignature(String emailSignature) {
        this.emailSignature = emailSignature;
    }
    
    public String getFooterText() {
        return footerText;
    }
    
    public void setFooterText(String footerText) {
        this.footerText = footerText;
    }
    
    public String getEmailFromName() {
        return emailFromName;
    }
    
    public void setEmailFromName(String emailFromName) {
        this.emailFromName = emailFromName;
    }
    
    public String getEmailFromAddress() {
        return emailFromAddress;
    }
    
    public void setEmailFromAddress(String emailFromAddress) {
        this.emailFromAddress = emailFromAddress;
    }
    
    public String getInvoiceLogoPosition() {
        return invoiceLogoPosition;
    }
    
    public void setInvoiceLogoPosition(String invoiceLogoPosition) {
        this.invoiceLogoPosition = invoiceLogoPosition;
    }
    
    public String getInvoiceTemplate() {
        return invoiceTemplate;
    }
    
    public void setInvoiceTemplate(String invoiceTemplate) {
        this.invoiceTemplate = invoiceTemplate;
    }
    
    public Boolean getShowTaxBreakdown() {
        return showTaxBreakdown;
    }
    
    public void setShowTaxBreakdown(Boolean showTaxBreakdown) {
        this.showTaxBreakdown = showTaxBreakdown;
    }
    
    public Boolean getShowPaymentInstructions() {
        return showPaymentInstructions;
    }
    
    public void setShowPaymentInstructions(Boolean showPaymentInstructions) {
        this.showPaymentInstructions = showPaymentInstructions;
    }
    
    public String getPaymentInstructions() {
        return paymentInstructions;
    }
    
    public void setPaymentInstructions(String paymentInstructions) {
        this.paymentInstructions = paymentInstructions;
    }
    
    public Boolean getEnablePaymentReminders() {
        return enablePaymentReminders;
    }
    
    public void setEnablePaymentReminders(Boolean enablePaymentReminders) {
        this.enablePaymentReminders = enablePaymentReminders;
    }
    
    public Integer getReminderDaysBeforeDue() {
        return reminderDaysBeforeDue;
    }
    
    public void setReminderDaysBeforeDue(Integer reminderDaysBeforeDue) {
        this.reminderDaysBeforeDue = reminderDaysBeforeDue;
    }
    
    public Integer[] getReminderDaysAfterDue() {
        return reminderDaysAfterDue;
    }
    
    public void setReminderDaysAfterDue(Integer[] reminderDaysAfterDue) {
        this.reminderDaysAfterDue = reminderDaysAfterDue;
    }
    
    public Boolean getEnableOverdueNotifications() {
        return enableOverdueNotifications;
    }
    
    public void setEnableOverdueNotifications(Boolean enableOverdueNotifications) {
        this.enableOverdueNotifications = enableOverdueNotifications;
    }
    
    public Boolean getEnableLowStockAlerts() {
        return enableLowStockAlerts;
    }
    
    public void setEnableLowStockAlerts(Boolean enableLowStockAlerts) {
        this.enableLowStockAlerts = enableLowStockAlerts;
    }
    
    public Integer getStockAlertThreshold() {
        return stockAlertThreshold;
    }
    
    public void setStockAlertThreshold(Integer stockAlertThreshold) {
        this.stockAlertThreshold = stockAlertThreshold;
    }
    
    public Boolean getResetNumberingAnnually() {
        return resetNumberingAnnually;
    }
    
    public void setResetNumberingAnnually(Boolean resetNumberingAnnually) {
        this.resetNumberingAnnually = resetNumberingAnnually;
    }
    
    public Boolean getUseFiscalYear() {
        return useFiscalYear;
    }
    
    public void setUseFiscalYear(Boolean useFiscalYear) {
        this.useFiscalYear = useFiscalYear;
    }
    
    public Boolean getEnableMultiCurrency() {
        return enableMultiCurrency;
    }
    
    public void setEnableMultiCurrency(Boolean enableMultiCurrency) {
        this.enableMultiCurrency = enableMultiCurrency;
    }
    
    public Boolean getEnablePartialPayments() {
        return enablePartialPayments;
    }
    
    public void setEnablePartialPayments(Boolean enablePartialPayments) {
        this.enablePartialPayments = enablePartialPayments;
    }
    
    public Boolean getEnableRecurringInvoices() {
        return enableRecurringInvoices;
    }
    
    public void setEnableRecurringInvoices(Boolean enableRecurringInvoices) {
        this.enableRecurringInvoices = enableRecurringInvoices;
    }
    
    public Boolean getEnableExpenseTracking() {
        return enableExpenseTracking;
    }
    
    public void setEnableExpenseTracking(Boolean enableExpenseTracking) {
        this.enableExpenseTracking = enableExpenseTracking;
    }
    
    public Boolean getEnableTimeTracking() {
        return enableTimeTracking;
    }
    
    public void setEnableTimeTracking(Boolean enableTimeTracking) {
        this.enableTimeTracking = enableTimeTracking;
    }
    
    public String getDateFormat() {
        return dateFormat;
    }
    
    public void setDateFormat(String dateFormat) {
        this.dateFormat = dateFormat;
    }
    
    public String getTimeFormat() {
        return timeFormat;
    }
    
    public void setTimeFormat(String timeFormat) {
        this.timeFormat = timeFormat;
    }
    
    public String getNumberFormat() {
        return numberFormat;
    }
    
    public void setNumberFormat(String numberFormat) {
        this.numberFormat = numberFormat;
    }
    
    public LocalDateTime getCreatedAt() {
        return createdAt;
    }
    
    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }
    
    public LocalDateTime getUpdatedAt() {
        return updatedAt;
    }
    
    public void setUpdatedAt(LocalDateTime updatedAt) {
        this.updatedAt = updatedAt;
    }
}

