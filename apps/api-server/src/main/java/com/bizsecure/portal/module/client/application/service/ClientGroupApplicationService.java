package com.bizsecure.portal.module.client.application.service;

import com.bizsecure.portal.common.events.DomainEvent;
import com.bizsecure.portal.common.events.DomainEventPublisher;
import com.bizsecure.portal.common.logging.LoggingContextHolder;
import com.bizsecure.portal.module.client.application.dto.*;
import com.bizsecure.portal.module.client.application.port.primary.ClientGroupUseCase;
import com.bizsecure.portal.module.client.application.port.secondary.ClientGroupRepositoryPort;
import com.bizsecure.portal.module.client.application.port.secondary.ClientRepositoryPort;
import com.bizsecure.portal.module.client.domain.entity.Client;
import com.bizsecure.portal.module.client.domain.entity.ClientGroup;
import com.bizsecure.portal.module.client.domain.event.*;
import com.bizsecure.portal.module.client.domain.exception.ClientGroupNotFoundException;
import com.bizsecure.portal.module.client.domain.exception.ClientNotFoundException;
import com.bizsecure.portal.module.client.domain.exception.ClientValidationException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;
import java.util.stream.Collectors;

/**
 * ClientGroup Application Service
 * 
 * Implements ClientGroupUseCase for group management operations.
 * 
 * Responsibilities:
 * - Business logic for group CRUD operations
 * - Member management (add/remove clients from groups)
 * - Validation of group data
 * - Publishing domain events
 * - Tenant isolation enforcement
 * 
 * @author BizSecure Engineering Team
 */
@Service
@Transactional
@Slf4j
@RequiredArgsConstructor
public class ClientGroupApplicationService implements ClientGroupUseCase {
    
    private final ClientGroupRepositoryPort groupRepository;
    private final ClientRepositoryPort clientRepository;
    private final DomainEventPublisher eventPublisher;
    
    @Override
    public ClientGroupResponse createGroup(UUID businessId, CreateClientGroupRequest request) {
        log.info("Creating client group: {} for business: {}", request.getName(), businessId);
        
        // Validate business ID
        if (businessId == null) {
            throw new ClientValidationException("Business ID is required");
        }
        
        // Validate name is unique within business
        if (groupRepository.existsByNameAndBusinessId(request.getName(), businessId)) {
            throw new ClientValidationException("Group with name '" + request.getName() + "' already exists");
        }
        
        // Create group domain entity
        ClientGroup group = new ClientGroup(businessId, request.getName().trim());
        group.setDescription(request.getDescription());
        group.setGroupType(request.getGroupType() != null ? request.getGroupType() : "MANUAL");
        group.setColor(request.getColor());
        group.setIcon(request.getIcon());
        group.setSortOrder(request.getSortOrder() != null ? request.getSortOrder() : 0);
        group.setCriteria(request.getCriteria());
        group.setCreatedBy(getCurrentUserId());
        
        // Save group
        ClientGroup savedGroup = groupRepository.save(group);
        
        log.info("Client group created: id={}, businessId={}, name={}", 
                savedGroup.getId(), businessId, savedGroup.getName());
        
        // Publish domain event
        publishGroupCreatedEvent(savedGroup);
        
        return mapToResponse(savedGroup);
    }
    
    @Override
    @Transactional(readOnly = true)
    public ClientGroupResponse getGroupById(UUID businessId, UUID groupId) {
        log.debug("Fetching client group: id={}, business={}", groupId, businessId);
        
        ClientGroup group = groupRepository.findByIdAndBusinessId(groupId, businessId)
                .orElseThrow(() -> new ClientGroupNotFoundException(groupId));
        
        return mapToResponse(group);
    }
    
    @Override
    @Transactional(readOnly = true)
    public List<ClientGroupResponse> getAllGroups(UUID businessId) {
        log.debug("Fetching all client groups for business: {}", businessId);
        
        List<ClientGroup> groups = groupRepository.findByBusinessId(businessId);
        
        log.debug("Found {} groups for business: {}", groups.size(), businessId);
        
        return groups.stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }
    
