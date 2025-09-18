package com.bizsecure.portal.entity;

import jakarta.persistence.*;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Size;

@Entity
@Table(name = "business_settings")
public class BusinessSettings extends BaseEntity {

    @Column(name = "business_id", nullable = false)
    private java.util.UUID businessId;

    @Min(value = 0, message = "Default VAT rate must be at least 0")
    @Max(value = 100, message = "Default VAT rate must not exceed 100")
    @Column(name = "default_vat_rate")
    private Integer defaultVatRate = 20;

    @Size(max = 10, message = "Default currency must not exceed 10 characters")
    @Column(name = "default_currency", length = 10)
    private String defaultCurrency = "MAD";

    @Min(value = 1, message = "Quote validity days must be at least 1")
    @Column(name = "quote_validity_days")
    private Integer quoteValidityDays = 30;

    @Min(value = 1, message = "Invoice payment terms must be at least 1")
    @Column(name = "invoice_payment_terms")
    private Integer invoicePaymentTerms = 30;

    @Column(name = "email_signature", columnDefinition = "TEXT")
    private String emailSignature;

    @Column(name = "footer_text", columnDefinition = "TEXT")
    private String footerText;

    // Relationships
    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "business_id", insertable = false, updatable = false)
    private Business business;

    // Constructors
    public BusinessSettings() {}

    public BusinessSettings(java.util.UUID businessId) {
        this.businessId = businessId;
    }

    // Getters and Setters
    public java.util.UUID getBusinessId() {
        return businessId;
    }

    public void setBusinessId(java.util.UUID businessId) {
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

    public Business getBusiness() {
        return business;
    }

    public void setBusiness(Business business) {
        this.business = business;
    }

    // Additional setter methods for seeder compatibility
    public void setInvoicePrefix(String invoicePrefix) {
        // Store in a custom field or use existing field
        // For now, we'll use the footerText field to store this information
        if (this.footerText == null) {
            this.footerText = "Invoice Prefix: " + invoicePrefix;
        } else {
            this.footerText += "\nInvoice Prefix: " + invoicePrefix;
        }
    }

    public void setQuotePrefix(String quotePrefix) {
        // Store in a custom field or use existing field
        // For now, we'll use the footerText field to store this information
        if (this.footerText == null) {
            this.footerText = "Quote Prefix: " + quotePrefix;
        } else {
            this.footerText += "\nQuote Prefix: " + quotePrefix;
        }
    }

    public void setDefaultPaymentTerms(Integer defaultPaymentTerms) {
        this.invoicePaymentTerms = defaultPaymentTerms;
    }

    public void setDefaultQuoteValidity(Integer defaultQuoteValidity) {
        this.quoteValidityDays = defaultQuoteValidity;
    }

    public void setDefaultTaxRate(Double defaultTaxRate) {
        this.defaultVatRate = defaultTaxRate != null ? defaultTaxRate.intValue() : null;
    }

    public void setCurrency(String currency) {
        this.defaultCurrency = currency;
    }

    public void setFooterMessage(String footerMessage) {
        this.footerText = footerMessage;
    }
}








