package com.bizsecure.portal.module.invoice.application.dto;

import com.bizsecure.portal.module.invoice.domain.valueobject.CreditNoteType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

/**
 * DTO for updating an existing credit note.
 */
public class UpdateCreditNoteRequest {

    @NotNull(message = "Business ID is required")
    private UUID businessId;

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

    private List<UpdateCreditNoteLineRequest> lines;

    // Constructors
    public UpdateCreditNoteRequest() {}

    public UpdateCreditNoteRequest(UUID businessId, LocalDate issueDate, String reason, 
                                 CreditNoteType creditType, String notes) {
        this.businessId = businessId;
        this.issueDate = issueDate;
        this.reason = reason;
        this.creditType = creditType;
        this.notes = notes;
    }

    // Getters and Setters
    public UUID getBusinessId() {
        return businessId;
    }

    public void setBusinessId(UUID businessId) {
        this.businessId = businessId;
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

    public List<UpdateCreditNoteLineRequest> getLines() {
        return lines;
    }

    public void setLines(List<UpdateCreditNoteLineRequest> lines) {
        this.lines = lines;
    }
}