    @Override
    @Transactional(readOnly = true)
    public List<ClientGroupResponse> getActiveGroups(UUID businessId) {
        log.debug("Fetching active client groups for business: {}", businessId);
        
        List<ClientGroup> groups = groupRepository.findActiveByBusinessId(businessId);
        
        return groups.stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }
    
    @Override
    public ClientGroupResponse updateGroup(UUID businessId, UUID groupId, UpdateClientGroupRequest request) {
        log.info("Updating client group: id={}, business={}", groupId, businessId);
        
        // Find existing group
        ClientGroup group = groupRepository.findByIdAndBusinessId(groupId, businessId)
                .orElseThrow(() -> new ClientGroupNotFoundException(groupId));
        
        // Track changed fields for event
        Map<String, Object> changedFields = new HashMap<>();
        
        if (request.getName() != null && !request.getName().equals(group.getName())) {
            // Check for name uniqueness
            if (groupRepository.existsByNameAndBusinessId(request.getName(), businessId)) {
                throw new ClientValidationException("Group with name '" + request.getName() + "' already exists");
            }
            changedFields.put("name", request.getName());
        }
        if (request.getDescription() != null && !request.getDescription().equals(group.getDescription())) {
            changedFields.put("description", request.getDescription());
        }
        if (request.getColor() != null && !request.getColor().equals(group.getColor())) {
            changedFields.put("color", request.getColor());
        }
        if (request.getIcon() != null && !request.getIcon().equals(group.getIcon())) {
            changedFields.put("icon", request.getIcon());
        }
        if (request.getSortOrder() != null && !request.getSortOrder().equals(group.getSortOrder())) {
            changedFields.put("sortOrder", request.getSortOrder());
        }
        if (request.getCriteria() != null && !request.getCriteria().equals(group.getCriteria())) {
            changedFields.put("criteria", request.getCriteria());
        }
        
        // Update group information
        group.updateInfo(
                request.getName(),
                request.getDescription(),
                request.getColor(),
                request.getIcon(),
                request.getSortOrder()
        );
        
        if (request.getCriteria() != null) {
            group.setCriteria(request.getCriteria());
        }
        
        group.setUpdatedBy(getCurrentUserId());
        
        // Save updated group
        ClientGroup updatedGroup = groupRepository.save(group);
        
        log.info("Client group updated: id={}, fieldsChanged={}", groupId, changedFields.size());
        
        // Publish domain event if there were changes
        if (!changedFields.isEmpty()) {
            publishGroupUpdatedEvent(updatedGroup, changedFields);
        }
        
        return mapToResponse(updatedGroup);
    }
    
    @Override
    public void deleteGroup(UUID businessId, UUID groupId) {
        log.info("Deleting client group: id={}, business={}", groupId, businessId);
        
        ClientGroup group = groupRepository.findByIdAndBusinessId(groupId, businessId)
                .orElseThrow(() -> new ClientGroupNotFoundException(groupId));
        
        String groupName = group.getName();
        Integer memberCount = group.getMemberCount();
        
        // Delete the group
        groupRepository.deleteByIdAndBusinessId(groupId, businessId);
        
        log.info("Client group deleted: id={}, memberCount={}", groupId, memberCount);
        
        // Publish domain event
        publishGroupDeletedEvent(groupId, businessId, groupName, memberCount);
    }
    
