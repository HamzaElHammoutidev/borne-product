package com.bizsecure.portal.module.client.domain.entity;

import java.time.LocalDateTime;
import java.util.HashSet;
import java.util.Set;
import java.util.UUID;

/**
 * ClientGroup Domain Entity
 * 
 * Represents a logical grouping of clients for segmentation, targeting, and organization.
 * Examples: "VIP Clients", "Enterprise Customers", "SMB", "Retail", "Inactive"
 * 
 * Business Rules:
 * - Group must belong to exactly one business (tenant)
 * - Group name must be unique within a business
 * - Group can have zero or more clients (many-to-many)
 * - Groups can have criteria/filters for dynamic membership
 * - Groups can be used for:
 *   - Bulk communications
 *   - Targeted promotions
 *   - Reporting and analytics
 *   - Access control and permissions
 * 
 * @author BizSecure Engineering Team
 */
public class ClientGroup {
    
    private UUID id;
    private UUID businessId;
    private String name;
    private String description;
    private String groupType; // MANUAL, AUTO, SYSTEM (future: dynamic groups based on criteria)
    private String color; // Hex color for UI display
    private String icon; // Icon identifier for UI
    private Integer sortOrder; // Display order in UI
    
    // Dynamic criteria for auto-groups (future feature)
    private String criteria; // JSON-encoded filter criteria
    
    // Membership (managed via junction table)
    private Set<UUID> memberClientIds; // Client IDs in this group
    
    // Statistics
    private Integer memberCount; // Cached count of members
    
    // Status
    private Boolean isActive;
    
    // Audit fields
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    private UUID createdBy;
    private UUID updatedBy;
    
    // Constructors
    
    public ClientGroup() {
        this.isActive = true;
        this.sortOrder = 0;
        this.groupType = "MANUAL";
        this.memberClientIds = new HashSet<>();
        this.memberCount = 0;
        this.createdAt = LocalDateTime.now();
        this.updatedAt = LocalDateTime.now();
    }
    
    public ClientGroup(UUID businessId, String name) {
        this();
        this.businessId = businessId;
        this.name = name;
    }
    
    public ClientGroup(UUID id, UUID businessId, String name, String description, 
                      String groupType, String color, String icon, Integer sortOrder,
                      String criteria, Set<UUID> memberClientIds, Integer memberCount,
                      Boolean isActive, LocalDateTime createdAt, LocalDateTime updatedAt,
                      UUID createdBy, UUID updatedBy) {
        this.id = id;
        this.businessId = businessId;
        this.name = name;
        this.description = description;
        this.groupType = groupType != null ? groupType : "MANUAL";
        this.color = color;
        this.icon = icon;
        this.sortOrder = sortOrder != null ? sortOrder : 0;
        this.criteria = criteria;
        this.memberClientIds = memberClientIds != null ? memberClientIds : new HashSet<>();
        this.memberCount = memberCount != null ? memberCount : 0;
        this.isActive = isActive != null ? isActive : true;
        this.createdAt = createdAt;
        this.updatedAt = updatedAt;
        this.createdBy = createdBy;
        this.updatedBy = updatedBy;
    }
    
    // Business Methods
    
    /**
     * Update group information
     */
    public void updateInfo(String name, String description, String color, String icon, Integer sortOrder) {
        if (name != null && !name.trim().isEmpty()) {
            this.name = name.trim();
        }
        this.description = description;
        this.color = color;
        this.icon = icon;
        if (sortOrder != null) {
            this.sortOrder = sortOrder;
        }
        this.updatedAt = LocalDateTime.now();
    }
    
    /**
     * Add a client to this group
     */
    public void addMember(UUID clientId) {
        if (this.memberClientIds.add(clientId)) {
            this.memberCount = this.memberClientIds.size();
            this.updatedAt = LocalDateTime.now();
        }
    }
    
    /**
     * Remove a client from this group
     */
    public void removeMember(UUID clientId) {
        if (this.memberClientIds.remove(clientId)) {
            this.memberCount = this.memberClientIds.size();
            this.updatedAt = LocalDateTime.now();
        }
    }
    
