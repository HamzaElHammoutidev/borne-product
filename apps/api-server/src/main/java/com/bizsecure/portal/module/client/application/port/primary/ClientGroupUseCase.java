package com.bizsecure.portal.module.client.application.port.primary;

import com.bizsecure.portal.module.client.application.dto.AddClientsToGroupRequest;
import com.bizsecure.portal.module.client.application.dto.ClientGroupResponse;
import com.bizsecure.portal.module.client.application.dto.ClientResponse;
import com.bizsecure.portal.module.client.application.dto.CreateClientGroupRequest;
import com.bizsecure.portal.module.client.application.dto.RemoveClientsFromGroupRequest;
import com.bizsecure.portal.module.client.application.dto.UpdateClientGroupRequest;

import java.util.List;
import java.util.UUID;

/**
 * ClientGroup Use Case Interface (Primary Port)
 * 
 * Defines all operations available for client group management.
 * Application services implement this interface.
 * 
 * Operations:
 * - CRUD operations for groups
 * - Member management (add/remove clients)
 * - List members
 * - Group statistics
 * 
 * @author BizSecure Engineering Team
 */
public interface ClientGroupUseCase {
    
    /**
     * Create a new client group
     * 
     * @param businessId Business context (tenant)
     * @param request Group creation request
     * @return Created group response
     */
    ClientGroupResponse createGroup(UUID businessId, CreateClientGroupRequest request);
    
    /**
     * Get group by ID
     * 
     * @param businessId Business context (tenant)
     * @param groupId Group ID
     * @return Group response
     */
    ClientGroupResponse getGroupById(UUID businessId, UUID groupId);
    
    /**
     * Get all groups for a business
     * 
     * @param businessId Business context (tenant)
     * @return List of groups
     */
    List<ClientGroupResponse> getAllGroups(UUID businessId);
    
    /**
     * Get all active groups for a business
     * 
     * @param businessId Business context (tenant)
     * @return List of active groups
     */
    List<ClientGroupResponse> getActiveGroups(UUID businessId);
    
    /**
     * Update group information
     * 
     * @param businessId Business context (tenant)
     * @param groupId Group ID
     * @param request Update request
     * @return Updated group response
     */
    ClientGroupResponse updateGroup(UUID businessId, UUID groupId, UpdateClientGroupRequest request);
    
    /**
     * Delete group (soft delete)
     * 
     * @param businessId Business context (tenant)
     * @param groupId Group ID
     */
    void deleteGroup(UUID businessId, UUID groupId);
    
    /**
     * Get all members of a group
     * 
     * @param businessId Business context (tenant)
     * @param groupId Group ID
     * @return List of clients in this group
     */
    List<ClientResponse> getGroupMembers(UUID businessId, UUID groupId);
    
    /**
     * Add clients to a group
     * 
     * @param businessId Business context (tenant)
     * @param groupId Group ID
     * @param request Request containing client IDs to add
     * @return Updated group response with new member count
     */
    ClientGroupResponse addClientsToGroup(UUID businessId, UUID groupId, AddClientsToGroupRequest request);
    
    /**
     * Remove clients from a group
     * 
     * @param businessId Business context (tenant)
     * @param groupId Group ID
     * @param request Request containing client IDs to remove
     * @return Updated group response with new member count
     */
    ClientGroupResponse removeClientsFromGroup(UUID businessId, UUID groupId, RemoveClientsFromGroupRequest request);
}