    @Override
    @Transactional(readOnly = true)
    public List<ClientResponse> getGroupMembers(UUID businessId, UUID groupId) {
        log.debug("Fetching members for group: id={}, business={}", groupId, businessId);
        
        // Validate group exists
        if (!groupRepository.existsByIdAndBusinessId(groupId, businessId)) {
            throw new ClientGroupNotFoundException(groupId);
        }
        
        // Get member client IDs
        Set<UUID> memberIds = groupRepository.getGroupMemberIds(groupId);
        
        if (memberIds.isEmpty()) {
            return Collections.emptyList();
        }
        
        // Fetch clients
        List<Client> clients = memberIds.stream()
                .map(clientId -> clientRepository.findByIdAndBusinessId(clientId, businessId))
                .filter(Optional::isPresent)
                .map(Optional::get)
                .collect(Collectors.toList());
        
        log.debug("Found {} members for group: {}", clients.size(), groupId);
        
        return clients.stream()
                .map(this::mapClientToResponse)
                .collect(Collectors.toList());
    }
    
    @Override
    public ClientGroupResponse addClientsToGroup(UUID businessId, UUID groupId, AddClientsToGroupRequest request) {
        log.info("Adding {} clients to group: {}", request.getClientIds().size(), groupId);
        
        // Find group
        ClientGroup group = groupRepository.findByIdAndBusinessId(groupId, businessId)
                .orElseThrow(() -> new ClientGroupNotFoundException(groupId));
        
        // Validate all clients exist and belong to business
        Set<UUID> validClientIds = new HashSet<>();
        for (UUID clientId : request.getClientIds()) {
            if (clientRepository.existsByIdAndBusinessId(clientId, businessId)) {
                validClientIds.add(clientId);
                groupRepository.addClientToGroup(groupId, clientId);
            } else {
                log.warn("Client not found or doesn't belong to business: {}", clientId);
            }
        }
        
        if (validClientIds.isEmpty()) {
            throw new ClientNotFoundException("None of the provided clients exist or belong to this business");
        }
        
        // Update group member count
        group.addMembers(validClientIds);
        ClientGroup updatedGroup = groupRepository.save(group);
        
        log.info("Added {} clients to group: {}", validClientIds.size(), groupId);
        
        // Publish domain event
        publishClientsAddedToGroupEvent(updatedGroup, validClientIds);
        
        return mapToResponse(updatedGroup);
    }
    
    @Override
    public ClientGroupResponse removeClientsFromGroup(UUID businessId, UUID groupId, RemoveClientsFromGroupRequest request) {
        log.info("Removing {} clients from group: {}", request.getClientIds().size(), groupId);
        
        // Find group
        ClientGroup group = groupRepository.findByIdAndBusinessId(groupId, businessId)
                .orElseThrow(() -> new ClientGroupNotFoundException(groupId));
        
        // Remove clients from group
        Set<UUID> removedIds = new HashSet<>();
        for (UUID clientId : request.getClientIds()) {
            groupRepository.removeClientFromGroup(groupId, clientId);
            removedIds.add(clientId);
        }
        
        // Update group member count
        group.removeMembers(removedIds);
        ClientGroup updatedGroup = groupRepository.save(group);
        
        log.info("Removed {} clients from group: {}", removedIds.size(), groupId);
        
        // Publish domain event
        publishClientsRemovedFromGroupEvent(updatedGroup, removedIds);
        
        return mapToResponse(updatedGroup);
    }
    
    // Private helper methods
    
    /**
     * Publish GroupCreatedEvent
     */
    private void publishGroupCreatedEvent(ClientGroup group) {
        try {
            DomainEvent event = ClientGroupCreatedEvent.create(
                    group.getId(),
                    group.getBusinessId(),
                    group.getName(),
                    group.getGroupType(),
                    group.getCreatedBy()
            );
            eventPublisher.publish(event);
            log.debug("ClientGroupCreatedEvent published for group: {}", group.getId());
        } catch (Exception e) {
            log.error("Failed to publish ClientGroupCreatedEvent", e);
        }
    }
    
    /**
     * Publish GroupUpdatedEvent
     */
    private void publishGroupUpdatedEvent(ClientGroup group, Map<String, Object> changedFields) {
        try {
            DomainEvent event = ClientGroupUpdatedEvent.create(
                    group.getId(),
                    group.getBusinessId(),
                    group.getName(),
                    changedFields,
                    group.getUpdatedBy()
            );
            eventPublisher.publish(event);
            log.debug("ClientGroupUpdatedEvent published for group: {}", group.getId());
        } catch (Exception e) {
            log.error("Failed to publish ClientGroupUpdatedEvent", e);
        }
    }
    
