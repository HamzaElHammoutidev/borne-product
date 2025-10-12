package com.bizsecure.portal.module.invoice.domain.entity;

import com.bizsecure.portal.module.invoice.domain.valueobject.InvoiceNumber;
import com.bizsecure.portal.module.invoice.domain.valueobject.InvoiceStatus;
import com.bizsecure.portal.module.invoice.domain.valueobject.Money;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.UUID;

public class Invoice {
    private UUID id;
    private UUID businessId;
    private UUID clientId;
    private UUID quoteId;
    private InvoiceNumber invoiceNumber;
    private LocalDate issueDate;
    private LocalDate dueDate;
    private InvoiceStatus status;
    private Money subtotal;
    private Money totalVat;
    private Money totalAmount;
    private Money paidAmount;
    private String paymentTerms;
    private String notes;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    private LocalDateTime statusChangedAt;
    private UUID statusChangedBy;
    private LocalDate lastPaymentDate;
    
    private List<InvoiceItem> items;
    private List<Payment> payments;

    public Invoice() {
        this.items = new ArrayList<>();
        this.payments = new ArrayList<>();
        this.status = InvoiceStatus.DRAFT;
        this.subtotal = Money.zero();
        this.totalVat = Money.zero();
        this.totalAmount = Money.zero();
        this.paidAmount = Money.zero();
        this.createdAt = LocalDateTime.now();
        this.updatedAt = LocalDateTime.now();
    }

    public Invoice(UUID businessId, UUID clientId, InvoiceNumber invoiceNumber, 
                   LocalDate issueDate, LocalDate dueDate) {
        this();
        this.businessId = validateBusinessId(businessId);
        this.clientId = validateClientId(clientId);
        this.invoiceNumber = validateInvoiceNumber(invoiceNumber);
        this.issueDate = validateIssueDate(issueDate);
        this.dueDate = validateDueDate(dueDate, issueDate);
    }

    public Invoice(UUID id, UUID businessId, UUID clientId, UUID quoteId,
                   InvoiceNumber invoiceNumber, LocalDate issueDate, LocalDate dueDate,
                   InvoiceStatus status, Money subtotal, Money totalVat, Money totalAmount,
                   Money paidAmount, String paymentTerms, String notes,
                   LocalDateTime createdAt, LocalDateTime updatedAt) {
        this.id = id;
        this.businessId = validateBusinessId(businessId);
        this.clientId = validateClientId(clientId);
        this.quoteId = quoteId;
        this.invoiceNumber = validateInvoiceNumber(invoiceNumber);
        this.issueDate = validateIssueDate(issueDate);
        this.dueDate = validateDueDate(dueDate, issueDate);
        this.status = status != null ? status : InvoiceStatus.DRAFT;
        this.subtotal = subtotal != null ? subtotal : Money.zero();
        this.totalVat = totalVat != null ? totalVat : Money.zero();
        this.totalAmount = totalAmount != null ? totalAmount : Money.zero();
        this.paidAmount = paidAmount != null ? paidAmount : Money.zero();
        this.paymentTerms = paymentTerms != null ? paymentTerms.trim() : "";
        this.notes = notes != null ? notes.trim() : "";
        this.createdAt = createdAt != null ? createdAt : LocalDateTime.now();
        this.updatedAt = updatedAt != null ? updatedAt : LocalDateTime.now();
        this.items = new ArrayList<>();
        this.payments = new ArrayList<>();
    }

    public void addItem(InvoiceItem item) {
        if (item == null) {
            throw new IllegalArgumentException("Invoice item cannot be null");
        }
        if (status.isFinal()) {
            throw new IllegalStateException("Cannot add items to invoice with final status: " + status);
        }
        
        items.add(item);
        recalculateTotals();
        updatedAt = LocalDateTime.now();
    }

    public void removeItem(InvoiceItem item) {
        if (item == null) {
            throw new IllegalArgumentException("Invoice item cannot be null");
        }
        if (status.isFinal()) {
            throw new IllegalStateException("Cannot remove items from invoice with final status: " + status);
        }
        
        items.remove(item);
        recalculateTotals();
        updatedAt = LocalDateTime.now();
    }

