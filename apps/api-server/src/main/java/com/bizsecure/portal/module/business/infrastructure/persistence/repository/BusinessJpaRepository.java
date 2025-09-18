package com.bizsecure.portal.module.business.infrastructure.persistence.repository;

import com.bizsecure.portal.module.business.infrastructure.persistence.entity.BusinessEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.UUID;

@Repository
public interface BusinessJpaRepository extends JpaRepository<BusinessEntity, UUID> {
    
    /**
     * Find business by owner ID
     * @param ownerId the owner user ID
     * @return the business if found
     */
    Optional<BusinessEntity> findByOwnerId(UUID ownerId);
    
    /**
     * Check if business exists by owner ID
     * @param ownerId the owner user ID
     * @return true if business exists
     */
    boolean existsByOwnerId(UUID ownerId);
}
