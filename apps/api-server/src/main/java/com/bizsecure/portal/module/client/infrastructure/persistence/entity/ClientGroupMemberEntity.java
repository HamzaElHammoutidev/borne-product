package com.bizsecure.portal.module.client.infrastructure.persistence.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;
import java.util.UUID;

/**
 * ClientGroupMember JPA Entity
 * 
 * Junction table entity for many-to-many relationship between clients and groups.
 * Maps to the client_group_members table in the database.
 * 
 * This entity represents the membership relationship:
 * - Which clients belong to which groups
 * - When they were added
 * - Who added them
 * 
 * @author BizSecure Engineering Team
 */
@Entity
@Table(name = "client_group_members",
       uniqueConstraints = {
           @UniqueConstraint(name = "uq_client_group_membership", 
                           columnNames = {"group_id", "client_id"})
       },
       indexes = {
           @Index(name = "idx_group_members_group_id", columnList = "group_id"),
           @Index(name = "idx_group_members_client_id", columnList = "client_id"),
           @Index(name = "idx_group_members_added_at", columnList = "added_at")
       })
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class ClientGroupMemberEntity {
    
    /**
     * Primary key
     */
    @Id
    @GeneratedValue(strategy = GenerationType.AUTO)
    @Column(name = "id")
    private UUID id;
    
    /**
     * Group ID (FK to client_groups)
     */
    @Column(name = "group_id", nullable = false)
    private UUID groupId;
    
    /**
     * Client ID (FK to clients)
     */
    @Column(name = "client_id", nullable = false)
    private UUID clientId;
    
    /**
     * When the client was added to this group
     */
    @Column(name = "added_at", nullable = false)
    private LocalDateTime addedAt = LocalDateTime.now();
    
    /**
     * User who added the client to this group
     */
    @Column(name = "added_by")
    private UUID addedBy;
    
    /**
     * Many-to-One relationship to Group
     */
    // @ManyToOne(fetch = FetchType.LAZY)
    // @JoinColumn(name = "group_id", insertable = false, updatable = false)
    // private ClientGroupEntity group;
    
    /**
     * Many-to-One relationship to Client
     */
    // @ManyToOne(fetch = FetchType.LAZY)
    // @JoinColumn(name = "client_id", insertable = false, updatable = false)
    // private ClientEntity client;
    
    // Constructor with required fields
    public ClientGroupMemberEntity(UUID groupId, UUID clientId, UUID addedBy) {
        this.groupId = groupId;
        this.clientId = clientId;
        this.addedAt = LocalDateTime.now();
        this.addedBy = addedBy;
    }
}