    /**
     * Publish GroupDeletedEvent
     */
    private void publishGroupDeletedEvent(UUID groupId, UUID businessId, String groupName, Integer memberCount) {
        try {
            UUID currentUserId = getCurrentUserId();
            DomainEvent event = ClientGroupDeletedEvent.create(
                    groupId,
                    businessId,
                    groupName,
                    memberCount,
                    currentUserId
            );
            eventPublisher.publish(event);
            log.debug("ClientGroupDeletedEvent published for group: {}", groupId);
        } catch (Exception e) {
            log.error("Failed to publish ClientGroupDeletedEvent", e);
        }
    }
    
    /**
     * Publish ClientsAddedToGroupEvent
     */
    private void publishClientsAddedToGroupEvent(ClientGroup group, Set<UUID> clientIds) {
        try {
            UUID currentUserId = getCurrentUserId();
            DomainEvent event = ClientAddedToGroupEvent.create(
                    group.getId(),
                    group.getBusinessId(),
                    group.getName(),
                    clientIds,
                    currentUserId
            );
            eventPublisher.publish(event);
            log.debug("ClientAddedToGroupEvent published for group: {}, count: {}", 
                    group.getId(), clientIds.size());
        } catch (Exception e) {
            log.error("Failed to publish ClientAddedToGroupEvent", e);
        }
    }
    
    /**
     * Publish ClientsRemovedFromGroupEvent
     */
    private void publishClientsRemovedFromGroupEvent(ClientGroup group, Set<UUID> clientIds) {
        try {
            UUID currentUserId = getCurrentUserId();
            DomainEvent event = ClientRemovedFromGroupEvent.create(
                    group.getId(),
                    group.getBusinessId(),
                    group.getName(),
                    clientIds,
                    currentUserId
            );
            eventPublisher.publish(event);
            log.debug("ClientRemovedFromGroupEvent published for group: {}, count: {}", 
                    group.getId(), clientIds.size());
        } catch (Exception e) {
            log.error("Failed to publish ClientRemovedFromGroupEvent", e);
        }
    }
    
    /**
     * Map ClientGroup domain entity to ClientGroupResponse DTO
     */
    private ClientGroupResponse mapToResponse(ClientGroup group) {
        return ClientGroupResponse.builder()
                .id(group.getId())
                .businessId(group.getBusinessId())
                .name(group.getName())
                .description(group.getDescription())
                .groupType(group.getGroupType())
                .color(group.getColor())
                .icon(group.getIcon())
                .sortOrder(group.getSortOrder())
                .criteria(group.getCriteria())
                .memberCount(group.getMemberCount())
                .isActive(group.getIsActive())
                .createdAt(group.getCreatedAt())
                .updatedAt(group.getUpdatedAt())
                .createdBy(group.getCreatedBy())
                .updatedBy(group.getUpdatedBy())
                .build();
    }
    
    /**
     * Map Client domain entity to ClientResponse DTO
     */
    private ClientResponse mapClientToResponse(Client client) {
        return new ClientResponse(
                client.getId(),
                client.getBusinessId(),
                client.getName(),
                client.getIce(),
                client.getRc(),
                client.getAddress(),
                client.getEmail(),
                client.getPhone(),
                client.getCreatedAt(),
                client.getUpdatedAt()
        );
    }
    
    /**
     * Get current user ID from logging context
     */
    private UUID getCurrentUserId() {
        String userIdStr = LoggingContextHolder.getUserId();
        if (userIdStr != null) {
            try {
                return UUID.fromString(userIdStr);
            } catch (IllegalArgumentException e) {
                log.warn("Invalid user ID format in logging context: {}", userIdStr);
            }
        }
        return null;
    }
}

