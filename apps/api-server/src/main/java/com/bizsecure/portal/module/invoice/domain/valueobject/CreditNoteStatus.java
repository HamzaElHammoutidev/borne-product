package com.bizsecure.portal.module.invoice.domain.valueobject;

import java.util.Arrays;
import java.util.List;

/**
 * Enum representing the status of a credit note
 */
public enum CreditNoteStatus {
    
    DRAFT("draft", "Brouillon", "Credit note is being prepared"),
    VALIDATED("validated", "Validé", "Credit note has been validated and is active"),
    CANCELLED("cancelled", "Annulé", "Credit note has been cancelled");
    
    private final String code;
    private final String displayName;
    private final String description;
    
    CreditNoteStatus(String code, String displayName, String description) {
        this.code = code;
        this.displayName = displayName;
        this.description = description;
    }
    
    public String getCode() {
        return code;
    }
    
    public String getDisplayName() {
        return displayName;
    }
    
    public String getDescription() {
        return description;
    }
    
    /**
     * Get status from code
     */
    public static CreditNoteStatus fromCode(String code) {
        return Arrays.stream(values())
                .filter(status -> status.code.equals(code))
                .findFirst()
                .orElseThrow(() -> new IllegalArgumentException("Invalid credit note status code: " + code));
    }
    
    /**
     * Check if this status allows transition to another status
     */
    public boolean canTransitionTo(CreditNoteStatus newStatus) {
        if (newStatus == null) {
            return false;
        }
        
        switch (this) {
            case DRAFT:
                return newStatus == VALIDATED || newStatus == CANCELLED;
            case VALIDATED:
                return newStatus == CANCELLED; // Can only cancel a validated credit note
            case CANCELLED:
                return false; // Cannot transition from cancelled status
            default:
                return false;
        }
    }
    
    /**
     * Get all active statuses (not cancelled)
     */
    public static List<CreditNoteStatus> getActiveStatuses() {
        return Arrays.asList(DRAFT, VALIDATED);
    }
    
    /**
     * Get all final statuses
     */
    public static List<CreditNoteStatus> getFinalStatuses() {
        return Arrays.asList(VALIDATED, CANCELLED);
    }
    
    /**
     * Check if this is an active status
     */
    public boolean isActive() {
        return this == DRAFT || this == VALIDATED;
    }
    
    /**
     * Check if this is a final status
     */
    public boolean isFinal() {
        return this == VALIDATED || this == CANCELLED;
    }
    
    /**
     * Check if this status allows modifications
     */
    public boolean allowsModification() {
        return this == DRAFT;
    }
    
    /**
     * Check if this status allows cancellation
     */
    public boolean allowsCancellation() {
        return this == DRAFT || this == VALIDATED;
    }
}
