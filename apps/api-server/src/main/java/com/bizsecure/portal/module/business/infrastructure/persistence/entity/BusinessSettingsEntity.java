package com.bizsecure.portal.module.business.infrastructure.persistence.entity;

import jakarta.persistence.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.LocalDateTime;
import java.util.UUID;

/**
 * BusinessSettings JPA Entity
 * Maps to business_settings table
 */
@Entity
@Table(name = "business_settings")
public class BusinessSettingsEntity {
    
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;
    
    @Column(name = "business_id", nullable = false, unique = true)
    private UUID businessId;
    
    // Tax and Currency
    @Column(name = "default_vat_rate", nullable = false)
    private Integer defaultVatRate = 20;
    
    @Column(name = "default_currency", nullable = false, length = 10)
    private String defaultCurrency = "MAD";
    
    @Column(name = "secondary_currency", length = 10)
    private String secondaryCurrency;
    
    // Document Configuration
    @Column(name = "quote_validity_days", nullable = false)
    private Integer quoteValidityDays = 30;
    
    @Column(name = "invoice_payment_terms", nullable = false)
    private Integer invoicePaymentTerms = 30;
    
    @Column(name = "invoice_due_days")
    private Integer invoiceDueDays;
    
    // Email and Communication
    @Column(name = "email_signature", columnDefinition = "TEXT")
    private String emailSignature;
    
    @Column(name = "footer_text", columnDefinition = "TEXT")
    private String footerText;
    
    @Column(name = "email_from_name", length = 255)
    private String emailFromName;
    
    @Column(name = "email_from_address", length = 255)
    private String emailFromAddress;
    
    // Invoice Customization
    @Column(name = "invoice_logo_position", length = 20)
    private String invoiceLogoPosition = "top-left";
    
    @Column(name = "invoice_template", length = 50)
    private String invoiceTemplate = "standard";
    
    @Column(name = "show_tax_breakdown")
    private Boolean showTaxBreakdown = true;
    
    @Column(name = "show_payment_instructions")
    private Boolean showPaymentInstructions = true;
    
    @Column(name = "payment_instructions", columnDefinition = "TEXT")
    private String paymentInstructions;
    
    // Notification Settings
    @Column(name = "enable_payment_reminders")
    private Boolean enablePaymentReminders = true;
    
    @Column(name = "reminder_days_before_due")
    private Integer reminderDaysBeforeDue = 3;
    
    @JdbcTypeCode(SqlTypes.ARRAY)
    @Column(name = "reminder_days_after_due", columnDefinition = "integer[]")
    private Integer[] reminderDaysAfterDue;
    
    @Column(name = "enable_overdue_notifications")
    private Boolean enableOverdueNotifications = true;
    
    @Column(name = "enable_low_stock_alerts")
    private Boolean enableLowStockAlerts = true;
    
    @Column(name = "stock_alert_threshold")
    private Integer stockAlertThreshold = 10;
    
    // Numbering Preferences
    @Column(name = "reset_numbering_annually")
    private Boolean resetNumberingAnnually = true;
    
    @Column(name = "use_fiscal_year")
    private Boolean useFiscalYear = false;
    
    // Feature Flags
    @Column(name = "enable_multi_currency")
    private Boolean enableMultiCurrency = false;
    
    @Column(name = "enable_partial_payments")
    private Boolean enablePartialPayments = true;
    
    @Column(name = "enable_recurring_invoices")
    private Boolean enableRecurringInvoices = false;
    
    @Column(name = "enable_expense_tracking")
    private Boolean enableExpenseTracking = false;
    
    @Column(name = "enable_time_tracking")
    private Boolean enableTimeTracking = false;
    
    // Locale and Format
    @Column(name = "date_format", length = 20)
    private String dateFormat = "dd/MM/yyyy";
    
    @Column(name = "time_format", length = 20)
    private String timeFormat = "HH:mm";
    
    @Column(name = "number_format", length = 20)
    private String numberFormat = "#,##0.00";
    
    // Audit
    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;
    
    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;
    
    @PrePersist
    protected void onCreate() {
        LocalDateTime now = LocalDateTime.now();
        createdAt = now;
        updatedAt = now;
        
        // Set defaults if not set
        if (reminderDaysAfterDue == null) {
            reminderDaysAfterDue = new Integer[]{1, 7, 15, 30};
        }
    }
    
    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
    }
    
    // Constructors
    public BusinessSettingsEntity() {}
    
    public BusinessSettingsEntity(UUID businessId) {
        this.businessId = businessId;
    }
    
    // Getters and Setters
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

