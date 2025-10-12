package com.bizsecure.portal.module.client.application.port.secondary;

import com.bizsecure.portal.module.client.domain.entity.ClientGroup;

import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

/**
 * ClientGroup Repository Port (Secondary Port)
 * 
 * Defines persistence operations for client groups.
 * Infrastructure adapters implement this interface.
 * 
 * @author BizSecure Engineering Team
 */
public interface ClientGroupRepositoryPort {
    
    /**
     * Save a group (create or update)
     */
    ClientGroup save(ClientGroup group);
    
    /**
     * Find group by ID and business ID (tenant isolation)
     */
    Optional<ClientGroup> findByIdAndBusinessId(UUID groupId, UUID businessId);
    
    /**
     * Find all groups for a business
     */
    List<ClientGroup> findByBusinessId(UUID businessId);
    
    /**
     * Find all active groups for a business
     */
    List<ClientGroup> findActiveByBusinessId(UUID businessId);
    
    /**
     * Find group by name and business ID
     * Used for duplicate checking
     */
    Optional<ClientGroup> findByNameAndBusinessId(String name, UUID businessId);
    
    /**
     * Check if group exists by ID and business ID
     */
    boolean existsByIdAndBusinessId(UUID groupId, UUID businessId);
    
    /**
     * Check if group name exists for business
     */
    boolean existsByNameAndBusinessId(String name, UUID businessId);
    
    /**
     * Delete group by ID and business ID
     */
    void deleteByIdAndBusinessId(UUID groupId, UUID businessId);
    
    /**
     * Count groups for a business
     */
    long countByBusinessId(UUID businessId);
    
    /**
     * Add client to group (many-to-many relationship)
     */
    void addClientToGroup(UUID groupId, UUID clientId);
    
    /**
     * Remove client from group
     */
    void removeClientFromGroup(UUID groupId, UUID clientId);
    
    /**
     * Get all client IDs in a group
     */
    Set<UUID> getGroupMemberIds(UUID groupId);
    
    /**
     * Get all groups a client belongs to
     */
    List<ClientGroup> findGroupsByClientId(UUID clientId);
    
    /**
     * Remove client from all groups (when client is deleted)
     */
    void removeClientFromAllGroups(UUID clientId);
}