    /**
     * Add multiple clients to this group
     */
    public void addMembers(Set<UUID> clientIds) {
        if (this.memberClientIds.addAll(clientIds)) {
            this.memberCount = this.memberClientIds.size();
            this.updatedAt = LocalDateTime.now();
        }
    }
    
    /**
     * Remove multiple clients from this group
     */
    public void removeMembers(Set<UUID> clientIds) {
        if (this.memberClientIds.removeAll(clientIds)) {
            this.memberCount = this.memberClientIds.size();
            this.updatedAt = LocalDateTime.now();
        }
    }
    
    /**
     * Clear all members from this group
     */
    public void clearMembers() {
        this.memberClientIds.clear();
        this.memberCount = 0;
        this.updatedAt = LocalDateTime.now();
    }
    
    /**
     * Check if client is a member of this group
     */
    public boolean hasMember(UUID clientId) {
        return this.memberClientIds.contains(clientId);
    }
    
    /**
     * Activate this group
     */
    public void activate() {
        this.isActive = true;
        this.updatedAt = LocalDateTime.now();
    }
    
    /**
     * Deactivate this group (soft delete)
     */
    public void deactivate() {
        this.isActive = false;
        this.updatedAt = LocalDateTime.now();
    }
    
    /**
     * Check if this is an auto-group (dynamic membership based on criteria)
     */
    public boolean isAutoGroup() {
        return "AUTO".equalsIgnoreCase(this.groupType);
    }
    
    /**
     * Check if this is a system group (managed by platform)
     */
    public boolean isSystemGroup() {
        return "SYSTEM".equalsIgnoreCase(this.groupType);
    }
    
    /**
     * Check if group is empty
     */
    public boolean isEmpty() {
        return this.memberCount == null || this.memberCount == 0;
    }
    
    // Getters and Setters
    
    public UUID getId() {
        return id;
    }
    
    public void setId(UUID id) {
        this.id = id;
    }
    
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
    
    public String getDescription() {
        return description;
    }
    
    public void setDescription(String description) {
        this.description = description;
    }
    
    public String getGroupType() {
        return groupType;
    }
    
    public void setGroupType(String groupType) {
        this.groupType = groupType;
    }
    
    public String getColor() {
        return color;
    }
    
    public void setColor(String color) {
        this.color = color;
    }
    
    public String getIcon() {
        return icon;
    }
    
    public void setIcon(String icon) {
        this.icon = icon;
    }
    
    public Integer getSortOrder() {
        return sortOrder;
    }
    
    public void setSortOrder(Integer sortOrder) {
        this.sortOrder = sortOrder;
    }
    
    public String getCriteria() {
        return criteria;
    }
    
    public void setCriteria(String criteria) {
        this.criteria = criteria;
    }
    
    public Set<UUID> getMemberClientIds() {
        return memberClientIds;
    }
    
    public void setMemberClientIds(Set<UUID> memberClientIds) {
        this.memberClientIds = memberClientIds;
        this.memberCount = memberClientIds != null ? memberClientIds.size() : 0;
    }
    
    public Integer getMemberCount() {
        return memberCount;
    }
    
    public void setMemberCount(Integer memberCount) {
        this.memberCount = memberCount;
    }
    
    public Boolean getIsActive() {
        return isActive;
    }
    
    public void setIsActive(Boolean isActive) {
        this.isActive = isActive;
    }
    
    public LocalDateTime getCreatedAt() {
        return createdAt;
    }
    
    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }
    
    public LocalDateTime getUpdatedAt() {
        return updatedAt;
    }
    
    public void setUpdatedAt(LocalDateTime updatedAt) {
        this.updatedAt = updatedAt;
    }
    
    public UUID getCreatedBy() {
        return createdBy;
    }
    
    public void setCreatedBy(UUID createdBy) {
        this.createdBy = createdBy;
    }
    
    public UUID getUpdatedBy() {
        return updatedBy;
    }
    
    public void setUpdatedBy(UUID updatedBy) {
        this.updatedBy = updatedBy;
    }
}

