package com.bizsecure.portal.entity;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "product_categories")
public class ProductCategory extends BaseEntity {

    @Column(name = "business_id", nullable = false)
    private java.util.UUID businessId;

    @NotBlank(message = "Category name is required")
    @Size(max = 100, message = "Category name must not exceed 100 characters")
    @Column(name = "name", nullable = false, length = 100)
    private String name;

    @Column(name = "description", columnDefinition = "TEXT")
    private String description;
    
    @Size(max = 20, message = "Category code must not exceed 20 characters")
    @Column(name = "code", length = 20)
    private String code;
    
    @Column(name = "parent_id")
    private java.util.UUID parentId;
    
    @Column(name = "sort_order")
    private Integer sortOrder = 0;
    
    @Column(name = "is_active", nullable = false)
    private Boolean isActive = true;
    
    @Size(max = 100, message = "Icon must not exceed 100 characters")
    @Column(name = "icon", length = 100)
    private String icon;
    
    @Size(max = 20, message = "Color must not exceed 20 characters")
    @Column(name = "color", length = 20)
    private String color;
    
    @Column(name = "product_count")
    private Integer productCount = 0;
    
    @Column(name = "service_count")
    private Integer serviceCount = 0;

    // Relationships
    // Business relationship removed - use businessId field directly
    // @ManyToOne(fetch = FetchType.LAZY)
    // @JoinColumn(name = "business_id", insertable = false, updatable = false)
    // private Business business;

    @OneToMany(mappedBy = "category", cascade = CascadeType.ALL, fetch = FetchType.LAZY)
    private List<Product> products = new ArrayList<>();

    // Constructors
    public ProductCategory() {}

    public ProductCategory(String name, java.util.UUID businessId) {
        this.name = name;
        this.businessId = businessId;
    }

    // Getters and Setters
    public java.util.UUID getBusinessId() {
        return businessId;
    }

    public void setBusinessId(java.util.UUID businessId) {
        this.businessId = businessId;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    // Business relationship removed - use businessId field directly
    // public Business getBusiness() {
    //     return business;
    // }

    // public void setBusiness(Business business) {
    //     this.business = business;
    // }

    public List<Product> getProducts() {
        return products;
    }

    public void setProducts(List<Product> products) {
        this.products = products;
    }

    public String getCode() {
        return code;
    }

    public void setCode(String code) {
        this.code = code;
    }

    public java.util.UUID getParentId() {
        return parentId;
    }

    public void setParentId(java.util.UUID parentId) {
        this.parentId = parentId;
    }

    public Integer getSortOrder() {
        return sortOrder;
    }

    public void setSortOrder(Integer sortOrder) {
        this.sortOrder = sortOrder;
    }

    public Boolean getIsActive() {
        return isActive;
    }

    public void setIsActive(Boolean isActive) {
        this.isActive = isActive;
    }

    public String getIcon() {
        return icon;
    }

    public void setIcon(String icon) {
        this.icon = icon;
    }

    public String getColor() {
        return color;
    }

    public void setColor(String color) {
        this.color = color;
    }

    public Integer getProductCount() {
        return productCount;
    }

    public void setProductCount(Integer productCount) {
        this.productCount = productCount;
    }

    public Integer getServiceCount() {
        return serviceCount;
    }

    public void setServiceCount(Integer serviceCount) {
        this.serviceCount = serviceCount;
    }
}








