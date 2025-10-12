package com.bizsecure.portal.module.business.application.port.secondary;

import com.bizsecure.portal.module.business.domain.entity.Business;

import java.util.Optional;
import java.util.UUID;

public interface BusinessRepositoryPort {
    
    /**
     * Save a business entity
     */
    Business save(Business business);
    
    /**
     * Find business by ID
     */
    Optional<Business> findById(UUID id);
    
    /**
     * Find business by owner ID
     */
    Optional<Business> findByOwnerId(UUID ownerId);
    
    /**
     * Check if business exists by ID
     */
    boolean existsById(UUID id);
    
    /**
     * Delete business by ID
     */
    void deleteById(UUID id);
    
    /**
     * Delete all businesses (for testing purposes)
     */
    void deleteAll();
}
