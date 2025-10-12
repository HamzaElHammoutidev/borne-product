package com.bizsecure.portal.module.client.infrastructure.persistence.repository;

import com.bizsecure.portal.module.client.infrastructure.persistence.entity.ClientGroupMemberEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Set;
import java.util.UUID;

/**
 * ClientGroupMember JPA Repository
 * 
 * Spring Data JPA repository for many-to-many relationship between clients and groups.
 * 
 * @author BizSecure Engineering Team
 */
@Repository
public interface ClientGroupMemberJpaRepository extends JpaRepository<ClientGroupMemberEntity, UUID> {
    
    /**
     * Find all members of a group
     */
    List<ClientGroupMemberEntity> findByGroupId(UUID groupId);
    
    /**
     * Find all groups a client belongs to
     */
    List<ClientGroupMemberEntity> findByClientId(UUID clientId);
    
    /**
     * Find specific membership record
     */
    @Query("SELECT m FROM ClientGroupMemberEntity m WHERE m.groupId = :groupId AND m.clientId = :clientId")
    ClientGroupMemberEntity findByGroupIdAndClientId(@Param("groupId") UUID groupId, 
                                                      @Param("clientId") UUID clientId);
    
    /**
     * Check if membership exists
     */
    boolean existsByGroupIdAndClientId(UUID groupId, UUID clientId);
    
    /**
     * Delete membership record
     */
    void deleteByGroupIdAndClientId(UUID groupId, UUID clientId);
    
    /**
     * Delete all memberships for a group (when group is deleted)
     */
    void deleteByGroupId(UUID groupId);
    
    /**
     * Delete all memberships for a client (when client is deleted)
     */
    void deleteByClientId(UUID clientId);
    
    /**
     * Count members in a group
     */
    long countByGroupId(UUID groupId);
    
    /**
     * Get all client IDs in a group
     */
    @Query("SELECT m.clientId FROM ClientGroupMemberEntity m WHERE m.groupId = :groupId")
    Set<UUID> findClientIdsByGroupId(@Param("groupId") UUID groupId);
}

