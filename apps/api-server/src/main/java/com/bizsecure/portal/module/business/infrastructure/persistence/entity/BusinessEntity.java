package com.bizsecure.portal.module.business.infrastructure.persistence.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(name = "businesses")
public class BusinessEntity {
    
    @Id
    @Column(name = "id")
    private UUID id;
    
    @Column(name = "business_name", nullable = false, length = 255)
    private String businessName;
    
    @Column(name = "address", columnDefinition = "TEXT")
    private String address;
    
    @Column(name = "city", length = 100)
    private String city;
    
    @Column(name = "postal_code", length = 20)
    private String postalCode;
    
    @Column(name = "country", length = 100)
    private String country = "Morocco";
    
    @Column(name = "tax_id", length = 50)
    private String taxId;
    
    @Column(name = "phone", length = 20)
    private String phone;
    
    @Column(name = "email", length = 255)
    private String email;
    
    @Column(name = "website", length = 255)
    private String website;
    
    @Column(name = "logo", length = 500)
    private String logo;
    
    // Moroccan business identifiers
    @Column(name = "ice", length = 50)
    private String ice;
    
    @Column(name = "rc", length = 50)
    private String rc;
    
    @Column(name = "cnss", length = 50)
    private String cnss;
    
    @Column(name = "if_field", length = 50)
    private String ifField;
    
    @Column(name = "patent", length = 50)
    private String patent;
    
    // Business metadata
    @Column(name = "owner_id", nullable = false)
    private UUID ownerId;
    
    @Column(name = "industry", length = 100)
    private String industry;
    
    @Column(name = "company_size", length = 50)
    private String companySize;
    
    @Column(name = "fiscal_year_end")
    private Integer fiscalYearEnd;
    
    @Column(name = "timezone", length = 50)
    private String timezone = "Africa/Casablanca";
    
    @Column(name = "locale", length = 10)
    private String locale = "fr_MA";
    
    // Status and subscription
    @Column(name = "is_active", nullable = false)
    private Boolean isActive = true;
    
    @Column(name = "subscription_status", length = 50)
    private String subscriptionStatus = "ACTIVE";
    
    @Column(name = "subscription_plan", length = 50)
    private String subscriptionPlan = "BASIC";
    
    @Column(name = "subscription_expires_at")
    private LocalDateTime subscriptionExpiresAt;
    
    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;
    
    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;
    
    // Default constructor for JPA
    public BusinessEntity() {}
    
    @PrePersist
    protected void onCreate() {
        if (id == null) {
            id = UUID.randomUUID();
        }
        LocalDateTime now = LocalDateTime.now();
        if (createdAt == null) {
            createdAt = now;
        }
        if (updatedAt == null) {
            updatedAt = now;
        }
    }
    
    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
    }
    
    // Getters and Setters
    public UUID getId() {
        return id;
    }
    
    public void setId(UUID id) {
        this.id = id;
    }
    
    public String getBusinessName() {
        return businessName;
    }
    
    public void setBusinessName(String businessName) {
        this.businessName = businessName;
    }
    
    public String getAddress() {
        return address;
    }
    
    public void setAddress(String address) {
        this.address = address;
    }
    
    public String getCity() {
        return city;
    }
    
    public void setCity(String city) {
        this.city = city;
    }
    
    public String getPostalCode() {
        return postalCode;
    }
    
    public void setPostalCode(String postalCode) {
        this.postalCode = postalCode;
    }
    
    public String getCountry() {
        return country;
    }
    
    public void setCountry(String country) {
        this.country = country;
    }
    
    public String getTaxId() {
        return taxId;
    }
    
    public void setTaxId(String taxId) {
        this.taxId = taxId;
    }
    
    public String getPhone() {
        return phone;
    }
    
    public void setPhone(String phone) {
        this.phone = phone;
    }
    
    public String getEmail() {
        return email;
    }
    
    public void setEmail(String email) {
        this.email = email;
    }
    
    public String getWebsite() {
        return website;
    }
    
    public void setWebsite(String website) {
        this.website = website;
    }
    
    public String getLogo() {
        return logo;
    }
    
    public void setLogo(String logo) {
        this.logo = logo;
    }
    
    public String getIce() {
        return ice;
    }
    
    public void setIce(String ice) {
        this.ice = ice;
    }
    
    public String getRc() {
        return rc;
    }
    
    public void setRc(String rc) {
        this.rc = rc;
    }
    
    public String getCnss() {
        return cnss;
    }
    
    public void setCnss(String cnss) {
        this.cnss = cnss;
    }
    
    public String getIfField() {
        return ifField;
    }
    
    public void setIfField(String ifField) {
        this.ifField = ifField;
    }
    
    public String getPatent() {
        return patent;
    }
    
    public void setPatent(String patent) {
        this.patent = patent;
    }
    
    public UUID getOwnerId() {
        return ownerId;
    }
    
    public void setOwnerId(UUID ownerId) {
        this.ownerId = ownerId;
    }
    
    public String getIndustry() {
        return industry;
    }
    
    public void setIndustry(String industry) {
        this.industry = industry;
    }
    
    public String getCompanySize() {
        return companySize;
    }
    
    public void setCompanySize(String companySize) {
        this.companySize = companySize;
    }
    
    public Integer getFiscalYearEnd() {
        return fiscalYearEnd;
    }
    
    public void setFiscalYearEnd(Integer fiscalYearEnd) {
        this.fiscalYearEnd = fiscalYearEnd;
    }
    
    public String getTimezone() {
        return timezone;
    }
    
    public void setTimezone(String timezone) {
        this.timezone = timezone;
    }
    
    public String getLocale() {
        return locale;
    }
    
    public void setLocale(String locale) {
        this.locale = locale;
    }
    
    public Boolean getIsActive() {
        return isActive;
    }
    
    public void setIsActive(Boolean isActive) {
        this.isActive = isActive;
    }
    
    public String getSubscriptionStatus() {
        return subscriptionStatus;
    }
    
    public void setSubscriptionStatus(String subscriptionStatus) {
        this.subscriptionStatus = subscriptionStatus;
    }
    
    public String getSubscriptionPlan() {
        return subscriptionPlan;
    }
    
    public void setSubscriptionPlan(String subscriptionPlan) {
        this.subscriptionPlan = subscriptionPlan;
    }
    
    public LocalDateTime getSubscriptionExpiresAt() {
        return subscriptionExpiresAt;
    }
    
    public void setSubscriptionExpiresAt(LocalDateTime subscriptionExpiresAt) {
        this.subscriptionExpiresAt = subscriptionExpiresAt;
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
