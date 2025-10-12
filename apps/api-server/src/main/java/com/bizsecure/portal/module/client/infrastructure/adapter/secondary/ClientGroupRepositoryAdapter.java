package com.bizsecure.portal.module.client.infrastructure.adapter.secondary;

import com.bizsecure.portal.common.logging.LoggingContextHolder;
import com.bizsecure.portal.module.client.application.port.secondary.ClientGroupRepositoryPort;
import com.bizsecure.portal.module.client.domain.entity.ClientGroup;
import com.bizsecure.portal.module.client.infrastructure.persistence.entity.ClientGroupEntity;
import com.bizsecure.portal.module.client.infrastructure.persistence.entity.ClientGroupMemberEntity;
import com.bizsecure.portal.module.client.infrastructure.persistence.repository.ClientGroupJpaRepository;
import com.bizsecure.portal.module.client.infrastructure.persistence.repository.ClientGroupMemberJpaRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

/**
 * ClientGroup Repository Adapter
 * 
 * Implements ClientGroupRepositoryPort (secondary port) and adapts JPA repository operations.
 * Converts between ClientGroup (domain) and ClientGroupEntity (JPA).
 * Manages many-to-many relationship via ClientGroupMemberEntity.
 * 
 * @author BizSecure Engineering Team
 */
@Component
@RequiredArgsConstructor
@Slf4j
public class ClientGroupRepositoryAdapter implements ClientGroupRepositoryPort {
    
    private final ClientGroupJpaRepository groupJpaRepository;
    private final ClientGroupMemberJpaRepository memberJpaRepository;
    
    @Override
    public ClientGroup save(ClientGroup group) {
        ClientGroupEntity entity = mapToEntity(group);
        ClientGroupEntity savedEntity = groupJpaRepository.save(entity);
        
        // Sync member count with actual membership count
        long actualCount = memberJpaRepository.countByGroupId(savedEntity.getId());
        if (savedEntity.getMemberCount() != actualCount) {
            savedEntity.setMemberCount((int) actualCount);
            savedEntity = groupJpaRepository.save(savedEntity);
        }
        
        return mapToDomain(savedEntity);
    }
    
    @Override
    public Optional<ClientGroup> findByIdAndBusinessId(UUID groupId, UUID businessId) {
        return groupJpaRepository.findByIdAndBusinessId(groupId, businessId)
                .map(this::mapToDomain);
    }
    
    @Override
    public List<ClientGroup> findByBusinessId(UUID businessId) {
        return groupJpaRepository.findByBusinessIdOrderBySortOrderAsc(businessId)
                .stream()
                .map(this::mapToDomain)
                .collect(Collectors.toList());
    }
    
    @Override
    public List<ClientGroup> findActiveByBusinessId(UUID businessId) {
        return groupJpaRepository.findByBusinessIdAndIsActiveTrueOrderBySortOrderAsc(businessId)
                .stream()
                .map(this::mapToDomain)
                .collect(Collectors.toList());
    }
    
    @Override
    public Optional<ClientGroup> findByNameAndBusinessId(String name, UUID businessId) {
        return groupJpaRepository.findByNameAndBusinessId(name, businessId)
                .map(this::mapToDomain);
    }
    
    @Override
    public boolean existsByIdAndBusinessId(UUID groupId, UUID businessId) {
        return groupJpaRepository.existsByIdAndBusinessId(groupId, businessId);
    }
    
    @Override
    public boolean existsByNameAndBusinessId(String name, UUID businessId) {
        return groupJpaRepository.existsByNameAndBusinessId(name, businessId);
    }
    
    @Override
    public void deleteByIdAndBusinessId(UUID groupId, UUID businessId) {
        // First delete all memberships
        memberJpaRepository.deleteByGroupId(groupId);
        
        // Then delete the group
        groupJpaRepository.deleteByIdAndBusinessId(groupId, businessId);
    }
    
    @Override
    public long countByBusinessId(UUID businessId) {
        return groupJpaRepository.countByBusinessId(businessId);
    }
    
