package com.bizsecure.portal.module.client.infrastructure.persistence.entity;

import com.bizsecure.portal.entity.BaseEntity;
import jakarta.persistence.*;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.util.UUID;

/**
 * ClientGroup JPA Entity
 * 
 * Maps to the client_groups table in the database.
 * Represents a logical grouping of clients for segmentation and targeting.
 * 
 * Relationships:
 * - Many-to-Many with ClientEntity via client_group_members junction table
 * 
 * @author BizSecure Engineering Team
 */
@Entity
@Table(name = "client_groups", 
       uniqueConstraints = {
           @UniqueConstraint(name = "uq_group_name_per_business", 
                           columnNames = {"business_id", "name"})
       },
       indexes = {
           @Index(name = "idx_client_groups_business_id", columnList = "business_id"),
           @Index(name = "idx_client_groups_is_active", columnList = "is_active"),
           @Index(name = "idx_client_groups_group_type", columnList = "group_type"),
           @Index(name = "idx_client_groups_sort_order", columnList = "sort_order")
       })
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class ClientGroupEntity extends BaseEntity {
    
    /**
     * Business ID (tenant)
     */
    @Column(name = "business_id", nullable = false)
    private UUID businessId;
    
    /**
     * Group name (unique within business)
     */
    @NotBlank(message = "Group name is required")
    @Size(max = 100, message = "Group name must not exceed 100 characters")
    @Column(name = "name", nullable = false, length = 100)
    private String name;
    
    /**
     * Group description
     */
    @Size(max = 500, message = "Description must not exceed 500 characters")
    @Column(name = "description", length = 500)
    private String description;
    
    /**
     * Group type: MANUAL, AUTO, SYSTEM
     */
    @Size(max = 20, message = "Group type must not exceed 20 characters")
    @Column(name = "group_type", nullable = false, length = 20)
    private String groupType = "MANUAL";
    
    /**
     * Color for UI display (hex code)
     */
    @Size(max = 7, message = "Color must be hex code")
    @Column(name = "color", length = 7)
    private String color;
    
    /**
     * Icon identifier for UI
     */
    @Size(max = 50, message = "Icon must not exceed 50 characters")
    @Column(name = "icon", length = 50)
    private String icon;
    
    /**
     * Sort order for UI display
     */
    @Column(name = "sort_order", nullable = false)
    private Integer sortOrder = 0;
    
    /**
     * Filter criteria for AUTO groups (JSON format)
     */
    @Column(name = "criteria", columnDefinition = "TEXT")
    private String criteria;
    
    /**
     * Cached count of members
     */
    @Column(name = "member_count", nullable = false)
    private Integer memberCount = 0;
    
    /**
     * Is this group active? (soft delete support)
     */
    @Column(name = "is_active", nullable = false)
    private Boolean isActive = true;
    
    /**
     * User who created this group
     */
    @Column(name = "created_by")
    private UUID createdBy;
    
    /**
     * User who last updated this group
     */
    @Column(name = "updated_by")
    private UUID updatedBy;
    
    // Constructor with required fields
    public ClientGroupEntity(UUID businessId, String name) {
        this.businessId = businessId;
        this.name = name;
        this.groupType = "MANUAL";
        this.sortOrder = 0;
        this.memberCount = 0;
        this.isActive = true;
    }
}

