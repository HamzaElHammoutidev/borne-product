package com.bizsecure.portal.module.invoice.domain.valueobject;

import java.util.Arrays;
import java.util.List;

public enum InvoiceStatus {
    DRAFT("draft", "Brouillon"),
    SENT("sent", "Envoyée"),
    PAID("paid", "Payée"),
    PARTIALLY_PAID("partially_paid", "Partiellement payée"),
    OVERDUE("overdue", "En retard"),
    CANCELLED("cancelled", "Annulée"),
    CREDIT_NOTE("credit_note", "Avoir"),
    ARCHIVED("archived", "Archivée");

    private final String code;
    private final String displayName;

    InvoiceStatus(String code, String displayName) {
        this.code = code;
        this.displayName = displayName;
    }

    public String getCode() {
        return code;
    }

    public String getDisplayName() {
        return displayName;
    }

    public static InvoiceStatus fromCode(String code) {
        return Arrays.stream(values())
                .filter(status -> status.code.equals(code))
                .findFirst()
                .orElseThrow(() -> new IllegalArgumentException("Invalid invoice status code: " + code));
    }

    public static List<InvoiceStatus> getActiveStatuses() {
        return Arrays.asList(DRAFT, SENT, PAID, PARTIALLY_PAID, OVERDUE);
    }

    public static List<InvoiceStatus> getFinalStatuses() {
        return Arrays.asList(PAID, CANCELLED, CREDIT_NOTE, ARCHIVED);
    }

    public boolean isActive() {
        return getActiveStatuses().contains(this);
    }

    public boolean isFinal() {
        return getFinalStatuses().contains(this);
    }

    public boolean canTransitionTo(InvoiceStatus newStatus) {
        switch (this) {
            case DRAFT:
                return newStatus == SENT || newStatus == CANCELLED;
            case SENT:
                return newStatus == PAID || newStatus == PARTIALLY_PAID || newStatus == OVERDUE || newStatus == CANCELLED;
            case PAID:
                return newStatus == CREDIT_NOTE || newStatus == ARCHIVED;
            case PARTIALLY_PAID:
                return newStatus == PAID || newStatus == OVERDUE || newStatus == CANCELLED;
            case OVERDUE:
                return newStatus == PAID || newStatus == PARTIALLY_PAID || newStatus == CANCELLED;
            case CANCELLED:
            case CREDIT_NOTE:
            case ARCHIVED:
                return false;
            default:
                return false;
        }
    }

    @Override
    public String toString() {
        return code;
    }
}