    @Override
    public void addClientToGroup(UUID groupId, UUID clientId) {
        // Check if membership already exists
        if (!memberJpaRepository.existsByGroupIdAndClientId(groupId, clientId)) {
            UUID currentUserId = getCurrentUserId();
            ClientGroupMemberEntity membership = new ClientGroupMemberEntity(groupId, clientId, currentUserId);
            memberJpaRepository.save(membership);
            
            // Update group member count
            updateGroupMemberCount(groupId);
            
            log.debug("Client {} added to group {}", clientId, groupId);
        }
    }
    
    @Override
    public void removeClientFromGroup(UUID groupId, UUID clientId) {
        memberJpaRepository.deleteByGroupIdAndClientId(groupId, clientId);
        
        // Update group member count
        updateGroupMemberCount(groupId);
        
        log.debug("Client {} removed from group {}", clientId, groupId);
    }
    
    @Override
    public Set<UUID> getGroupMemberIds(UUID groupId) {
        return memberJpaRepository.findClientIdsByGroupId(groupId);
    }
    
    @Override
    public List<ClientGroup> findGroupsByClientId(UUID clientId) {
        List<ClientGroupMemberEntity> memberships = memberJpaRepository.findByClientId(clientId);
        
        return memberships.stream()
                .map(membership -> groupJpaRepository.findById(membership.getGroupId()))
                .filter(Optional::isPresent)
                .map(Optional::get)
                .map(this::mapToDomain)
                .collect(Collectors.toList());
    }
    
    @Override
    public void removeClientFromAllGroups(UUID clientId) {
        List<ClientGroupMemberEntity> memberships = memberJpaRepository.findByClientId(clientId);
        
        // Delete all memberships
        memberJpaRepository.deleteByClientId(clientId);
        
        // Update member counts for all affected groups
        Set<UUID> affectedGroupIds = memberships.stream()
                .map(ClientGroupMemberEntity::getGroupId)
                .collect(Collectors.toSet());
        
        for (UUID groupId : affectedGroupIds) {
            updateGroupMemberCount(groupId);
        }
        
        log.debug("Client {} removed from {} groups", clientId, affectedGroupIds.size());
    }
    
    // Private helper methods
    
    /**
     * Update cached member count for a group
     */
    private void updateGroupMemberCount(UUID groupId) {
        groupJpaRepository.findById(groupId).ifPresent(group -> {
            long count = memberJpaRepository.countByGroupId(groupId);
            group.setMemberCount((int) count);
            groupJpaRepository.save(group);
        });
    }
    
    /**
     * Map ClientGroup domain entity to ClientGroupEntity JPA entity
     */
    private ClientGroupEntity mapToEntity(ClientGroup group) {
        ClientGroupEntity entity = new ClientGroupEntity();
        entity.setId(group.getId());
        entity.setBusinessId(group.getBusinessId());
        entity.setName(group.getName());
        entity.setDescription(group.getDescription());
        entity.setGroupType(group.getGroupType());
        entity.setColor(group.getColor());
        entity.setIcon(group.getIcon());
        entity.setSortOrder(group.getSortOrder());
        entity.setCriteria(group.getCriteria());
        entity.setMemberCount(group.getMemberCount());
        entity.setIsActive(group.getIsActive());
        entity.setCreatedAt(group.getCreatedAt());
        entity.setUpdatedAt(group.getUpdatedAt());
        entity.setCreatedBy(group.getCreatedBy());
        entity.setUpdatedBy(group.getUpdatedBy());
        return entity;
    }
    
    /**
     * Map ClientGroupEntity JPA entity to ClientGroup domain entity
     */
    private ClientGroup mapToDomain(ClientGroupEntity entity) {
        // Get member client IDs for this group
        Set<UUID> memberIds = memberJpaRepository.findClientIdsByGroupId(entity.getId());
        
        return new ClientGroup(
                entity.getId(),
                entity.getBusinessId(),
                entity.getName(),
                entity.getDescription(),
                entity.getGroupType(),
                entity.getColor(),
                entity.getIcon(),
                entity.getSortOrder(),
                entity.getCriteria(),
                memberIds,
                entity.getMemberCount(),
                entity.getIsActive(),
                entity.getCreatedAt(),
                entity.getUpdatedAt(),
                entity.getCreatedBy(),
                entity.getUpdatedBy()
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

