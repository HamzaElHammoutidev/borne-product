package com.bizsecure.portal.module.client.application.port.secondary;

import com.bizsecure.portal.module.client.domain.entity.Client;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface ClientRepositoryPort {
    
    /**
     * Save a client
     */
    Client save(Client client);
    
    /**
     * Find client by ID and business ID
     */
    Optional<Client> findByIdAndBusinessId(UUID id, UUID businessId);
    
    /**
     * Find all clients by business ID
     */
    List<Client> findByBusinessId(UUID businessId);
    
    /**
     * Search clients by business ID and query
     */
    List<Client> searchByBusinessIdAndQuery(UUID businessId, String query);
    
    /**
     * Delete client by ID and business ID
     */
    void deleteByIdAndBusinessId(UUID id, UUID businessId);
    
    /**
     * Check if client exists by ID and business ID
     */
    boolean existsByIdAndBusinessId(UUID id, UUID businessId);
    
    /**
     * Count clients by business ID
     */
    long countByBusinessId(UUID businessId);
}

