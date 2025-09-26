package com.bizsecure.portal.module.invoice.application.dto;

import java.math.BigDecimal;

/**
 * DTO for credit note statistics.
 */
public class CreditNoteStatistics {

    private long totalCreditNotes;
    private long draftCreditNotes;
    private long validatedCreditNotes;
    private long cancelledCreditNotes;
    private long productReturnCreditNotes;
    private long financialCreditNotes;
    private BigDecimal totalAmount;
    private BigDecimal totalVat;
    private BigDecimal subtotal;

    // Constructors
    public CreditNoteStatistics() {
        this.totalAmount = BigDecimal.ZERO;
        this.totalVat = BigDecimal.ZERO;
        this.subtotal = BigDecimal.ZERO;
    }

    public CreditNoteStatistics(long totalCreditNotes, long draftCreditNotes, long validatedCreditNotes, 
                              long cancelledCreditNotes, long productReturnCreditNotes, 
                              long financialCreditNotes, BigDecimal totalAmount, BigDecimal totalVat, 
                              BigDecimal subtotal) {
        this.totalCreditNotes = totalCreditNotes;
        this.draftCreditNotes = draftCreditNotes;
        this.validatedCreditNotes = validatedCreditNotes;
        this.cancelledCreditNotes = cancelledCreditNotes;
        this.productReturnCreditNotes = productReturnCreditNotes;
        this.financialCreditNotes = financialCreditNotes;
        this.totalAmount = totalAmount != null ? totalAmount : BigDecimal.ZERO;
        this.totalVat = totalVat != null ? totalVat : BigDecimal.ZERO;
        this.subtotal = subtotal != null ? subtotal : BigDecimal.ZERO;
    }

    // Getters and Setters
    public long getTotalCreditNotes() {
        return totalCreditNotes;
    }

    public void setTotalCreditNotes(long totalCreditNotes) {
        this.totalCreditNotes = totalCreditNotes;
    }

    public long getDraftCreditNotes() {
        return draftCreditNotes;
    }

    public void setDraftCreditNotes(long draftCreditNotes) {
        this.draftCreditNotes = draftCreditNotes;
    }

    public long getValidatedCreditNotes() {
        return validatedCreditNotes;
    }

    public void setValidatedCreditNotes(long validatedCreditNotes) {
        this.validatedCreditNotes = validatedCreditNotes;
    }

    public long getCancelledCreditNotes() {
        return cancelledCreditNotes;
    }

    public void setCancelledCreditNotes(long cancelledCreditNotes) {
        this.cancelledCreditNotes = cancelledCreditNotes;
    }

    public long getProductReturnCreditNotes() {
        return productReturnCreditNotes;
    }

    public void setProductReturnCreditNotes(long productReturnCreditNotes) {
        this.productReturnCreditNotes = productReturnCreditNotes;
    }

    public long getFinancialCreditNotes() {
        return financialCreditNotes;
    }

    public void setFinancialCreditNotes(long financialCreditNotes) {
        this.financialCreditNotes = financialCreditNotes;
    }

    public BigDecimal getTotalAmount() {
        return totalAmount;
    }

    public void setTotalAmount(BigDecimal totalAmount) {
        this.totalAmount = totalAmount != null ? totalAmount : BigDecimal.ZERO;
    }

    public BigDecimal getTotalVat() {
        return totalVat;
    }

    public void setTotalVat(BigDecimal totalVat) {
        this.totalVat = totalVat != null ? totalVat : BigDecimal.ZERO;
    }

    public BigDecimal getSubtotal() {
        return subtotal;
    }

    public void setSubtotal(BigDecimal subtotal) {
        this.subtotal = subtotal != null ? subtotal : BigDecimal.ZERO;
    }

    // Helper methods
    public double getTotalAmountAsDouble() {
        return totalAmount.doubleValue();
    }

    public double getTotalVatAsDouble() {
        return totalVat.doubleValue();
    }

    public double getSubtotalAsDouble() {
        return subtotal.doubleValue();
    }

    public long getActiveCreditNotes() {
        return draftCreditNotes + validatedCreditNotes;
    }

    public long getFinalCreditNotes() {
        return cancelledCreditNotes;
    }
}
