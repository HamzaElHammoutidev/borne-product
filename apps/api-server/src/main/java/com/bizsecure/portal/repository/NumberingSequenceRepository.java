package com.bizsecure.portal.repository;

import com.bizsecure.portal.entity.NumberingSequence;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.UUID;

@Repository
public interface NumberingSequenceRepository extends JpaRepository<NumberingSequence, UUID> {
    
    /**
     * Find numbering sequence by business ID and sequence type
     */
    Optional<NumberingSequence> findByBusinessIdAndSequenceType(UUID businessId, NumberingSequence.SequenceType sequenceType);
    
    /**
     * Check if a numbering sequence exists for a business and type
     */
    boolean existsByBusinessIdAndSequenceType(UUID businessId, NumberingSequence.SequenceType sequenceType);
    
    /**
     * Find all numbering sequences for a business
     */
    java.util.List<NumberingSequence> findByBusinessId(UUID businessId);
    
    /**
     * Get the next number for a sequence and increment it atomically
     */
    @Query("SELECT ns FROM NumberingSequence ns WHERE ns.businessId = :businessId AND ns.sequenceType = :sequenceType")
    Optional<NumberingSequence> findForUpdate(@Param("businessId") UUID businessId, @Param("sequenceType") NumberingSequence.SequenceType sequenceType);
}
