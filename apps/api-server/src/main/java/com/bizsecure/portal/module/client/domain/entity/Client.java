package com.bizsecure.portal.module.client.domain.entity;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.HashSet;
import java.util.Set;
import java.util.UUID;

/**
 * Client Domain Entity
 * 
 * Enhanced with segmentation and categorization fields.
 * Supports enterprise features:
 * - Client categorization (INDIVIDUAL, COMPANY, GOVERNMENT, NGO, OTHER)
 * - Tag-based segmentation
 * - Industry classification
 * - Payment terms and credit limits
 * - Financial tracking (invoiced, paid, outstanding)
 * 
 * @author BizSecure Engineering Team
 */
public class Client {
    
    private UUID id;
    private UUID businessId;
    private String name;
    private String ice;
    private String rc;
    private String address;
    private String email;
    private String phone;
    
    // Advanced segmentation fields
    private String clientType; // INDIVIDUAL, COMPANY, GOVERNMENT, NGO, OTHER
    private String industry;   // Technology, Healthcare, Finance, etc.
    private Set<String> tags;  // vip, enterprise, retail, etc.
    
    // Payment terms
    private Integer paymentTerms; // Days (e.g., NET30 = 30)
    private BigDecimal creditLimit;
    private Boolean taxExempt;
    
    // Financial tracking
    private LocalDate lastInvoiceDate;
    private BigDecimal totalInvoiced;
    private BigDecimal totalPaid;
    private BigDecimal outstandingBalance;
    
    // Additional fields
    private String contactPerson;
    private String website;
    private String city;
    private String postalCode;
    private String country;
    private String notes;
    
    // Status
    private Boolean isActive;
    
    // Audit fields
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    private UUID createdBy;
    private UUID updatedBy;
    
    // Constructors
    
    public Client() {
        this.tags = new HashSet<>();
        this.isActive = true;
        this.taxExempt = false;
        this.clientType = "INDIVIDUAL";
        this.totalInvoiced = BigDecimal.ZERO;
        this.totalPaid = BigDecimal.ZERO;
        this.outstandingBalance = BigDecimal.ZERO;
        this.createdAt = LocalDateTime.now();
        this.updatedAt = LocalDateTime.now();
    }
    
    public Client(UUID businessId, String name) {
        this();
        this.businessId = businessId;
        this.name = name;
    }
    
    // Backward compatibility constructor
    public Client(UUID id, UUID businessId, String name, String ice, String rc, 
                 String address, String email, String phone, 
                 LocalDateTime createdAt, LocalDateTime updatedAt) {
        this();
        this.id = id;
        this.businessId = businessId;
        this.name = name;
        this.ice = ice;
        this.rc = rc;
        this.address = address;
        this.email = email;
        this.phone = phone;
        this.createdAt = createdAt;
        this.updatedAt = updatedAt;
    }
    
    // Business methods
    
    /**
     * Update basic client information
     */
    public void updateInfo(String name, String ice, String rc, String address, String email, String phone) {
        if (name != null && !name.trim().isEmpty()) {
            this.name = name;
        }
        this.ice = ice;
        this.rc = rc;
        this.address = address;
        this.email = email;
        this.phone = phone;
        this.updatedAt = LocalDateTime.now();
    }
    
    /**
     * Add a tag to this client
     */
    public void addTag(String tag) {
        if (tag != null && !tag.trim().isEmpty()) {
            if (this.tags == null) {
                this.tags = new HashSet<>();
            }
            this.tags.add(tag.trim().toLowerCase());
            this.updatedAt = LocalDateTime.now();
        }
    }
    
    /**
     * Remove a tag from this client
     */
    public void removeTag(String tag) {
        if (this.tags != null && tag != null) {
            this.tags.remove(tag.trim().toLowerCase());
            this.updatedAt = LocalDateTime.now();
        }
    }
    
    /**
     * Check if client has a specific tag
     */
    public boolean hasTag(String tag) {
        return this.tags != null && this.tags.contains(tag.toLowerCase());
    }
    
    /**
     * Activate this client
     */
    public void activate() {
        this.isActive = true;
        this.updatedAt = LocalDateTime.now();
    }
    
    /**
     * Deactivate this client (soft delete)
     */
    public void deactivate() {
        this.isActive = false;
        this.updatedAt = LocalDateTime.now();
    }
    
