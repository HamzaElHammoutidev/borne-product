package com.bizsecure.portal.module.client.application.dto;

import jakarta.validation.constraints.NotEmpty;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.Set;
import java.util.UUID;

/**
 * Add Clients to Group Request DTO
 * 
 * Used for bulk operations to add multiple clients to a group
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AddClientsToGroupRequest {
    
    /**
     * Set of client IDs to add to the group
     */
    @NotEmpty(message = "At least one client ID is required")
    private Set<UUID> clientIds;
}

