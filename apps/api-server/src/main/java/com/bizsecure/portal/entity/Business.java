package com.bizsecure.portal.entity;

import com.bizsecure.portal.module.client.infrastructure.persistence.entity.ClientEntity;
import jakarta.persistence.*;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "businesses")
public class Business extends BaseEntity {

    @NotBlank(message = "Business name is required")
    @Size(max = 255, message = "Business name must not exceed 255 characters")
    @Column(name = "business_name", nullable = false)
    private String name;

    @Column(name = "address", columnDefinition = "TEXT")
    private String address;

    @Size(max = 100, message = "Tax ID must not exceed 100 characters")
    @Column(name = "tax_id", length = 100)
    private String taxId;

    @Size(max = 20, message = "Phone must not exceed 20 characters")
    @Column(name = "phone", length = 20)
    private String phone;

    @Size(max = 255, message = "Email must not exceed 255 characters")
    @Column(name = "email", length = 255)
    private String email;

    @Size(max = 255, message = "Website must not exceed 255 characters")
    @Column(name = "website", length = 255)
    private String website;

    @Size(max = 500, message = "Logo path must not exceed 500 characters")
    @Column(name = "logo", length = 500)
    private String logo;

    @Size(max = 50, message = "ICE must not exceed 50 characters")
    @Column(name = "ice", length = 50)
    private String ice;

    @Size(max = 50, message = "RC must not exceed 50 characters")
    @Column(name = "rc", length = 50)
    private String rc;

    @Size(max = 50, message = "CNSS must not exceed 50 characters")
    @Column(name = "cnss", length = 50)
    private String cnss;

    @Size(max = 50, message = "IF field must not exceed 50 characters")
    @Column(name = "if_field", length = 50)
    private String ifField;

    @Size(max = 50, message = "Patent must not exceed 50 characters")
    @Column(name = "patent", length = 50)
    private String patent;

    // Relationships
    @OneToMany(mappedBy = "business", cascade = CascadeType.ALL, fetch = FetchType.LAZY)
    private List<User> users = new ArrayList<>();

    @OneToMany(mappedBy = "business", cascade = CascadeType.ALL, fetch = FetchType.LAZY)
    private List<ClientEntity> clients = new ArrayList<>();

    @OneToMany(mappedBy = "business", cascade = CascadeType.ALL, fetch = FetchType.LAZY)
    private List<ProductCategory> productCategories = new ArrayList<>();

    @OneToMany(mappedBy = "business", cascade = CascadeType.ALL, fetch = FetchType.LAZY)
    private List<Product> products = new ArrayList<>();

    // TODO: Uncomment when NumberingFormat entity is created
    // @OneToMany(mappedBy = "business", cascade = CascadeType.ALL, fetch = FetchType.LAZY)
    // private List<NumberingFormat> numberingFormats = new ArrayList<>();

    @OneToOne(mappedBy = "business", cascade = CascadeType.ALL, fetch = FetchType.LAZY)
    private BusinessSettings settings;

    // TODO: Uncomment when Quote entity is created
    // @OneToMany(mappedBy = "business", cascade = CascadeType.ALL, fetch = FetchType.LAZY)
    // private List<Quote> quotes = new ArrayList<>();

    // TODO: Uncomment when Invoice entity is created
    // @OneToMany(mappedBy = "business", cascade = CascadeType.ALL, fetch = FetchType.LAZY)
    // private List<Invoice> invoices = new ArrayList<>();

    // Constructors
    public Business() {}

    public Business(String name) {
        this.name = name;
    }

    // Getters and Setters
    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getAddress() {
        return address;
    }

    public void setAddress(String address) {
        this.address = address;
    }

    public String getTaxId() {
        return taxId;
    }

    public void setTaxId(String taxId) {
        this.taxId = taxId;
    }

    public String getPhone() {
        return phone;
    }

    public void setPhone(String phone) {
        this.phone = phone;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public String getWebsite() {
        return website;
    }

    public void setWebsite(String website) {
        this.website = website;
    }

    public String getLogo() {
        return logo;
    }

    public void setLogo(String logo) {
        this.logo = logo;
    }

    public String getIce() {
        return ice;
    }

    public void setIce(String ice) {
        this.ice = ice;
    }

    public String getRc() {
        return rc;
    }

    public void setRc(String rc) {
        this.rc = rc;
    }

    public String getCnss() {
        return cnss;
    }

    public void setCnss(String cnss) {
        this.cnss = cnss;
    }

    public String getIfField() {
        return ifField;
    }

    public void setIfField(String ifField) {
        this.ifField = ifField;
    }

    public String getPatent() {
        return patent;
    }

    public void setPatent(String patent) {
        this.patent = patent;
    }

    public List<User> getUsers() {
        return users;
    }

    public void setUsers(List<User> users) {
        this.users = users;
    }

    public List<ClientEntity> getClients() {
        return clients;
    }

    public void setClients(List<ClientEntity> clients) {
        this.clients = clients;
    }

    public List<ProductCategory> getProductCategories() {
        return productCategories;
    }

    public void setProductCategories(List<ProductCategory> productCategories) {
        this.productCategories = productCategories;
    }

    public List<Product> getProducts() {
        return products;
    }

    public void setProducts(List<Product> products) {
        this.products = products;
    }

    // TODO: Uncomment when NumberingFormat entity is created
    // public List<NumberingFormat> getNumberingFormats() {
    //     return numberingFormats;
    // }

    // public void setNumberingFormats(List<NumberingFormat> numberingFormats) {
    //     this.numberingFormats = numberingFormats;
    // }

    public BusinessSettings getSettings() {
        return settings;
    }

    public void setSettings(BusinessSettings settings) {
        this.settings = settings;
    }

    // TODO: Uncomment when Quote entity is created
    // public List<Quote> getQuotes() {
    //     return quotes;
    // }

    // public void setQuotes(List<Quote> quotes) {
    //     this.quotes = quotes;
    // }

    // TODO: Uncomment when Invoice entity is created
    // public List<Invoice> getInvoices() {
    //     return invoices;
    // }

    // public void setInvoices(List<Invoice> invoices) {
    //     this.invoices = invoices;
    // }
}
