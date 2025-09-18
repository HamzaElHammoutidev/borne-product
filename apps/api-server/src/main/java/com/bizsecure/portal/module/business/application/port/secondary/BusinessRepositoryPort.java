package com.bizsecure.portal.module.business.application.port.secondary;

import com.bizsecure.portal.module.business.domain.entity.Business;

import java.util.Optional;
import java.util.UUID;

public interface BusinessRepositoryPort {
    
    /**
     * Save a business entity
     * @param business the business to save
     * @return the saved business
     */
    Business save(Business business);
    
    /**
     * Find business by ID
     * @param id the business ID
     * @return the business if found
     */
    Optional<Business> findById(UUID id);
    
    /**
     * Find business by owner ID
     * @param ownerId the owner user ID
     * @return the business if found
     */
    Optional<Business> findByOwnerId(UUID ownerId);
    
    /**
     * Delete business by ID
     * @param id the business ID
     */
    void deleteById(UUID id);
    
    /**
     * Delete all businesses (for testing purposes)
     */
    void deleteAll();
}
