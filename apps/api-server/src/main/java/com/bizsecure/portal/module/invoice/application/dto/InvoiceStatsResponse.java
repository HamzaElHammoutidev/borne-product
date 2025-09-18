package com.bizsecure.portal.module.invoice.application.dto;

import java.math.BigDecimal;

public class InvoiceStatsResponse {
    
    private long totalInvoices;
    private long draftInvoices;
    private long sentInvoices;
    private long paidInvoices;
    private long overdueInvoices;
    private long cancelledInvoices;
    private long archivedInvoices;
    
    private BigDecimal totalRevenue;
    private BigDecimal paidAmount;
    private BigDecimal outstandingAmount;
    private BigDecimal overdueAmount;
    
    private double averageInvoiceValue;
    private double paymentRate;
    
    // Constructors
    public InvoiceStatsResponse() {}
    
    public InvoiceStatsResponse(long totalInvoices, BigDecimal totalRevenue, BigDecimal paidAmount) {
        this.totalInvoices = totalInvoices;
        this.totalRevenue = totalRevenue;
        this.paidAmount = paidAmount;
        this.outstandingAmount = totalRevenue.subtract(paidAmount);
    }
    
    // Getters and Setters
    public long getTotalInvoices() {
        return totalInvoices;
    }
    
    public void setTotalInvoices(long totalInvoices) {
        this.totalInvoices = totalInvoices;
    }
    
    public long getDraftInvoices() {
        return draftInvoices;
    }
    
    public void setDraftInvoices(long draftInvoices) {
        this.draftInvoices = draftInvoices;
    }
    
    public long getSentInvoices() {
        return sentInvoices;
    }
    
    public void setSentInvoices(long sentInvoices) {
        this.sentInvoices = sentInvoices;
    }
    
    public long getPaidInvoices() {
        return paidInvoices;
    }
    
    public void setPaidInvoices(long paidInvoices) {
        this.paidInvoices = paidInvoices;
    }
    
    public long getOverdueInvoices() {
        return overdueInvoices;
    }
    
    public void setOverdueInvoices(long overdueInvoices) {
        this.overdueInvoices = overdueInvoices;
    }
    
    public long getCancelledInvoices() {
        return cancelledInvoices;
    }
    
    public void setCancelledInvoices(long cancelledInvoices) {
        this.cancelledInvoices = cancelledInvoices;
    }
    
    public long getArchivedInvoices() {
        return archivedInvoices;
    }
    
    public void setArchivedInvoices(long archivedInvoices) {
        this.archivedInvoices = archivedInvoices;
    }
    
    public BigDecimal getTotalRevenue() {
        return totalRevenue;
    }
    
    public void setTotalRevenue(BigDecimal totalRevenue) {
        this.totalRevenue = totalRevenue;
    }
    
    public BigDecimal getPaidAmount() {
        return paidAmount;
    }
    
    public void setPaidAmount(BigDecimal paidAmount) {
        this.paidAmount = paidAmount;
    }
    
    public BigDecimal getOutstandingAmount() {
        return outstandingAmount;
    }
    
    public void setOutstandingAmount(BigDecimal outstandingAmount) {
        this.outstandingAmount = outstandingAmount;
    }
    
    public BigDecimal getOverdueAmount() {
        return overdueAmount;
    }
    
    public void setOverdueAmount(BigDecimal overdueAmount) {
        this.overdueAmount = overdueAmount;
    }
    
    public double getAverageInvoiceValue() {
        return averageInvoiceValue;
    }
    
    public void setAverageInvoiceValue(double averageInvoiceValue) {
        this.averageInvoiceValue = averageInvoiceValue;
    }
    
    public double getPaymentRate() {
        return paymentRate;
    }
    
    public void setPaymentRate(double paymentRate) {
        this.paymentRate = paymentRate;
    }
}
