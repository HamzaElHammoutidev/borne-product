package com.bizsecure.portal.module.invoice.application.dto;

import com.bizsecure.portal.module.invoice.domain.valueobject.CreditNoteType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

/**
 * DTO for creating a partial credit note (specific invoice items).
 */
public class CreatePartialCreditNoteRequest {

    @NotNull(message = "Business ID is required")
    private UUID businessId;

    @NotNull(message = "Original Invoice ID is required")
    private UUID originalInvoiceId;

    @NotNull(message = "Issue date is required")
    private LocalDate issueDate;

    @NotNull(message = "Reason is required")
    @NotBlank(message = "Reason cannot be blank")
    @Size(max = 500, message = "Reason cannot exceed 500 characters")
    private String reason;

    @NotNull(message = "Credit note type is required")
    private CreditNoteType creditType;

    @Size(max = 1000, message = "Notes cannot exceed 1000 characters")
    private String notes;

    @NotNull(message = "Created by user ID is required")
    private UUID createdBy;

    @NotNull(message = "Credit note lines are required")
    private List<CreateCreditNoteLineRequest> lines;

    private boolean restoreStock = true; // Default to true for product returns

    // Constructors
    public CreatePartialCreditNoteRequest() {}

    public CreatePartialCreditNoteRequest(UUID businessId, UUID originalInvoiceId, LocalDate issueDate, 
                                        String reason, CreditNoteType creditType, UUID createdBy, 
                                        List<CreateCreditNoteLineRequest> lines) {
        this.businessId = businessId;
        this.originalInvoiceId = originalInvoiceId;
        this.issueDate = issueDate;
        this.reason = reason;
        this.creditType = creditType;
        this.createdBy = createdBy;
        this.lines = lines;
    }

    // Getters and Setters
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

    public List<CreateCreditNoteLineRequest> getLines() {
        return lines;
    }

    public void setLines(List<CreateCreditNoteLineRequest> lines) {
        this.lines = lines;
    }

    public boolean isRestoreStock() {
        return restoreStock;
    }

    public void setRestoreStock(boolean restoreStock) {
        this.restoreStock = restoreStock;
    }
}
