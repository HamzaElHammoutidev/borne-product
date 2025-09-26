package com.bizsecure.portal.module.invoice.domain.valueobject;

import java.util.Arrays;

/**
 * Enum representing the type of credit note
 */
public enum CreditNoteType {
    
    PRODUCT_RETURN("product_return", "Retour Produit", "Credit note for product returns with stock impact"),
    FINANCIAL_CREDIT("financial_credit", "Crédit Financier", "Credit note for financial adjustments without stock impact");
    
    private final String code;
    private final String displayName;
    private final String description;
    
    CreditNoteType(String code, String displayName, String description) {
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
     * Get type from code
     */
    public static CreditNoteType fromCode(String code) {
        return Arrays.stream(values())
                .filter(type -> type.code.equals(code))
                .findFirst()
                .orElseThrow(() -> new IllegalArgumentException("Invalid credit note type code: " + code));
    }
    
    /**
     * Check if this type requires stock management
     */
    public boolean requiresStockManagement() {
        return this == PRODUCT_RETURN;
    }
    
    /**
     * Check if this type is for product returns
     */
    public boolean isProductReturn() {
        return this == PRODUCT_RETURN;
    }
    
    /**
     * Check if this type is for financial credit
     */
    public boolean isFinancialCredit() {
        return this == FINANCIAL_CREDIT;
    }
}