    public void updateItem(InvoiceItem oldItem, InvoiceItem newItem) {
        if (oldItem == null || newItem == null) {
            throw new IllegalArgumentException("Invoice items cannot be null");
        }
        if (status.isFinal()) {
            throw new IllegalStateException("Cannot update items in invoice with final status: " + status);
        }
        
        int index = items.indexOf(oldItem);
        if (index == -1) {
            throw new IllegalArgumentException("Item not found in invoice");
        }
        
        items.set(index, newItem);
        recalculateTotals();
        updatedAt = LocalDateTime.now();
    }

    public void addPayment(Payment payment) {
        if (payment == null) {
            throw new IllegalArgumentException("Payment cannot be null");
        }
        if (status == InvoiceStatus.CANCELLED) {
            throw new IllegalStateException("Cannot add payment to cancelled invoice");
        }
        
        payments.add(payment);
        recalculatePaidAmount();
        updateStatusBasedOnPayments();
        updatedAt = LocalDateTime.now();
    }

    public void removePayment(Payment payment) {
        if (payment == null) {
            throw new IllegalArgumentException("Payment cannot be null");
        }
        
        payments.remove(payment);
        recalculatePaidAmount();
        updateStatusBasedOnPayments();
        updatedAt = LocalDateTime.now();
    }

    public void updateStatus(InvoiceStatus newStatus) {
        if (newStatus == null) {
            throw new IllegalArgumentException("Invoice status cannot be null");
        }
        if (!status.canTransitionTo(newStatus)) {
            throw new IllegalStateException("Cannot transition from " + status + " to " + newStatus);
        }
        
        this.status = newStatus;
        this.updatedAt = LocalDateTime.now();
    }

    public void markAsSent() {
        updateStatus(InvoiceStatus.SENT);
    }

    public void markAsPaid() {
        updateStatus(InvoiceStatus.PAID);
    }

    public void markAsCancelled() {
        updateStatus(InvoiceStatus.CANCELLED);
    }

    public void markAsArchived() {
        if (status != InvoiceStatus.PAID) {
            throw new IllegalStateException("Only paid invoices can be archived");
        }
        updateStatus(InvoiceStatus.ARCHIVED);
    }

    public void updateDueDate(LocalDate newDueDate) {
        this.dueDate = validateDueDate(newDueDate, issueDate);
        updateStatusBasedOnPayments();
        updatedAt = LocalDateTime.now();
    }

    public void updateNotes(String newNotes) {
        this.notes = newNotes != null ? newNotes.trim() : "";
        updatedAt = LocalDateTime.now();
    }

    public void updatePaymentTerms(String newPaymentTerms) {
        this.paymentTerms = newPaymentTerms != null ? newPaymentTerms.trim() : "";
        updatedAt = LocalDateTime.now();
    }

