package com.bizsecure.portal.module.client.infrastructure.persistence.entity;

import com.bizsecure.portal.entity.BaseEntity;
import jakarta.persistence.*;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.util.UUID;

@Entity
@Table(name = "clients")
public class ClientEntity extends BaseEntity {

    @Column(name = "business_id", nullable = false)
    private UUID businessId;

    @NotBlank(message = "Client name is required")
    @Size(max = 255, message = "Client name must not exceed 255 characters")
    @Column(name = "name", nullable = false)
    private String name;

    @Size(max = 50, message = "ICE must not exceed 50 characters")
    @Column(name = "ice", length = 50)
    private String ice;

    @Size(max = 50, message = "RC must not exceed 50 characters")
    @Column(name = "rc", length = 50)
    private String rc;

    @Column(name = "address", columnDefinition = "TEXT")
    private String address;

    @Email(message = "Please enter a valid email")
    @Size(max = 255, message = "Email must not exceed 255 characters")
    @Column(name = "email", length = 255)
    private String email;

    @Size(max = 20, message = "Phone must not exceed 20 characters")
    @Column(name = "phone", length = 20)
    private String phone;

    // Relationships
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "business_id", insertable = false, updatable = false)
    private com.bizsecure.portal.entity.Business business;

    // Constructors
    public ClientEntity() {}

    public ClientEntity(UUID businessId, String name) {
        this.businessId = businessId;
        this.name = name;
    }

    // Getters and Setters
    public UUID getBusinessId() {
        return businessId;
    }

    public void setBusinessId(UUID businessId) {
        this.businessId = businessId;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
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

    public String getAddress() {
        return address;
    }

    public void setAddress(String address) {
        this.address = address;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public String getPhone() {
        return phone;
    }

    public void setPhone(String phone) {
        this.phone = phone;
    }

    public com.bizsecure.portal.entity.Business getBusiness() {
        return business;
    }

    public void setBusiness(com.bizsecure.portal.entity.Business business) {
        this.business = business;
    }
}
