package com.bizsecure.portal.repository;

import com.bizsecure.portal.entity.NumberingSequence;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import jakarta.persistence.LockModeType;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface NumberingSequenceRepository extends JpaRepository<NumberingSequence, UUID> {
    
    /**
     * Find numbering sequence by business ID and sequence type
     */
    Optional<NumberingSequence> findByBusinessIdAndSequenceType(UUID businessId, NumberingSequence.SequenceType sequenceType);
    
    /**
     * Find numbering sequence by business ID, sequence type, year, and prefix
     */
    Optional<NumberingSequence> findByBusinessIdAndSequenceTypeAndYearAndPrefix(
        UUID businessId, 
        NumberingSequence.SequenceType sequenceType, 
        Integer year, 
        String prefix
    );
    
    /**
     * Check if a numbering sequence exists for a business and type
     */
    boolean existsByBusinessIdAndSequenceType(UUID businessId, NumberingSequence.SequenceType sequenceType);
    
    /**
     * Check if a numbering sequence exists for a business, type, year, and prefix
     */
    boolean existsByBusinessIdAndSequenceTypeAndYearAndPrefix(
        UUID businessId, 
        NumberingSequence.SequenceType sequenceType, 
        Integer year, 
        String prefix
    );
    
    /**
     * Find all numbering sequences for a business
     */
    List<NumberingSequence> findByBusinessId(UUID businessId);
    
    /**
     * Find all active numbering sequences for a business
     */
    List<NumberingSequence> findByBusinessIdAndIsActiveTrue(UUID businessId);
    
    /**
     * Find numbering sequences by business ID and year
     */
    List<NumberingSequence> findByBusinessIdAndYear(UUID businessId, Integer year);
    
    /**
     * Find active numbering sequences by business ID and year
     */
    List<NumberingSequence> findByBusinessIdAndYearAndIsActiveTrue(UUID businessId, Integer year);
    
    /**
     * Find numbering sequences by business ID, sequence type, and year
     */
    List<NumberingSequence> findByBusinessIdAndSequenceTypeAndYear(
        UUID businessId, 
        NumberingSequence.SequenceType sequenceType, 
        Integer year
    );
    
    /**
     * Find active numbering sequences by business ID, sequence type, and year
     */
    List<NumberingSequence> findByBusinessIdAndSequenceTypeAndYearAndIsActiveTrue(
        UUID businessId, 
        NumberingSequence.SequenceType sequenceType, 
        Integer year
    );
    
    /**
     * Get the next number for a sequence and increment it atomically with pessimistic locking
     */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT ns FROM NumberingSequence ns WHERE ns.businessId = :businessId AND ns.sequenceType = :sequenceType AND ns.year = :year AND ns.prefix = :prefix")
    Optional<NumberingSequence> findForUpdate(
        @Param("businessId") UUID businessId, 
        @Param("sequenceType") NumberingSequence.SequenceType sequenceType,
        @Param("year") Integer year,
        @Param("prefix") String prefix
    );
    
    /**
     * Find sequences that need annual reset
     */
    @Query("SELECT ns FROM NumberingSequence ns WHERE ns.businessId = :businessId AND ns.annualReset = true AND ns.year < :currentYear")
    List<NumberingSequence> findSequencesNeedingAnnualReset(@Param("businessId") UUID businessId, @Param("currentYear") Integer currentYear);
    
    /**
     * Count sequences by business ID and sequence type
     */
    long countByBusinessIdAndSequenceType(UUID businessId, NumberingSequence.SequenceType sequenceType);
    
    /**
     * Find sequences by assignment mode
     */
    List<NumberingSequence> findByBusinessIdAndAssignmentMode(UUID businessId, NumberingSequence.AssignmentMode assignmentMode);
}
