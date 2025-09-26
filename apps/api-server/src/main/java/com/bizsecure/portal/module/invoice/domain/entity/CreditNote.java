package com.bizsecure.portal.module.invoice.domain.entity;

import com.bizsecure.portal.module.invoice.domain.valueobject.CreditNoteNumber;
import com.bizsecure.portal.module.invoice.domain.valueobject.CreditNoteStatus;
import com.bizsecure.portal.module.invoice.domain.valueobject.CreditNoteType;
import com.bizsecure.portal.module.invoice.domain.valueobject.Money;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Objects;
import java.util.UUID;

/**
 * Domain entity representing a credit note (avoir)
 */
public class CreditNote {
    
    private UUID id;
    private UUID businessId;
    private UUID originalInvoiceId;
    private CreditNoteNumber creditNoteNumber;
    private LocalDate issueDate;
    private String reason;
    private CreditNoteType creditType;
    private CreditNoteStatus status;
    private Money totalAmount;
    private Money totalVat;
    private Money subtotal;
    private String notes;
    private UUID createdBy;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    private LocalDateTime statusChangedAt;
    private UUID statusChangedBy;
    
    // Relationships
    private List<CreditNoteLine> lines = new ArrayList<>();
    
    // Constructors
    public CreditNote() {
        this.status = CreditNoteStatus.DRAFT;
        this.totalAmount = Money.zero();
        this.totalVat = Money.zero();
        this.subtotal = Money.zero();
        this.createdAt = LocalDateTime.now();
        this.updatedAt = LocalDateTime.now();
    }
    
    public CreditNote(UUID businessId, UUID originalInvoiceId, CreditNoteNumber creditNoteNumber, 
                     LocalDate issueDate, String reason, CreditNoteType creditType) {
        this();
        this.businessId = businessId;
        this.originalInvoiceId = originalInvoiceId;
        this.creditNoteNumber = creditNoteNumber;
        this.issueDate = issueDate;
        this.reason = reason;
        this.creditType = creditType;
    }
    
    /**
     * Add a line item to the credit note
     */
    public void addLine(CreditNoteLine line) {
        if (line == null) {
            throw new IllegalArgumentException("Credit note line cannot be null");
        }
        
        if (!canAddLine()) {
            throw new IllegalStateException("Cannot add line to credit note with status: " + status);
        }
        
        line.setCreditNoteId(this.id);
        lines.add(line);
        recalculateTotals();
        updatedAt = LocalDateTime.now();
    }
    
    /**
     * Remove a line item from the credit note
     */
    public void removeLine(CreditNoteLine line) {
        if (line == null) {
            throw new IllegalArgumentException("Credit note line cannot be null");
        }
        
        if (!canModifyLines()) {
            throw new IllegalStateException("Cannot remove line from credit note with status: " + status);
        }
        
        if (lines.remove(line)) {
            line.setCreditNoteId(null);
            recalculateTotals();
            updatedAt = LocalDateTime.now();
        }
    }
    
    /**
     * Recalculate totals based on line items
     */
    public void recalculateTotals() {
        subtotal = lines.stream()
                .map(CreditNoteLine::getLineTotal)
                .reduce(Money.zero(), Money::add);
        
        totalVat = lines.stream()
                .map(CreditNoteLine::getVatAmount)
                .reduce(Money.zero(), Money::add);
        
        totalAmount = subtotal.add(totalVat);
    }
    
    /**
     * Update the status of the credit note
     */
    public void updateStatus(CreditNoteStatus newStatus, UUID userId) {
        if (newStatus == null) {
            throw new IllegalArgumentException("New status cannot be null");
        }
        
        if (!status.canTransitionTo(newStatus)) {
            throw new IllegalStateException("Cannot transition from " + status + " to " + newStatus);
        }
        
        CreditNoteStatus oldStatus = this.status;
        this.status = newStatus;
        this.statusChangedAt = LocalDateTime.now();
        this.statusChangedBy = userId;
        this.updatedAt = LocalDateTime.now();
        
        // Log status change
        System.out.println("Credit note " + creditNoteNumber + " status changed from " + oldStatus + " to " + newStatus + " by user " + userId);
    }
    
    /**
     * Validate the credit note
     */
    public void validate(UUID userId) {
        if (status != CreditNoteStatus.DRAFT) {
            throw new IllegalStateException("Only draft credit notes can be validated");
        }
        
        if (lines.isEmpty()) {
            throw new IllegalStateException("Cannot validate credit note without line items");
        }
        
        // Validate all line items
        for (CreditNoteLine line : lines) {
            if (!line.isValid()) {
                throw new IllegalStateException("Invalid line item: " + line.getDescription());
            }
        }
        
        updateStatus(CreditNoteStatus.VALIDATED, userId);
    }
    
