package com.bizsecure.portal.module.client.application.port.secondary;

import com.bizsecure.portal.module.client.domain.entity.Client;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.math.BigDecimal;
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
    
    /**
     * Find clients with advanced filters and pagination
     */
    Page<Client> findWithFilters(UUID businessId, String clientType, String industry, 
                                  List<String> tags, BigDecimal minBalance, BigDecimal maxBalance, 
                                  String searchQuery, Boolean isActive, Pageable pageable);
}

