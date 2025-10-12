package com.bizsecure.portal.module.client.application.dto;

import jakarta.validation.constraints.NotEmpty;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.Set;
import java.util.UUID;

/**
 * Remove Clients from Group Request DTO
 * 
 * Used for bulk operations to remove multiple clients from a group
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class RemoveClientsFromGroupRequest {
    
    /**
     * Set of client IDs to remove from the group
     */
    @NotEmpty(message = "At least one client ID is required")
    private Set<UUID> clientIds;
}

