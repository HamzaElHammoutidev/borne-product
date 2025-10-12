package com.bizsecure.portal.module.business.domain.entity;

import java.time.LocalDateTime;
import java.util.Objects;
import java.util.UUID;
import java.util.regex.Pattern;

/**
 * Business Domain Entity
 * Represents a business/company with rich domain logic
 * Implements enterprise-level validation and business rules
 */
public class Business {
    private UUID id;
    private String businessName;
    private String address;
    private String city;
    private String postalCode;
    private String country;
    private String taxId;
    private String phone;
    private String email;
    private String website;
    private String logo;
    
    // Moroccan business identifiers
    private String ice;  // Identifiant Commun de l'Entreprise
    private String rc;   // Registre de Commerce
    private String cnss; // Caisse Nationale de Sécurité Sociale
    private String ifField; // Identifiant Fiscal
    private String patent; // Patent/License number
    
    // Business metadata
    private UUID ownerId;
    private String industry;
    private String companySize;
    private Integer fiscalYearEnd;
    private String timezone;
    private String locale;
    
    // Status and subscription
    private Boolean isActive;
    private String subscriptionStatus;
    private String subscriptionPlan;
    private LocalDateTime subscriptionExpiresAt;
    
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    
    // Regex patterns for validation
    private static final Pattern EMAIL_PATTERN = Pattern.compile(
        "^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Z|a-z]{2,}$"
    );
    private static final Pattern WEBSITE_PATTERN = Pattern.compile(
        "^https?://.*"
    );
    private static final Pattern PHONE_PATTERN = Pattern.compile(
        "^(\\+?212|0)[5-7][0-9]{8}$" // Moroccan phone format
    );
    private static final Pattern ICE_PATTERN = Pattern.compile(
        "^\\d{15}$" // 15 digits
    );
    
    // Public constructor for JPA and adapters
    public Business() {}
    
    /**
     * Constructor for creating a new business
     */
    public Business(String businessName, String address, UUID ownerId) {
        validateBusinessName(businessName);
        validateOwnerId(ownerId);
        
        this.id = UUID.randomUUID();
        this.businessName = businessName.trim();
        this.address = address != null ? address.trim() : null;
        this.ownerId = ownerId;
        this.country = "Morocco";
        this.timezone = "Africa/Casablanca";
        this.locale = "fr_MA";
        this.isActive = true;
        this.subscriptionStatus = "ACTIVE";
        this.subscriptionPlan = "BASIC";
        this.createdAt = LocalDateTime.now();
        this.updatedAt = LocalDateTime.now();
    }
    
    // ===================== Business Methods =====================
    
    /**
     * Update basic business information
     */
    public void updateBusinessInfo(String businessName, String address, String taxId, 
                                  String phone, String email, String website, String logo) {
        if (businessName != null && !businessName.trim().isEmpty()) {
            validateBusinessName(businessName);
            this.businessName = businessName.trim();
        }
        if (address != null && !address.trim().isEmpty()) {
            this.address = address.trim();
        }
        
        if (email != null && !email.trim().isEmpty()) {
            validateEmail(email);
            this.email = email.trim().toLowerCase();
        }
        
        if (website != null && !website.trim().isEmpty()) {
            validateWebsite(website);
            this.website = website.trim();
        }
        
        if (phone != null && !phone.trim().isEmpty()) {
            this.phone = phone.trim();
        }
        
        this.taxId = taxId;
        this.logo = logo;
        this.updatedAt = LocalDateTime.now();
    }
    
    /**
     * Update complete business profile with Moroccan identifiers
     */
    public void updateCompleteProfile(String businessName, String address, String city, 
                                     String postalCode, String country, String taxId,
                                     String phone, String email, String website, String logo,
                                     String ice, String rc, String cnss, String ifField, String patent,
                                     String industry, String companySize, Integer fiscalYearEnd) {
        // Basic info
        if (businessName != null && !businessName.trim().isEmpty()) {
            validateBusinessName(businessName);
            this.businessName = businessName.trim();
        }
        
        this.address = address != null ? address.trim() : null;
        this.city = city != null ? city.trim() : null;
        this.postalCode = postalCode != null ? postalCode.trim() : null;
        this.country = country != null ? country.trim() : "Morocco";
        this.taxId = taxId != null ? taxId.trim() : null;
        
        // Contact info
        if (phone != null && !phone.trim().isEmpty()) {
            this.phone = phone.trim();
        }
        
        if (email != null && !email.trim().isEmpty()) {
            validateEmail(email);
            this.email = email.trim().toLowerCase();
        }
        
        if (website != null && !website.trim().isEmpty()) {
            validateWebsite(website);
            this.website = website.trim();
        }
        
        this.logo = logo;
        
        // Moroccan identifiers
        if (ice != null && !ice.trim().isEmpty()) {
            validateICE(ice);
            this.ice = ice.trim();
        }
        this.rc = rc != null ? rc.trim() : null;
        this.cnss = cnss != null ? cnss.trim() : null;
        this.ifField = ifField != null ? ifField.trim() : null;
        this.patent = patent != null ? patent.trim() : null;
        
        // Business metadata
        this.industry = industry;
        this.companySize = companySize;
        this.fiscalYearEnd = fiscalYearEnd;
        
        this.updatedAt = LocalDateTime.now();
    }
    