    /**
     * Update financial statistics (called by invoice module)
     */
    public void updateFinancials(BigDecimal totalInvoiced, BigDecimal totalPaid, BigDecimal outstanding, LocalDate lastInvoiceDate) {
        this.totalInvoiced = totalInvoiced;
        this.totalPaid = totalPaid;
        this.outstandingBalance = outstanding;
        this.lastInvoiceDate = lastInvoiceDate;
        this.updatedAt = LocalDateTime.now();
    }
    
    public boolean hasValidEmail() {
        return email != null && email.contains("@");
    }
    
    public boolean hasValidPhone() {
        return phone != null && !phone.trim().isEmpty();
    }
    
    /**
     * Check if client is a company (vs individual)
     */
    public boolean isCompany() {
        return "COMPANY".equalsIgnoreCase(this.clientType) || 
               "GOVERNMENT".equalsIgnoreCase(this.clientType) || 
               "NGO".equalsIgnoreCase(this.clientType);
    }
    
    /**
     * Check if client has outstanding balance
     */
    public boolean hasOutstandingBalance() {
        return this.outstandingBalance != null && this.outstandingBalance.compareTo(BigDecimal.ZERO) > 0;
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
    
    public String getName() {
        return name;
    }
    
    public void setName(String name) {
        this.name = name;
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
    
    public String getAddress() {
        return address;
    }
    
    public void setAddress(String address) {
        this.address = address;
    }
    
    public String getEmail() {
        return email;
    }
    
    public void setEmail(String email) {
        this.email = email;
    }
    
    public String getPhone() {
        return phone;
    }
    
    public void setPhone(String phone) {
        this.phone = phone;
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
    
    public String getClientType() {
        return clientType;
    }
    
    public void setClientType(String clientType) {
        this.clientType = clientType;
    }
    
    public String getIndustry() {
        return industry;
    }
    
    public void setIndustry(String industry) {
        this.industry = industry;
    }
    
    public Set<String> getTags() {
        return tags;
    }
    
    public void setTags(Set<String> tags) {
        this.tags = tags;
    }
    
    public Integer getPaymentTerms() {
        return paymentTerms;
    }
    
    public void setPaymentTerms(Integer paymentTerms) {
        this.paymentTerms = paymentTerms;
    }
    
    public BigDecimal getCreditLimit() {
        return creditLimit;
    }
    
    public void setCreditLimit(BigDecimal creditLimit) {
        this.creditLimit = creditLimit;
    }
    
    public Boolean getTaxExempt() {
        return taxExempt;
    }
    
    public void setTaxExempt(Boolean taxExempt) {
        this.taxExempt = taxExempt;
    }
    
    public LocalDate getLastInvoiceDate() {
        return lastInvoiceDate;
    }
    
    public void setLastInvoiceDate(LocalDate lastInvoiceDate) {
        this.lastInvoiceDate = lastInvoiceDate;
    }
    
    public BigDecimal getTotalInvoiced() {
        return totalInvoiced;
    }
    
    public void setTotalInvoiced(BigDecimal totalInvoiced) {
        this.totalInvoiced = totalInvoiced;
    }
    
    public BigDecimal getTotalPaid() {
        return totalPaid;
    }
    
    public void setTotalPaid(BigDecimal totalPaid) {
        this.totalPaid = totalPaid;
    }
    
    public BigDecimal getOutstandingBalance() {
        return outstandingBalance;
    }
    
    public void setOutstandingBalance(BigDecimal outstandingBalance) {
        this.outstandingBalance = outstandingBalance;
    }
    
    public String getContactPerson() {
        return contactPerson;
    }
    
    public void setContactPerson(String contactPerson) {
        this.contactPerson = contactPerson;
    }
    
    public String getWebsite() {
        return website;
    }
    
    public void setWebsite(String website) {
        this.website = website;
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
    
    public String getNotes() {
        return notes;
    }
    
    public void setNotes(String notes) {
        this.notes = notes;
    }
    
    public Boolean getIsActive() {
        return isActive;
    }
    
    public void setIsActive(Boolean isActive) {
        this.isActive = isActive;
    }
    
    public UUID getCreatedBy() {
        return createdBy;
    }
    
    public void setCreatedBy(UUID createdBy) {
        this.createdBy = createdBy;
    }
    
    public UUID getUpdatedBy() {
        return updatedBy;
    }
    
    public void setUpdatedBy(UUID updatedBy) {
        this.updatedBy = updatedBy;
    }
}

