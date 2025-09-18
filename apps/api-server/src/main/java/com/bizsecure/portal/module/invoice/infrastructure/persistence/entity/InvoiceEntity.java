package com.bizsecure.portal.module.invoice.infrastructure.persistence.entity;

import com.bizsecure.portal.entity.BaseEntity;
import jakarta.persistence.*;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.LocalDate;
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

    @Size(max = 500, message = "Payment terms cannot exceed 500 characters")
    @Column(name = "payment_terms", length = 500)
    private String paymentTerms;

    @Column(name = "notes", columnDefinition = "TEXT")
    private String notes;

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
        for (PaymentEntity payment : payments) {
            newPaidAmount = newPaidAmount.add(payment.getAmount());
        }
        this.paidAmount = newPaidAmount;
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
}
