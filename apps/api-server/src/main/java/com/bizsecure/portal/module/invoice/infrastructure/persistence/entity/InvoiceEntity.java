package com.bizsecure.portal.module.invoice.infrastructure.persistence.entity;

import com.bizsecure.portal.entity.BaseEntity;
import jakarta.persistence.*;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import jakarta.validation.constraints.Pattern;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Entity
@Table(name = "invoices")
public class InvoiceEntity extends BaseEntity {

    @Column(name = "business_id", nullable = false)
    private UUID businessId;

    @Column(name = "client_id", nullable = false)
    private UUID clientId;

    @Column(name = "quote_id")
    private UUID quoteId;

    @NotBlank(message = "Invoice number is required")
    @Size(max = 50, message = "Invoice number cannot exceed 50 characters")
    @Column(name = "invoice_number", nullable = false, length = 50)
    private String invoiceNumber;

    @NotNull(message = "Issue date is required")
    @Column(name = "issue_date", nullable = false)
    private LocalDate issueDate;

    @Column(name = "due_date")
    private LocalDate dueDate;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 20)
    private InvoiceStatus status = InvoiceStatus.DRAFT;

    @NotNull(message = "Subtotal is required")
    @Column(name = "subtotal", nullable = false, precision = 15, scale = 2)
    private BigDecimal subtotal = BigDecimal.ZERO;

    @NotNull(message = "Total VAT is required")
    @Column(name = "total_vat", nullable = false, precision = 15, scale = 2)
    private BigDecimal totalVat = BigDecimal.ZERO;

    @NotNull(message = "Total amount is required")
    @Column(name = "total_amount", nullable = false, precision = 15, scale = 2)
    private BigDecimal totalAmount = BigDecimal.ZERO;

    @NotNull(message = "Paid amount is required")
    @Column(name = "paid_amount", nullable = false, precision = 15, scale = 2)
    private BigDecimal paidAmount = BigDecimal.ZERO;

    @Enumerated(EnumType.STRING)
    @Column(name = "priority", nullable = false, length = 10)
    private InvoicePriority priority = InvoicePriority.MEDIUM;

    @Pattern(regexp = "^[A-Z]{3}$", message = "Currency must be a valid 3-letter ISO code")
    @Column(name = "currency", nullable = false, length = 3)
    private String currency = "MAD"; // Changed from EUR to MAD for Morocco

    @Column(name = "last_payment_date")
    private LocalDate lastPaymentDate;

    @Column(name = "status_changed_at")
    private LocalDateTime statusChangedAt;

    @Column(name = "status_changed_by")
    private UUID statusChangedBy;

    @Column(name = "last_modified_by")
    private UUID lastModifiedBy;

    @Column(name = "version", nullable = false)
    private Integer version = 1;

    @Size(max = 500, message = "Payment terms cannot exceed 500 characters")
    @Column(name = "payment_terms", length = 500)
    private String paymentTerms;

    @Column(name = "notes", columnDefinition = "TEXT")
    private String notes;

    @Column(name = "terms", columnDefinition = "TEXT")
    private String terms;

    @ElementCollection
    @CollectionTable(name = "invoice_tags", joinColumns = @JoinColumn(name = "invoice_id"))
    @Column(name = "tag", length = 50)
    @Size(max = 10, message = "Maximum 10 tags allowed")
    private List<String> tags = new ArrayList<>();

    // Morocco Compliance Fields
    @Pattern(regexp = "^[0-9]{15}$", message = "ICE must be exactly 15 digits")
    @Column(name = "ice", length = 15)
    private String ice; // Identifiant Commun de l'Entreprise

    @Pattern(regexp = "^[0-9]{8}$", message = "IF must be exactly 8 digits")
    @Column(name = "if_number", length = 8)
    private String ifNumber; // Identifiant Fiscal

    @Size(max = 50, message = "RC cannot exceed 50 characters")
    @Column(name = "rc", length = 50)
    private String rc; // Registre de Commerce

    @Column(name = "vat_breakdown", columnDefinition = "JSONB")
    private String vatBreakdownJson; // JSON representation of VAT breakdown by rate

    // E-Invoicing Readiness Fields (Morocco DGI compliance)
    @Column(name = "digital_signature", columnDefinition = "TEXT")
    private String digitalSignature;

    @Size(max = 256, message = "Hash chain cannot exceed 256 characters")
    @Column(name = "hash_chain", length = 256)
    private String hashChain;

    @Column(name = "ubl_xml", columnDefinition = "TEXT")
    private String ublXml; // UBL 2.1 XML format for e-invoicing

    @Column(name = "einvoice_submitted_at")
    private LocalDateTime einvoiceSubmittedAt;

    @Enumerated(EnumType.STRING)
    @Column(name = "einvoice_status", length = 20)
    private EInvoiceStatus einvoiceStatus;

    // Relationships
    @OneToMany(mappedBy = "invoice", cascade = CascadeType.ALL, fetch = FetchType.LAZY, orphanRemoval = true)
    @OrderBy("sortOrder ASC")
    private List<InvoiceItemEntity> items = new ArrayList<>();

    @OneToMany(mappedBy = "invoice", cascade = CascadeType.ALL, fetch = FetchType.LAZY, orphanRemoval = true)
    @OrderBy("paymentDate DESC")
    private List<PaymentEntity> payments = new ArrayList<>();

    // Constructors
    public InvoiceEntity() {}

    public InvoiceEntity(UUID businessId, UUID clientId, String invoiceNumber, LocalDate issueDate) {
        this.businessId = businessId;
        this.clientId = clientId;
        this.invoiceNumber = invoiceNumber;
        this.issueDate = issueDate;
    }

    // Business methods
    public void addItem(InvoiceItemEntity item) {
        items.add(item);
        item.setInvoice(this);
        recalculateTotals();
    }

    public void removeItem(InvoiceItemEntity item) {
        items.remove(item);
        item.setInvoice(null);
        recalculateTotals();
    }

    public void addPayment(PaymentEntity payment) {
        payments.add(payment);
        payment.setInvoice(this);
        recalculatePaidAmount();
    }

    public void removePayment(PaymentEntity payment) {
        payments.remove(payment);
        payment.setInvoice(null);
        recalculatePaidAmount();
    }

    private void recalculateTotals() {
        BigDecimal newSubtotal = BigDecimal.ZERO;
        BigDecimal newTotalVat = BigDecimal.ZERO;

        for (InvoiceItemEntity item : items) {
            newSubtotal = newSubtotal.add(item.getSubtotal());
            newTotalVat = newTotalVat.add(item.getVatAmount());
        }

        this.subtotal = newSubtotal;
        this.totalVat = newTotalVat;
        this.totalAmount = newSubtotal.add(newTotalVat);
    }

    private void recalculatePaidAmount() {
        BigDecimal newPaidAmount = BigDecimal.ZERO;
        LocalDate latestPaymentDate = null;
        
        for (PaymentEntity payment : payments) {
            newPaidAmount = newPaidAmount.add(payment.getAmount());
            if (latestPaymentDate == null || payment.getPaymentDate().isAfter(latestPaymentDate)) {
                latestPaymentDate = payment.getPaymentDate();
            }
        }
        
        this.paidAmount = newPaidAmount;
        this.lastPaymentDate = latestPaymentDate;
    }

    public BigDecimal getRemainingAmount() {
        return totalAmount.subtract(paidAmount);
    }

    public boolean isFullyPaid() {
        return paidAmount.compareTo(totalAmount) >= 0;
    }

    public boolean isOverdue() {
        return status == InvoiceStatus.SENT && 
               dueDate != null && 
               dueDate.isBefore(LocalDate.now()) && 
               !isFullyPaid();
    }

    // Getters and Setters
    public UUID getBusinessId() {
        return businessId;
    }

    public void setBusinessId(UUID businessId) {
        this.businessId = businessId;
    }

    public UUID getClientId() {
        return clientId;
    }

    public void setClientId(UUID clientId) {
        this.clientId = clientId;
    }

    public UUID getQuoteId() {
        return quoteId;
    }

    public void setQuoteId(UUID quoteId) {
        this.quoteId = quoteId;
    }

    public String getInvoiceNumber() {
        return invoiceNumber;
    }

    public void setInvoiceNumber(String invoiceNumber) {
        this.invoiceNumber = invoiceNumber;
    }

    public LocalDate getIssueDate() {
        return issueDate;
    }

    public void setIssueDate(LocalDate issueDate) {
        this.issueDate = issueDate;
    }

    public LocalDate getDueDate() {
        return dueDate;
    }

    public void setDueDate(LocalDate dueDate) {
        this.dueDate = dueDate;
    }

    public InvoiceStatus getStatus() {
        return status;
    }

    public void setStatus(InvoiceStatus status) {
        this.status = status;
    }

    public BigDecimal getSubtotal() {
        return subtotal;
    }

    public void setSubtotal(BigDecimal subtotal) {
        this.subtotal = subtotal;
    }

    public BigDecimal getTotalVat() {
        return totalVat;
    }

    public void setTotalVat(BigDecimal totalVat) {
        this.totalVat = totalVat;
    }

    public BigDecimal getTotalAmount() {
        return totalAmount;
    }

    public void setTotalAmount(BigDecimal totalAmount) {
        this.totalAmount = totalAmount;
    }

    public BigDecimal getPaidAmount() {
        return paidAmount;
    }

    public void setPaidAmount(BigDecimal paidAmount) {
        this.paidAmount = paidAmount;
    }

    public String getPaymentTerms() {
        return paymentTerms;
    }

    public void setPaymentTerms(String paymentTerms) {
        this.paymentTerms = paymentTerms;
    }

    public String getNotes() {
        return notes;
    }

    public void setNotes(String notes) {
        this.notes = notes;
    }

    public List<InvoiceItemEntity> getItems() {
        return items;
    }

    public void setItems(List<InvoiceItemEntity> items) {
        this.items = items;
    }

    public List<PaymentEntity> getPayments() {
        return payments;
    }

    public void setPayments(List<PaymentEntity> payments) {
        this.payments = payments;
    }

    public InvoicePriority getPriority() {
        return priority;
    }

    public void setPriority(InvoicePriority priority) {
        this.priority = priority;
    }

    public String getCurrency() {
        return currency;
    }

    public void setCurrency(String currency) {
        this.currency = currency;
    }

    public LocalDate getLastPaymentDate() {
        return lastPaymentDate;
    }

    public void setLastPaymentDate(LocalDate lastPaymentDate) {
        this.lastPaymentDate = lastPaymentDate;
    }

    public LocalDateTime getStatusChangedAt() {
        return statusChangedAt;
    }

    public void setStatusChangedAt(LocalDateTime statusChangedAt) {
        this.statusChangedAt = statusChangedAt;
    }

    public UUID getStatusChangedBy() {
        return statusChangedBy;
    }

    public void setStatusChangedBy(UUID statusChangedBy) {
        this.statusChangedBy = statusChangedBy;
    }

    public UUID getLastModifiedBy() {
        return lastModifiedBy;
    }

    public void setLastModifiedBy(UUID lastModifiedBy) {
        this.lastModifiedBy = lastModifiedBy;
    }

    public Integer getVersion() {
        return version;
    }

    public void setVersion(Integer version) {
        this.version = version;
    }

    public String getTerms() {
        return terms;
    }

    public void setTerms(String terms) {
        this.terms = terms;
    }

    public List<String> getTags() {
        return tags;
    }

    public void setTags(List<String> tags) {
        this.tags = tags;
    }

    // Enum for invoice status
    public enum InvoiceStatus {
        DRAFT("draft"),
        SENT("sent"),
        PAID("paid"),
        OVERDUE("overdue"),
        CANCELLED("cancelled"),
        ARCHIVED("archived");

        private final String code;

        InvoiceStatus(String code) {
            this.code = code;
        }

        public String getCode() {
            return code;
        }
    }

    // Enum for invoice priority
    public enum InvoicePriority {
        LOW("low"),
        MEDIUM("medium"),
        HIGH("high");

        private final String code;

        InvoicePriority(String code) {
            this.code = code;
        }

        public String getCode() {
            return code;
        }
    }

    // Enum for e-invoice status
    public enum EInvoiceStatus {
        PENDING("pending"),
        SUBMITTED("submitted"),
        VALIDATED("validated"),
        REJECTED("rejected");

        private final String code;

        EInvoiceStatus(String code) {
            this.code = code;
        }

        public String getCode() {
            return code;
        }
    }

    // Getters and Setters for Morocco Compliance Fields
    
    public String getIce() {
        return ice;
    }

    public void setIce(String ice) {
        this.ice = ice;
    }

    public String getIfNumber() {
        return ifNumber;
    }

    public void setIfNumber(String ifNumber) {
        this.ifNumber = ifNumber;
    }

    public String getRc() {
        return rc;
    }

    public void setRc(String rc) {
        this.rc = rc;
    }

    public String getVatBreakdownJson() {
        return vatBreakdownJson;
    }

    public void setVatBreakdownJson(String vatBreakdownJson) {
        this.vatBreakdownJson = vatBreakdownJson;
    }

    public String getDigitalSignature() {
        return digitalSignature;
    }

    public void setDigitalSignature(String digitalSignature) {
        this.digitalSignature = digitalSignature;
    }

    public String getHashChain() {
        return hashChain;
    }

    public void setHashChain(String hashChain) {
        this.hashChain = hashChain;
    }

    public String getUblXml() {
        return ublXml;
    }

    public void setUblXml(String ublXml) {
        this.ublXml = ublXml;
    }

    public LocalDateTime getEinvoiceSubmittedAt() {
        return einvoiceSubmittedAt;
    }

    public void setEinvoiceSubmittedAt(LocalDateTime einvoiceSubmittedAt) {
        this.einvoiceSubmittedAt = einvoiceSubmittedAt;
    }

    public EInvoiceStatus getEinvoiceStatus() {
        return einvoiceStatus;
    }

    public void setEinvoiceStatus(EInvoiceStatus einvoiceStatus) {
        this.einvoiceStatus = einvoiceStatus;
    }
}
