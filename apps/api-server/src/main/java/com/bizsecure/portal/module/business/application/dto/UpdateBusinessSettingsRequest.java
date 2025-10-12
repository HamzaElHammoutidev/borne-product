package com.bizsecure.portal.module.business.application.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Update Business Settings Request DTO
 * All fields are optional (partial update via PATCH semantics)
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class UpdateBusinessSettingsRequest {
    
    // Tax and Currency
    @JsonProperty("default_vat_rate")
    @Min(value = 0, message = "VAT rate must be at least 0")
    @Max(value = 100, message = "VAT rate must not exceed 100")
    private Integer defaultVatRate;
    
    @JsonProperty("default_currency")
    @Size(min = 3, max = 3, message = "Currency must be a 3-letter ISO 4217 code")
    private String defaultCurrency;
    
    @JsonProperty("secondary_currency")
    @Size(min = 3, max = 3, message = "Secondary currency must be a 3-letter ISO 4217 code")
    private String secondaryCurrency;
    
    // Document Configuration
    @JsonProperty("quote_validity_days")
    @Min(value = 1, message = "Quote validity must be at least 1 day")
    private Integer quoteValidityDays;
    
    @JsonProperty("invoice_payment_terms")
    @Min(value = 1, message = "Payment terms must be at least 1 day")
    private Integer invoicePaymentTerms;
    
    @JsonProperty("invoice_due_days")
    @Min(value = 0, message = "Due days cannot be negative")
    private Integer invoiceDueDays;
    
    // Email and Communication
    @JsonProperty("email_signature")
    @Size(max = 5000, message = "Email signature cannot exceed 5000 characters")
    private String emailSignature;
    
    @JsonProperty("footer_text")
    @Size(max = 5000, message = "Footer text cannot exceed 5000 characters")
    private String footerText;
    
    @JsonProperty("email_from_name")
    @Size(max = 255, message = "Email from name cannot exceed 255 characters")
    private String emailFromName;
    
    @JsonProperty("email_from_address")
    @Size(max = 255, message = "Email from address cannot exceed 255 characters")
    private String emailFromAddress;
    
    // Invoice Customization
    @JsonProperty("invoice_logo_position")
    private String invoiceLogoPosition; // Validated in domain: top-left, top-center, top-right
    
    @JsonProperty("invoice_template")
    private String invoiceTemplate; // Validated in domain: standard, modern, classic, minimal
    
    @JsonProperty("show_tax_breakdown")
    private Boolean showTaxBreakdown;
    
    @JsonProperty("show_payment_instructions")
    private Boolean showPaymentInstructions;
    
    @JsonProperty("payment_instructions")
    @Size(max = 5000, message = "Payment instructions cannot exceed 5000 characters")
    private String paymentInstructions;
    
    // Notification Settings
    @JsonProperty("enable_payment_reminders")
    private Boolean enablePaymentReminders;
    
    @JsonProperty("reminder_days_before_due")
    @Min(value = 0, message = "Reminder days before due cannot be negative")
    private Integer reminderDaysBeforeDue;
    
    @JsonProperty("reminder_days_after_due")
    private Integer[] reminderDaysAfterDue;
    
    @JsonProperty("enable_overdue_notifications")
    private Boolean enableOverdueNotifications;
    
    @JsonProperty("enable_low_stock_alerts")
    private Boolean enableLowStockAlerts;
    
    @JsonProperty("stock_alert_threshold")
    @Min(value = 0, message = "Stock alert threshold cannot be negative")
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
    @Size(max = 20, message = "Date format cannot exceed 20 characters")
    private String dateFormat;
    
    @JsonProperty("time_format")
    @Size(max = 20, message = "Time format cannot exceed 20 characters")
    private String timeFormat;
    
    @JsonProperty("number_format")
    @Size(max = 20, message = "Number format cannot exceed 20 characters")
    private String numberFormat;
}