    public Money getRemainingAmount() {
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

    public boolean isPartiallyPaid() {
        return paidAmount.isPositive() && !isFullyPaid();
    }

    public int getDaysOverdue() {
        if (!isOverdue() && status != InvoiceStatus.OVERDUE) {
            return 0;
        }
        if (dueDate != null && dueDate.isBefore(LocalDate.now())) {
            return (int) (LocalDate.now().toEpochDay() - dueDate.toEpochDay());
        }
        return 0;
    }

    private void recalculateTotals() {
        Money newSubtotal = Money.zero();
        Money newTotalVat = Money.zero();
        
        for (InvoiceItem item : items) {
            newSubtotal = newSubtotal.add(item.getSubtotal());
            newTotalVat = newTotalVat.add(item.getVatAmount());
        }
        
        this.subtotal = newSubtotal;
        this.totalVat = newTotalVat;
        this.totalAmount = newSubtotal.add(newTotalVat);
    }

    private void recalculatePaidAmount() {
        Money newPaidAmount = Money.zero();
        for (Payment payment : payments) {
            newPaidAmount = newPaidAmount.add(payment.getAmount());
        }
        this.paidAmount = newPaidAmount;
    }

    private void updateStatusBasedOnPayments() {
        if (status == InvoiceStatus.SENT || status == InvoiceStatus.OVERDUE) {
            if (isFullyPaid()) {
                status = InvoiceStatus.PAID;
            } else if (dueDate != null && dueDate.isBefore(LocalDate.now())) {
                status = InvoiceStatus.OVERDUE;
            }
        }
    }

    private UUID validateBusinessId(UUID businessId) {
        if (businessId == null) {
            throw new IllegalArgumentException("Business ID cannot be null");
        }
        return businessId;
    }

    private UUID validateClientId(UUID clientId) {
        if (clientId == null) {
            throw new IllegalArgumentException("Client ID cannot be null");
        }
        return clientId;
    }

    private InvoiceNumber validateInvoiceNumber(InvoiceNumber invoiceNumber) {
        if (invoiceNumber == null) {
            throw new IllegalArgumentException("Invoice number cannot be null");
        }
        return invoiceNumber;
    }

    private LocalDate validateIssueDate(LocalDate issueDate) {
        if (issueDate == null) {
            throw new IllegalArgumentException("Issue date cannot be null");
        }
        if (issueDate.isAfter(LocalDate.now())) {
            throw new IllegalArgumentException("Issue date cannot be in the future");
        }
        return issueDate;
    }

    private LocalDate validateDueDate(LocalDate dueDate, LocalDate issueDate) {
        if (dueDate == null) {
            return null;
        }
        if (issueDate != null && dueDate.isBefore(issueDate)) {
            throw new IllegalArgumentException("Due date cannot be before issue date");
        }
        return dueDate;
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
        this.businessId = validateBusinessId(businessId);
    }

    public UUID getClientId() {
        return clientId;
    }

    public void setClientId(UUID clientId) {
        this.clientId = validateClientId(clientId);
    }

    public UUID getQuoteId() {
        return quoteId;
    }

    public void setQuoteId(UUID quoteId) {
        this.quoteId = quoteId;
    }

    public InvoiceNumber getInvoiceNumber() {
        return invoiceNumber;
    }

    public void setInvoiceNumber(InvoiceNumber invoiceNumber) {
        this.invoiceNumber = validateInvoiceNumber(invoiceNumber);
    }

    public LocalDate getIssueDate() {
        return issueDate;
    }

    public void setIssueDate(LocalDate issueDate) {
        this.issueDate = validateIssueDate(issueDate);
    }

    public LocalDate getDueDate() {
        return dueDate;
    }

    public void setDueDate(LocalDate dueDate) {
        this.dueDate = validateDueDate(dueDate, issueDate);
    }

    public InvoiceStatus getStatus() {
        return status;
    }

    public void setStatus(InvoiceStatus status) {
        this.status = status;
    }

    public Money getSubtotal() {
        return subtotal;
    }

    public void setSubtotal(Money subtotal) {
        this.subtotal = subtotal;
    }

    public Money getTotalVat() {
        return totalVat;
    }

    public void setTotalVat(Money totalVat) {
        this.totalVat = totalVat;
    }

    public Money getTotalAmount() {
        return totalAmount;
    }

    public void setTotalAmount(Money totalAmount) {
        this.totalAmount = totalAmount;
    }

    public Money getPaidAmount() {
        return paidAmount;
    }

    public void setPaidAmount(Money paidAmount) {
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

    public List<InvoiceItem> getItems() {
        return Collections.unmodifiableList(items);
    }

    public void setItems(List<InvoiceItem> items) {
        this.items = items != null ? new ArrayList<>(items) : new ArrayList<>();
        recalculateTotals();
    }

    public List<Payment> getPayments() {
        return Collections.unmodifiableList(payments);
    }

    public void setPayments(List<Payment> payments) {
        this.payments = payments != null ? new ArrayList<>(payments) : new ArrayList<>();
        recalculatePaidAmount();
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

    public LocalDate getLastPaymentDate() {
        return lastPaymentDate;
    }

    public void setLastPaymentDate(LocalDate lastPaymentDate) {
        this.lastPaymentDate = lastPaymentDate;
    }
}
