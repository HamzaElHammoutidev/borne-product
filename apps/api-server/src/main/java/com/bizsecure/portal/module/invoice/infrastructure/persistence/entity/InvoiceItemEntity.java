package com.bizsecure.portal.module.invoice.infrastructure.persistence.entity;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.util.UUID;

@Entity
@Table(name = "invoice_items")
public class InvoiceItemEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "invoice_id", nullable = false)
    private InvoiceEntity invoice;

    @Column(name = "product_id")
    private UUID productId;

    @NotBlank(message = "Item description is required")
    @Size(max = 500, message = "Item description cannot exceed 500 characters")
    @Column(name = "description", nullable = false, length = 500)
    private String description;

    @NotNull(message = "Quantity is required")
    @Column(name = "quantity", nullable = false, precision = 10, scale = 3)
    private BigDecimal quantity;

    @NotNull(message = "Unit price is required")
    @Column(name = "unit_price", nullable = false, precision = 10, scale = 2)
    private BigDecimal unitPrice;

    @Column(name = "vat_rate", nullable = false)
    private int vatRate = 20;

    @NotNull(message = "Line total is required")
    @Column(name = "line_total", nullable = false, precision = 15, scale = 2)
    private BigDecimal lineTotal;

    @Column(name = "sort_order", nullable = false)
    private int sortOrder = 0;

    // Constructors
    public InvoiceItemEntity() {}

    public InvoiceItemEntity(String description, BigDecimal quantity, BigDecimal unitPrice, int vatRate) {
        this.description = description;
        this.quantity = quantity;
        this.unitPrice = unitPrice;
        this.vatRate = vatRate;
        this.lineTotal = calculateLineTotal();
    }

    public InvoiceItemEntity(UUID productId, String description, BigDecimal quantity, 
                            BigDecimal unitPrice, int vatRate) {
        this.productId = productId;
        this.description = description;
        this.quantity = quantity;
        this.unitPrice = unitPrice;
        this.vatRate = vatRate;
        this.lineTotal = calculateLineTotal();
    }

    // Business methods
    public BigDecimal getSubtotal() {
        return unitPrice.multiply(quantity);
    }

    public BigDecimal getVatAmount() {
        BigDecimal subtotal = getSubtotal();
        return subtotal.multiply(BigDecimal.valueOf(vatRate)).divide(BigDecimal.valueOf(100));
    }

    public BigDecimal getTotalWithVat() {
        return getSubtotal().add(getVatAmount());
    }

    private BigDecimal calculateLineTotal() {
        return getTotalWithVat();
    }

    public void updateQuantity(BigDecimal newQuantity) {
        this.quantity = newQuantity;
        this.lineTotal = calculateLineTotal();
    }

    public void updateUnitPrice(BigDecimal newUnitPrice) {
        this.unitPrice = newUnitPrice;
        this.lineTotal = calculateLineTotal();
    }

    public void updateVatRate(int newVatRate) {
        this.vatRate = newVatRate;
        this.lineTotal = calculateLineTotal();
    }

    // Getters and Setters
    public UUID getId() {
        return id;
    }

    public void setId(UUID id) {
        this.id = id;
    }

    public InvoiceEntity getInvoice() {
        return invoice;
    }

    public void setInvoice(InvoiceEntity invoice) {
        this.invoice = invoice;
    }

    public UUID getProductId() {
        return productId;
    }

    public void setProductId(UUID productId) {
        this.productId = productId;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public BigDecimal getQuantity() {
        return quantity;
    }

    public void setQuantity(BigDecimal quantity) {
        this.quantity = quantity;
    }

    public BigDecimal getUnitPrice() {
        return unitPrice;
    }

    public void setUnitPrice(BigDecimal unitPrice) {
        this.unitPrice = unitPrice;
    }

    public int getVatRate() {
        return vatRate;
    }

    public void setVatRate(int vatRate) {
        this.vatRate = vatRate;
    }

    public BigDecimal getLineTotal() {
        return lineTotal;
    }

    public void setLineTotal(BigDecimal lineTotal) {
        this.lineTotal = lineTotal;
    }

    public int getSortOrder() {
        return sortOrder;
    }

    public void setSortOrder(int sortOrder) {
        this.sortOrder = sortOrder;
    }
}