    /**
     * Cancel the credit note
     */
    public void cancel(UUID userId) {
        if (!status.allowsCancellation()) {
            throw new IllegalStateException("Cannot cancel credit note with status: " + status);
        }
        
        updateStatus(CreditNoteStatus.CANCELLED, userId);
    }
    
    /**
     * Check if the credit note can be modified
     */
    public boolean canModifyLines() {
        return status.allowsModification();
    }
    
    /**
     * Check if lines can be added
     */
    public boolean canAddLine() {
        return status == CreditNoteStatus.DRAFT;
    }
    
    /**
     * Check if the credit note is valid
     */
    public boolean isValid() {
        return businessId != null &&
               originalInvoiceId != null &&
               creditNoteNumber != null &&
               issueDate != null &&
               reason != null && !reason.trim().isEmpty() &&
               creditType != null &&
               status != null &&
               !lines.isEmpty() &&
               lines.stream().allMatch(CreditNoteLine::isValid);
    }
    
    /**
     * Get the number of line items
     */
    public int getLineCount() {
        return lines.size();
    }
    
    /**
     * Check if the credit note has line items
     */
    public boolean hasLines() {
        return !lines.isEmpty();
    }
    
    /**
     * Get formatted total amount string
     */
    public String getFormattedTotalAmount() {
        return totalAmount != null ? totalAmount.getAmount().setScale(2, java.math.RoundingMode.HALF_UP).toString() : "0.00";
    }
    
    /**
     * Get formatted subtotal string
     */
    public String getFormattedSubtotal() {
        return subtotal != null ? subtotal.getAmount().setScale(2, java.math.RoundingMode.HALF_UP).toString() : "0.00";
    }
    
    /**
     * Get formatted VAT total string
     */
    public String getFormattedTotalVat() {
        return totalVat != null ? totalVat.getAmount().setScale(2, java.math.RoundingMode.HALF_UP).toString() : "0.00";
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
    
    public UUID getOriginalInvoiceId() {
        return originalInvoiceId;
    }
    
    public void setOriginalInvoiceId(UUID originalInvoiceId) {
        this.originalInvoiceId = originalInvoiceId;
    }
    
    public CreditNoteNumber getCreditNoteNumber() {
        return creditNoteNumber;
    }
    
    public void setCreditNoteNumber(CreditNoteNumber creditNoteNumber) {
        this.creditNoteNumber = creditNoteNumber;
    }
    
    public LocalDate getIssueDate() {
        return issueDate;
    }
    
    public void setIssueDate(LocalDate issueDate) {
        this.issueDate = issueDate;
    }
    
    public String getReason() {
        return reason;
    }
    
    public void setReason(String reason) {
        this.reason = reason;
    }
    
    public CreditNoteType getCreditType() {
        return creditType;
    }
    
    public void setCreditType(CreditNoteType creditType) {
        this.creditType = creditType;
    }
    
    public CreditNoteStatus getStatus() {
        return status;
    }
    
    public void setStatus(CreditNoteStatus status) {
        this.status = status;
    }
    
    public Money getTotalAmount() {
        return totalAmount;
    }
    
    public void setTotalAmount(Money totalAmount) {
        this.totalAmount = totalAmount;
    }
    
    public Money getTotalVat() {
        return totalVat;
    }
    
    public void setTotalVat(Money totalVat) {
        this.totalVat = totalVat;
    }
    
    public Money getSubtotal() {
        return subtotal;
    }
    
    public void setSubtotal(Money subtotal) {
        this.subtotal = subtotal;
    }
    
    public String getNotes() {
        return notes;
    }
    
    public void setNotes(String notes) {
        this.notes = notes;
    }
    
    public UUID getCreatedBy() {
        return createdBy;
    }
    
    public void setCreatedBy(UUID createdBy) {
        this.createdBy = createdBy;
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
    
    public List<CreditNoteLine> getLines() {
        return new ArrayList<>(lines);
    }
    
    public void setLines(List<CreditNoteLine> lines) {
        this.lines = lines != null ? new ArrayList<>(lines) : new ArrayList<>();
        recalculateTotals();
    }
    
    @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (o == null || getClass() != o.getClass()) return false;
        CreditNote that = (CreditNote) o;
        return Objects.equals(id, that.id);
    }
    
    @Override
    public int hashCode() {
        return Objects.hash(id);
    }
    
    @Override
    public String toString() {
        return "CreditNote{" +
                "id=" + id +
                ", creditNoteNumber=" + creditNoteNumber +
                ", status=" + status +
                ", totalAmount=" + totalAmount +
                ", lineCount=" + lines.size() +
                '}';
    }
}
