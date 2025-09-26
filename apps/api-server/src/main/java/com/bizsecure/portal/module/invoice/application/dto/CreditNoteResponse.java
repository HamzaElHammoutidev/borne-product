package com.bizsecure.portal.module.invoice.application.dto;

import com.bizsecure.portal.module.invoice.domain.valueobject.CreditNoteStatus;
import com.bizsecure.portal.module.invoice.domain.valueobject.CreditNoteType;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

/**
 * DTO for credit note response data.
 */
public class CreditNoteResponse {

    private UUID id;
    private UUID businessId;
    private UUID originalInvoiceId;
    private String creditNoteNumber;
    private LocalDate issueDate;
    private String reason;
    private CreditNoteType creditType;
    private CreditNoteStatus status;
    private BigDecimal totalAmount;
    private BigDecimal totalVat;
    private BigDecimal subtotal;
    private String notes;
    private UUID createdBy;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    private LocalDateTime statusChangedAt;
    private UUID statusChangedBy;
    private List<CreditNoteLineResponse> lines;

    // Constructors
    public CreditNoteResponse() {}

    public CreditNoteResponse(UUID id, UUID businessId, UUID originalInvoiceId, String creditNoteNumber,
                            LocalDate issueDate, String reason, CreditNoteType creditType, CreditNoteStatus status,
                            BigDecimal totalAmount, BigDecimal totalVat, BigDecimal subtotal) {
        this.id = id;
        this.businessId = businessId;
        this.originalInvoiceId = originalInvoiceId;
        this.creditNoteNumber = creditNoteNumber;
        this.issueDate = issueDate;
        this.reason = reason;
        this.creditType = creditType;
        this.status = status;
        this.totalAmount = totalAmount;
        this.totalVat = totalVat;
        this.subtotal = subtotal;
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

    public String getCreditNoteNumber() {
        return creditNoteNumber;
    }

    public void setCreditNoteNumber(String creditNoteNumber) {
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

    public BigDecimal getTotalAmount() {
        return totalAmount;
    }

    public void setTotalAmount(BigDecimal totalAmount) {
        this.totalAmount = totalAmount;
    }

    public BigDecimal getTotalVat() {
        return totalVat;
    }

    public void setTotalVat(BigDecimal totalVat) {
        this.totalVat = totalVat;
    }

    public BigDecimal getSubtotal() {
        return subtotal;
    }

    public void setSubtotal(BigDecimal subtotal) {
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

    public List<CreditNoteLineResponse> getLines() {
        return lines;
    }

    public void setLines(List<CreditNoteLineResponse> lines) {
        this.lines = lines;
    }

    // Helper methods
    public double getTotalAmountAsDouble() {
        return totalAmount != null ? totalAmount.doubleValue() : 0.0;
    }

    public double getTotalVatAsDouble() {
        return totalVat != null ? totalVat.doubleValue() : 0.0;
    }

    public double getSubtotalAsDouble() {
        return subtotal != null ? subtotal.doubleValue() : 0.0;
    }

    public String getFormattedTotalAmount() {
        return totalAmount != null ? totalAmount.setScale(2, java.math.RoundingMode.HALF_UP).toString() : "0.00";
    }

    public String getFormattedTotalVat() {
        return totalVat != null ? totalVat.setScale(2, java.math.RoundingMode.HALF_UP).toString() : "0.00";
    }

    public String getFormattedSubtotal() {
        return subtotal != null ? subtotal.setScale(2, java.math.RoundingMode.HALF_UP).toString() : "0.00";
    }

    public boolean isDraft() {
        return status == CreditNoteStatus.DRAFT;
    }

    public boolean isValidated() {
        return status == CreditNoteStatus.VALIDATED;
    }

    public boolean isCancelled() {
        return status == CreditNoteStatus.CANCELLED;
    }

    public boolean isProductReturn() {
        return creditType == CreditNoteType.PRODUCT_RETURN;
    }

    public boolean isFinancialCredit() {
        return creditType == CreditNoteType.FINANCIAL_CREDIT;
    }

    public int getLineCount() {
        return lines != null ? lines.size() : 0;
    }

    public boolean hasLines() {
        return lines != null && !lines.isEmpty();
    }
}
