package com.bizsecure.portal.module.client.application.port.primary;

import com.bizsecure.portal.module.client.application.dto.CreateClientRequest;
import com.bizsecure.portal.module.client.application.dto.UpdateClientRequest;
import com.bizsecure.portal.module.client.application.dto.ClientResponse;
import com.bizsecure.portal.module.client.application.dto.ClientStatsResponse;
import com.bizsecure.portal.module.client.application.dto.ClientFilterRequest;
import com.bizsecure.portal.module.client.application.dto.PagedClientResponse;

import java.util.List;
import java.util.UUID;

public interface ClientUseCase {
    
    /**
     * Create a new client
     */
    ClientResponse createClient(UUID businessId, CreateClientRequest request);
    
    /**
     * Get client by ID
     */
    ClientResponse getClientById(UUID businessId, UUID clientId);
    
    /**
     * Get all clients for a business
     */
    List<ClientResponse> getAllClients(UUID businessId);
    
    /**
     * Update client information
     */
    ClientResponse updateClient(UUID businessId, UUID clientId, UpdateClientRequest request);
    
    /**
     * Delete client
     */
    void deleteClient(UUID businessId, UUID clientId);
    
    /**
     * Search clients by query
     */
    List<ClientResponse> searchClients(UUID businessId, String query);
    
    /**
     * Get client statistics for a business
     */
    ClientStatsResponse getClientStats(UUID businessId);
    
    /**
     * Get clients with advanced filtering and pagination
     */
    PagedClientResponse getClientsWithFilters(UUID businessId, ClientFilterRequest filterRequest);
}