    /**
     * Update subscription information
     */
    public void updateSubscription(String subscriptionStatus, String subscriptionPlan, 
                                  LocalDateTime expiresAt) {
        validateSubscriptionStatus(subscriptionStatus);
        validateSubscriptionPlan(subscriptionPlan);
        
        this.subscriptionStatus = subscriptionStatus;
        this.subscriptionPlan = subscriptionPlan;
        this.subscriptionExpiresAt = expiresAt;
        this.updatedAt = LocalDateTime.now();
    }
    
    /**
     * Activate the business
     */
    public void activate() {
        if (Boolean.TRUE.equals(this.isActive)) {
            throw new IllegalStateException("Business is already active");
        }
        this.isActive = true;
        this.updatedAt = LocalDateTime.now();
    }
    
    /**
     * Deactivate the business
     */
    public void deactivate() {
        if (Boolean.FALSE.equals(this.isActive)) {
            throw new IllegalStateException("Business is already inactive");
        }
        this.isActive = false;
        this.updatedAt = LocalDateTime.now();
    }
    
    /**
     * Check if subscription is expired
     */
    public boolean isSubscriptionExpired() {
        if (subscriptionExpiresAt == null) {
            return false;
        }
        return LocalDateTime.now().isAfter(subscriptionExpiresAt);
    }
    
    /**
     * Check if business has valid Moroccan ICE
     */
    public boolean hasValidICE() {
        return ice != null && !ice.isEmpty() && ICE_PATTERN.matcher(ice).matches();
    }
    
    /**
     * Get full business address
     */
    public String getFullAddress() {
        StringBuilder fullAddr = new StringBuilder();
        if (address != null && !address.isEmpty()) {
            fullAddr.append(address);
        }
        if (city != null && !city.isEmpty()) {
            if (fullAddr.length() > 0) fullAddr.append(", ");
            fullAddr.append(city);
        }
        if (postalCode != null && !postalCode.isEmpty()) {
            if (fullAddr.length() > 0) fullAddr.append(" ");
            fullAddr.append(postalCode);
        }
        if (country != null && !country.isEmpty()) {
            if (fullAddr.length() > 0) fullAddr.append(", ");
            fullAddr.append(country);
        }
        return fullAddr.toString();
    }
    
    // ===================== Validation Methods =====================
    
    private void validateBusinessName(String name) {
        if (name == null || name.trim().isEmpty()) {
            throw new IllegalArgumentException("Business name cannot be empty");
        }
        if (name.trim().length() < 2) {
            throw new IllegalArgumentException("Business name must be at least 2 characters");
        }
        if (name.length() > 255) {
            throw new IllegalArgumentException("Business name cannot exceed 255 characters");
        }
    }
    
    private void validateOwnerId(UUID ownerId) {
        if (ownerId == null) {
            throw new IllegalArgumentException("Owner ID cannot be null");
        }
    }
    
    private void validateEmail(String email) {
        if (!EMAIL_PATTERN.matcher(email).matches()) {
            throw new IllegalArgumentException("Invalid email format: " + email);
        }
    }
    
    private void validateWebsite(String website) {
        if (!WEBSITE_PATTERN.matcher(website).matches()) {
            throw new IllegalArgumentException("Website must start with http:// or https://");
        }
    }
    
    private void validateICE(String ice) {
        if (!ICE_PATTERN.matcher(ice).matches()) {
            throw new IllegalArgumentException("ICE must be exactly 15 digits");
        }
    }
    
    private void validateSubscriptionStatus(String status) {
        if (status == null) {
            throw new IllegalArgumentException("Subscription status cannot be null");
        }
        String[] validStatuses = {"ACTIVE", "TRIAL", "SUSPENDED", "CANCELLED", "EXPIRED"};
        boolean valid = false;
        for (String validStatus : validStatuses) {
            if (validStatus.equals(status)) {
                valid = true;
                break;
            }
        }
        if (!valid) {
            throw new IllegalArgumentException("Invalid subscription status: " + status);
        }
    }
    
    private void validateSubscriptionPlan(String plan) {
        if (plan == null) {
            throw new IllegalArgumentException("Subscription plan cannot be null");
        }
        String[] validPlans = {"BASIC", "PROFESSIONAL", "ENTERPRISE", "CUSTOM"};
        boolean valid = false;
        for (String validPlan : validPlans) {
            if (validPlan.equals(plan)) {
                valid = true;
                break;
            }
        }
        if (!valid) {
            throw new IllegalArgumentException("Invalid subscription plan: " + plan);
        }
    }
    
    // ===================== Getters and Setters =====================
    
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
    
    @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (o == null || getClass() != o.getClass()) return false;
        Business business = (Business) o;
        return Objects.equals(id, business.id);
    }
    
    @Override
    public int hashCode() {
        return Objects.hash(id);
    }
    
    @Override
    public String toString() {
        return "Business{" +
                "id=" + id +
                ", businessName='" + businessName + '\'' +
                ", city='" + city + '\'' +
                ", country='" + country + '\'' +
                ", ice='" + ice + '\'' +
                ", isActive=" + isActive +
                ", subscriptionStatus='" + subscriptionStatus + '\'' +
                ", subscriptionPlan='" + subscriptionPlan + '\'' +
                '}';
    }
}
