package com.bizsecure.portal.module.invoice.infrastructure.persistence.entity;

import com.bizsecure.portal.entity.BaseEntity;
import jakarta.persistence.*;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Data;
import lombok.EqualsAndHashCode;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Entity
@Table(name = "credit_notes")
@Data
@EqualsAndHashCode(callSuper = true)
public class CreditNoteEntity extends BaseEntity {

    @Column(name = "business_id", nullable = false)
    private UUID businessId;

    @Column(name = "original_invoice_id", nullable = false)
    private UUID originalInvoiceId;

    @NotBlank(message = "Credit note number is required")
    @Size(max = 50, message = "Credit note number cannot exceed 50 characters")
    @Column(name = "credit_note_number", nullable = false, length = 50, unique = true)
    private String creditNoteNumber;

    @NotNull(message = "Issue date is required")
    @Column(name = "issue_date", nullable = false)
    private LocalDate issueDate;

    @NotBlank(message = "Reason is required")
    @Size(max = 2000, message = "Reason cannot exceed 2000 characters")
    @Column(name = "reason", nullable = false, columnDefinition = "TEXT")
    private String reason;

    @NotNull(message = "Credit type is required")
    @Enumerated(EnumType.STRING)
    @Column(name = "credit_type", nullable = false, length = 20)
    private CreditType creditType;

    @NotNull(message = "Status is required")
    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 20)
    private Status status = Status.DRAFT;

    @NotNull(message = "Total amount is required")
    @Column(name = "total_amount", nullable = false, precision = 15, scale = 2)
    private BigDecimal totalAmount = BigDecimal.ZERO;

    @NotNull(message = "Total VAT is required")
    @Column(name = "total_vat", nullable = false, precision = 15, scale = 2)
    private BigDecimal totalVat = BigDecimal.ZERO;

    @NotNull(message = "Subtotal is required")
    @Column(name = "subtotal", nullable = false, precision = 15, scale = 2)
    private BigDecimal subtotal = BigDecimal.ZERO;

    @Size(max = 2000, message = "Notes cannot exceed 2000 characters")
    @Column(name = "notes", columnDefinition = "TEXT")
    private String notes;

    @Column(name = "created_by", nullable = false)
    private UUID createdBy;

    @Column(name = "status_changed_at")
    private LocalDateTime statusChangedAt;

    @Column(name = "status_changed_by")
    private UUID statusChangedBy;

    // Relationships
    @OneToMany(mappedBy = "creditNote", cascade = CascadeType.ALL, fetch = FetchType.LAZY, orphanRemoval = true)
    @OrderBy("sortOrder ASC")
    private List<CreditNoteLineEntity> lines = new ArrayList<>();

    // Enums
    public enum CreditType {
        PRODUCT_RETURN("product_return", "Retour Produit"),
        FINANCIAL_CREDIT("financial_credit", "Crédit Financier");

        private final String code;
        private final String displayName;

        CreditType(String code, String displayName) {
            this.code = code;
            this.displayName = displayName;
        }

        public String getCode() {
            return code;
        }

        public String getDisplayName() {
            return displayName;
        }

        public static CreditType fromCode(String code) {
            for (CreditType type : values()) {
                if (type.code.equals(code)) {
                    return type;
                }
            }
            throw new IllegalArgumentException("Invalid credit type code: " + code);
        }
    }

    public enum Status {
        DRAFT("draft", "Brouillon"),
        VALIDATED("validated", "Validé"),
        CANCELLED("cancelled", "Annulé");

        private final String code;
        private final String displayName;

        Status(String code, String displayName) {
            this.code = code;
            this.displayName = displayName;
        }

        public String getCode() {
            return code;
        }

        public String getDisplayName() {
            return displayName;
        }

        public static Status fromCode(String code) {
            for (Status status : values()) {
                if (status.code.equals(code)) {
                    return status;
                }
            }
            throw new IllegalArgumentException("Invalid status code: " + code);
        }
    }

    // Constructors
    public CreditNoteEntity() {}

    public CreditNoteEntity(UUID businessId, UUID originalInvoiceId, String creditNoteNumber, 
                           LocalDate issueDate, String reason, CreditType creditType) {
        this.businessId = businessId;
        this.originalInvoiceId = originalInvoiceId;
        this.creditNoteNumber = creditNoteNumber;
        this.issueDate = issueDate;
        this.reason = reason;
        this.creditType = creditType;
    }

    // Business methods
    /**
     * Add a line to the credit note
     */
    public void addLine(CreditNoteLineEntity line) {
        lines.add(line);
        line.setCreditNote(this);
    }

    /**
     * Remove a line from the credit note
     */
    public void removeLine(CreditNoteLineEntity line) {
        lines.remove(line);
        line.setCreditNote(null);
    }

    /**
     * Check if credit note can be modified
     */
    public boolean canModify() {
        return status == Status.DRAFT;
    }

    /**
     * Check if credit note can be cancelled
     */
    public boolean canCancel() {
        return status == Status.DRAFT || status == Status.VALIDATED;
    }

    /**
     * Get formatted total amount
     */
    public String getFormattedTotalAmount() {
        return totalAmount != null ? totalAmount.setScale(2, java.math.RoundingMode.HALF_UP).toString() : "0.00";
    }

    /**
     * Get line count
     */
    public int getLineCount() {
        return lines != null ? lines.size() : 0;
    }
}
