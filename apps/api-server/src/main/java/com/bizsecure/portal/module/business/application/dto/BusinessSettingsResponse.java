package com.bizsecure.portal.module.business.application.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.UUID;

/**
 * Business Settings Response DTO
 * Returns all configurable settings for a business
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class BusinessSettingsResponse {
    
    private UUID id;
    
    @JsonProperty("business_id")
    private UUID businessId;
    
    // Tax and Currency
    @JsonProperty("default_vat_rate")
    private Integer defaultVatRate;
    
    @JsonProperty("default_currency")
    private String defaultCurrency;
    
    @JsonProperty("secondary_currency")
    private String secondaryCurrency;
    
    // Document Configuration
    @JsonProperty("quote_validity_days")
    private Integer quoteValidityDays;
    
    @JsonProperty("invoice_payment_terms")
    private Integer invoicePaymentTerms;
    
    @JsonProperty("invoice_due_days")
    private Integer invoiceDueDays;
    
    // Email and Communication
    @JsonProperty("email_signature")
    private String emailSignature;
    
    @JsonProperty("footer_text")
    private String footerText;
    
    @JsonProperty("email_from_name")
    private String emailFromName;
    
    @JsonProperty("email_from_address")
    private String emailFromAddress;
    
    // Invoice Customization
    @JsonProperty("invoice_logo_position")
    private String invoiceLogoPosition;
    
    @JsonProperty("invoice_template")
    private String invoiceTemplate;
    
    @JsonProperty("show_tax_breakdown")
    private Boolean showTaxBreakdown;
    
    @JsonProperty("show_payment_instructions")
    private Boolean showPaymentInstructions;
    
    @JsonProperty("payment_instructions")
    private String paymentInstructions;
    
    // Notification Settings
    @JsonProperty("enable_payment_reminders")
    private Boolean enablePaymentReminders;
    
    @JsonProperty("reminder_days_before_due")
    private Integer reminderDaysBeforeDue;
    
    @JsonProperty("reminder_days_after_due")
    private Integer[] reminderDaysAfterDue;
    
    @JsonProperty("enable_overdue_notifications")
    private Boolean enableOverdueNotifications;
    
    @JsonProperty("enable_low_stock_alerts")
    private Boolean enableLowStockAlerts;
    
    @JsonProperty("stock_alert_threshold")
    private Integer stockAlertThreshold;
    
    // Numbering Preferences
    @JsonProperty("reset_numbering_annually")
    private Boolean resetNumberingAnnually;
    
    @JsonProperty("use_fiscal_year")
    private Boolean useFiscalYear;
    
    // Feature Flags
    @JsonProperty("enable_multi_currency")
    private Boolean enableMultiCurrency;
    
    @JsonProperty("enable_partial_payments")
    private Boolean enablePartialPayments;
    
    @JsonProperty("enable_recurring_invoices")
    private Boolean enableRecurringInvoices;
    
    @JsonProperty("enable_expense_tracking")
    private Boolean enableExpenseTracking;
    
    @JsonProperty("enable_time_tracking")
    private Boolean enableTimeTracking;
    
    // Locale and Format
    @JsonProperty("date_format")
    private String dateFormat;
    
    @JsonProperty("time_format")
    private String timeFormat;
    
    @JsonProperty("number_format")
    private String numberFormat;
    
    // Audit
    @JsonProperty("created_at")
    private LocalDateTime createdAt;
    
    @JsonProperty("updated_at")
    private LocalDateTime updatedAt;
}

