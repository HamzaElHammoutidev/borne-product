package com.bizsecure.portal.entity;

import jakarta.persistence.*;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "products")
public class Product extends BaseEntity {

    @Column(name = "business_id", nullable = false)
    private java.util.UUID businessId;

    @Column(name = "category_id")
    private java.util.UUID categoryId;

    @NotBlank(message = "Product name is required")
    @Size(max = 255, message = "Product name must not exceed 255 characters")
    @Column(name = "name", nullable = false)
    private String name;

    @Size(max = 100, message = "Product code must not exceed 100 characters")
    @Column(name = "code", length = 100)
    private String code;

    @Column(name = "description", columnDefinition = "TEXT")
    private String description;

    @DecimalMin(value = "0.0", inclusive = false, message = "Unit price must be greater than 0")
    @Column(name = "unit_price", nullable = false, precision = 10, scale = 2)
    private BigDecimal unitPrice;

    @Size(max = 50, message = "Unit must not exceed 50 characters")
    @Column(name = "unit", length = 50)
    private String unit = "piece";

    @Min(value = 0, message = "Stock quantity must be at least 0")
    @Column(name = "stock_quantity")
    private Integer stockQuantity = 0;

    @Column(name = "is_active")
    private Boolean isActive = true;

    @Enumerated(EnumType.STRING)
    @Column(name = "type")
    private ProductType type;

    @Column(name = "vat_rate")
    private Integer vatRate;

    @Column(name = "cost_price", precision = 10, scale = 2)
    private BigDecimal costPrice;

    @Column(name = "stock_alert_threshold")
    private Integer stockAlertThreshold;

    // Relationships
    // Business relationship removed - use businessId field directly
    // @ManyToOne(fetch = FetchType.LAZY)
    // @JoinColumn(name = "business_id", insertable = false, updatable = false)
    // private Business business;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "category_id", insertable = false, updatable = false)
    private ProductCategory category;

    // TODO: Uncomment when StockMovement entity is created
    // @OneToMany(mappedBy = "product", cascade = CascadeType.ALL, fetch = FetchType.LAZY)
    // private List<StockMovement> stockMovements = new ArrayList<>();

    // TODO: Uncomment when QuoteItem entity is created
    // @OneToMany(mappedBy = "product", cascade = CascadeType.ALL, fetch = FetchType.LAZY)
    // private List<QuoteItem> quoteItems = new ArrayList<>();

    // TODO: Uncomment when InvoiceItem entity is created
    // @OneToMany(mappedBy = "product", cascade = CascadeType.ALL, fetch = FetchType.LAZY)
    // private List<InvoiceItem> invoiceItems = new ArrayList<>();

    // Constructors
    public Product() {}

    public Product(String name, BigDecimal unitPrice, java.util.UUID businessId) {
        this.name = name;
        this.unitPrice = unitPrice;
        this.businessId = businessId;
    }

    // Getters and Setters
    public java.util.UUID getBusinessId() {
        return businessId;
    }

    public void setBusinessId(java.util.UUID businessId) {
        this.businessId = businessId;
    }

    public java.util.UUID getCategoryId() {
        return categoryId;
    }

    public void setCategoryId(java.util.UUID categoryId) {
        this.categoryId = categoryId;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getCode() {
        return code;
    }

    public void setCode(String code) {
        this.code = code;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public BigDecimal getUnitPrice() {
        return unitPrice;
    }

    public void setUnitPrice(BigDecimal unitPrice) {
        this.unitPrice = unitPrice;
    }

    public String getUnit() {
        return unit;
    }

    public void setUnit(String unit) {
        this.unit = unit;
    }

    public Integer getStockQuantity() {
        return stockQuantity;
    }

    public void setStockQuantity(Integer stockQuantity) {
        this.stockQuantity = stockQuantity;
    }

    public Boolean getIsActive() {
        return isActive;
    }

    public void setIsActive(Boolean isActive) {
        this.isActive = isActive;
    }

    // Business relationship removed - use businessId field directly
    // public Business getBusiness() {
    //     return business;
    // }

    // public void setBusiness(Business business) {
    //     this.business = business;
    // }

    public ProductCategory getCategory() {
        return category;
    }

    public void setCategory(ProductCategory category) {
        this.category = category;
    }

    // TODO: Uncomment when StockMovement entity is created
    // public List<StockMovement> getStockMovements() {
    //     return stockMovements;
    // }

    // public void setStockMovements(List<StockMovement> stockMovements) {
    //     this.stockMovements = stockMovements;
    // }

    // TODO: Uncomment when QuoteItem entity is created
    // public List<QuoteItem> getQuoteItems() {
    //     return quoteItems;
    // }

    // public void setQuoteItems(List<QuoteItem> quoteItems) {
    //     this.quoteItems = quoteItems;
    // }

    // TODO: Uncomment when InvoiceItem entity is created
    // public List<InvoiceItem> getInvoiceItems() {
    //     return invoiceItems;
    // }

    // public void setInvoiceItems(List<InvoiceItem> invoiceItems) {
    //     this.invoiceItems = invoiceItems;
    // }

    // Additional setter methods for seeder compatibility
    public void setPrice(Double price) {
        this.unitPrice = price != null ? BigDecimal.valueOf(price) : null;
    }

    public void setCurrency(String currency) {
        // Store currency information in description for now
        if (this.description == null) {
            this.description = "Currency: " + currency;
        } else {
            this.description += "\nCurrency: " + currency;
        }
    }

    public void setCategory(String categoryName) {
        // This method should accept a ProductCategory object, but for seeder compatibility
        // we'll store the category name in description
        if (this.description == null) {
            this.description = "Category: " + categoryName;
        } else {
            this.description += "\nCategory: " + categoryName;
        }
    }

    public ProductType getType() {
        return type;
    }

    public void setType(ProductType type) {
        this.type = type;
    }

    public Integer getVatRate() {
        return vatRate;
    }

    public void setVatRate(Integer vatRate) {
        this.vatRate = vatRate;
    }

    public BigDecimal getCostPrice() {
        return costPrice;
    }

    public void setCostPrice(BigDecimal costPrice) {
        this.costPrice = costPrice;
    }

    public Integer getStockAlertThreshold() {
        return stockAlertThreshold;
    }

    public void setStockAlertThreshold(Integer stockAlertThreshold) {
        this.stockAlertThreshold = stockAlertThreshold;
    }

    public BigDecimal calculateProfitMargin() {
        if (costPrice == null || unitPrice == null) {
            return BigDecimal.ZERO;
        }
        return unitPrice.subtract(costPrice);
    }

    public BigDecimal calculateProfitMarginPercentage() {
        if (costPrice == null || unitPrice == null || costPrice.compareTo(BigDecimal.ZERO) == 0) {
            return BigDecimal.ZERO;
        }
        BigDecimal profit = unitPrice.subtract(costPrice);
        return profit.divide(costPrice, 4, BigDecimal.ROUND_HALF_UP).multiply(BigDecimal.valueOf(100));
    }
}
