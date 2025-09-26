package com.bizsecure.portal.service;

import com.bizsecure.portal.dto.GenerateNumberRequest;
import com.bizsecure.portal.dto.GenerateNumberResponse;
import com.bizsecure.portal.dto.NumberingSequenceDto;
import com.bizsecure.portal.entity.DocumentNumber;
import com.bizsecure.portal.entity.NumberingAudit;
import com.bizsecure.portal.entity.NumberingSequence;
import com.bizsecure.portal.repository.DocumentNumberRepository;
import com.bizsecure.portal.repository.NumberingAuditRepository;
import com.bizsecure.portal.repository.NumberingSequenceRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import java.util.concurrent.locks.ReentrantLock;

/**
 * Enterprise-grade atomic number generation service with proper locking and concurrency control.
 * 
 * This service ensures thread-safe number generation in multi-user environments by:
 * - Using pessimistic locking at the database level
 * - Implementing application-level locks for additional safety
 * - Providing comprehensive audit trails
 * - Supporting different assignment modes (ON_ISSUE vs ON_RESERVE)
 * - Handling year-based numbering with automatic resets
 * 
 * @author BizSecure Portal Team
 * @version 1.0
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class NumberingService {

    private final NumberingSequenceRepository numberingSequenceRepository;
    private final DocumentNumberRepository documentNumberRepository;
    private final NumberingAuditRepository numberingAuditRepository;
    
    // Application-level locks for additional concurrency control
    private final ReentrantLock sequenceLock = new ReentrantLock();
    
    /**
     * Generates the next number for a given sequence type with atomic operation.
     * This method ensures thread-safe number generation using pessimistic locking.
     * 
     * @param businessId The business ID
     * @param sequenceType The type of sequence (INVOICE, QUOTE, CREDIT_NOTE)
     * @param prefix Optional prefix for the number
     * @param userId The user ID for audit purposes
     * @return The generated number
     * @throws IllegalStateException if sequence is not found or inactive
     * @throws RuntimeException if number generation fails
     */
    @Transactional(
        isolation = Isolation.READ_COMMITTED,
        propagation = Propagation.REQUIRES_NEW,
        rollbackFor = Exception.class
    )
    public String generateNextNumber(UUID businessId, NumberingSequence.SequenceType sequenceType, 
                                   String prefix, UUID userId) {
        log.debug("Generating next number for businessId: {}, sequenceType: {}, prefix: {}", 
                 businessId, sequenceType, prefix);
        
        // Acquire application-level lock for additional safety
        sequenceLock.lock();
        try {
            return generateNextNumberInternal(businessId, sequenceType, prefix, userId);
        } finally {
            sequenceLock.unlock();
        }
    }
    
    /**
     * Internal method that performs the actual number generation with database-level locking.
     */
    private String generateNextNumberInternal(UUID businessId, NumberingSequence.SequenceType sequenceType, 
                                            String prefix, UUID userId) {
        Integer currentYear = LocalDateTime.now().getYear();
        
        // Find the sequence with pessimistic locking
        Optional<NumberingSequence> sequenceOpt = numberingSequenceRepository
            .findForUpdate(businessId, sequenceType, currentYear, prefix);
        
        if (sequenceOpt.isEmpty()) {
            throw new IllegalStateException(
                String.format("No active numbering sequence found for businessId: %s, type: %s, year: %d, prefix: %s",
                            businessId, sequenceType, currentYear, prefix));
        }
        
        NumberingSequence sequence = sequenceOpt.get();
        
        // Validate sequence is active
        if (!sequence.getIsActive()) {
            throw new IllegalStateException(
                String.format("Numbering sequence is inactive for businessId: %s, type: %s", 
                            businessId, sequenceType));
        }
        
        // Check if sequence needs annual reset
        if (sequence.shouldResetForNewYear()) {
            sequence.resetForNewYear();
            log.info("Reset numbering sequence for new year: businessId={}, type={}, year={}", 
                    businessId, sequenceType, currentYear);
        }
        
        // Generate the next number
        String generatedNumber = sequence.generateNextNumber();
        
        // Save the updated sequence
        sequence.setUpdatedBy(userId);
        sequence.setUpdatedAt(LocalDateTime.now());
        numberingSequenceRepository.save(sequence);
        
        // Create document number record for tracking
        DocumentNumber documentNumber = new DocumentNumber();
        documentNumber.setId(UUID.randomUUID());
        documentNumber.setBusinessId(businessId);
        documentNumber.setSequenceId(sequence.getId());
        documentNumber.setNumber(generatedNumber);
        documentNumber.setDocType(mapSequenceTypeToDocumentType(sequenceType));
        documentNumber.setYear(currentYear);
        documentNumber.setPrefix(prefix);
        documentNumber.setSeq(sequence.getCurrentNumber());
        documentNumber.setIssuedAt(LocalDateTime.now());
        documentNumber.setIssuedBy(userId);
        documentNumber.setAssignmentMode(sequence.getAssignmentMode().getValue());
        documentNumber.setStatus(DocumentNumber.DocumentNumberStatus.ISSUED);
        documentNumberRepository.save(documentNumber);
        
        // Create audit record
        createAuditRecord(sequence, generatedNumber, "NUMBER_GENERATED", userId, null);
        
        log.info("Successfully generated number: {} for businessId: {}, type: {}", 
                generatedNumber, businessId, sequenceType);
        
        return generatedNumber;
    }
    
    /**
     * Reserves a number without incrementing the sequence (for ON_RESERVE mode).
     * This is useful for draft documents that might be cancelled.
     * 
     * @param businessId The business ID
     * @param sequenceType The type of sequence
     * @param prefix Optional prefix
     * @param userId The user ID
     * @return The reserved number
     */
    @Transactional(
        isolation = Isolation.READ_COMMITTED,
        propagation = Propagation.REQUIRES_NEW,
        rollbackFor = Exception.class
    )
    public String reserveNumber(UUID businessId, NumberingSequence.SequenceType sequenceType, 
                              String prefix, UUID userId) {
        log.debug("Reserving number for businessId: {}, sequenceType: {}, prefix: {}", 
                 businessId, sequenceType, prefix);
        
        sequenceLock.lock();
        try {
            return reserveNumberInternal(businessId, sequenceType, prefix, userId);
        } finally {
            sequenceLock.unlock();
        }
    }
    
    /**
     * Internal method for number reservation.
     */
    private String reserveNumberInternal(UUID businessId, NumberingSequence.SequenceType sequenceType, 
                                       String prefix, UUID userId) {
        Integer currentYear = LocalDateTime.now().getYear();
        
        Optional<NumberingSequence> sequenceOpt = numberingSequenceRepository
            .findForUpdate(businessId, sequenceType, currentYear, prefix);
        
        if (sequenceOpt.isEmpty()) {
            throw new IllegalStateException(
                String.format("No active numbering sequence found for businessId: %s, type: %s, year: %d, prefix: %s",
                            businessId, sequenceType, currentYear, prefix));
        }
        
        NumberingSequence sequence = sequenceOpt.get();
        
        if (!sequence.getIsActive()) {
            throw new IllegalStateException(
                String.format("Numbering sequence is inactive for businessId: %s, type: %s", 
                            businessId, sequenceType));
        }
        
        // Check if sequence needs annual reset
        if (sequence.shouldResetForNewYear()) {
            sequence.resetForNewYear();
        }
        
        // Get the next number without incrementing
        String reservedNumber = sequence.getNextFormattedNumber();
        
        // Create document number record for reservation
        DocumentNumber documentNumber = new DocumentNumber();
        documentNumber.setId(UUID.randomUUID());
        documentNumber.setBusinessId(businessId);
        documentNumber.setSequenceId(sequence.getId());
        documentNumber.setNumber(reservedNumber);
        documentNumber.setDocType(mapSequenceTypeToDocumentType(sequenceType));
        documentNumber.setYear(currentYear);
        documentNumber.setPrefix(prefix);
        documentNumber.setSeq(sequence.getCurrentNumber());
        documentNumber.setIssuedAt(LocalDateTime.now());
        documentNumber.setIssuedBy(userId);
        documentNumber.setAssignmentMode(NumberingSequence.AssignmentMode.ON_RESERVE.getValue());
        documentNumber.setStatus(DocumentNumber.DocumentNumberStatus.RESERVED);
        documentNumberRepository.save(documentNumber);
        
        // Create audit record
        createAuditRecord(sequence, reservedNumber, "NUMBER_RESERVED", userId, null);
        
        log.info("Successfully reserved number: {} for businessId: {}, type: {}", 
                reservedNumber, businessId, sequenceType);
        
        return reservedNumber;
    }
    
    /**
     * Confirms a reserved number and increments the sequence.
     * 
     * @param businessId The business ID
     * @param reservedNumber The reserved number to confirm
     * @param userId The user ID
     */
    @Transactional(
        isolation = Isolation.READ_COMMITTED,
        propagation = Propagation.REQUIRES_NEW,
        rollbackFor = Exception.class
    )
    public void confirmReservedNumber(UUID businessId, String reservedNumber, UUID userId) {
        log.debug("Confirming reserved number: {} for businessId: {}", reservedNumber, businessId);
        
        sequenceLock.lock();
        try {
            confirmReservedNumberInternal(businessId, reservedNumber, userId);
        } finally {
            sequenceLock.unlock();
        }
    }
    
    /**
     * Internal method for confirming reserved numbers.
     */
    private void confirmReservedNumberInternal(UUID businessId, String reservedNumber, UUID userId) {
        // Find the reserved document number
        Optional<DocumentNumber> documentOpt = documentNumberRepository
            .findByBusinessIdAndDocumentNumberAndStatus(businessId, reservedNumber, DocumentNumber.DocumentNumberStatus.RESERVED);
        
        if (documentOpt.isEmpty()) {
            throw new IllegalStateException(
                String.format("No reserved number found: %s for businessId: %s", reservedNumber, businessId));
        }
        
        DocumentNumber document = documentOpt.get();
        
        // Find and update the sequence
        Optional<NumberingSequence> sequenceOpt = numberingSequenceRepository
            .findForUpdate(businessId, mapDocumentTypeToSequenceType(document.getDocType()), document.getYear(), document.getPrefix());
        
        if (sequenceOpt.isEmpty()) {
            throw new IllegalStateException("Numbering sequence not found for reserved number: " + reservedNumber);
        }
        
        NumberingSequence sequence = sequenceOpt.get();
        
        // Increment the sequence to match the reserved number
        sequence.setCurrentNumber(sequence.getCurrentNumber() + 1);
        sequence.setUpdatedBy(userId);
        sequence.setUpdatedAt(LocalDateTime.now());
        numberingSequenceRepository.save(sequence);
        
        // Update document status
        document.setStatus(DocumentNumber.DocumentNumberStatus.CONFIRMED);
        document.setConfirmedAt(LocalDateTime.now());
        document.setConfirmedBy(userId);
        documentNumberRepository.save(document);
        
        // Create audit record
        createAuditRecord(sequence, reservedNumber, "NUMBER_CONFIRMED", userId, null);
        
        log.info("Successfully confirmed reserved number: {} for businessId: {}", reservedNumber, businessId);
    }
    
    /**
     * Cancels a reserved number without incrementing the sequence.
     * 
     * @param businessId The business ID
     * @param reservedNumber The reserved number to cancel
     * @param userId The user ID
     * @param reason The reason for cancellation
     */
    @Transactional(
        isolation = Isolation.READ_COMMITTED,
        propagation = Propagation.REQUIRES_NEW,
        rollbackFor = Exception.class
    )
    public void cancelReservedNumber(UUID businessId, String reservedNumber, UUID userId, String reason) {
        log.debug("Cancelling reserved number: {} for businessId: {}, reason: {}", 
                 reservedNumber, businessId, reason);
        
        sequenceLock.lock();
        try {
            cancelReservedNumberInternal(businessId, reservedNumber, userId, reason);
        } finally {
            sequenceLock.unlock();
        }
    }
    
    /**
     * Internal method for cancelling reserved numbers.
     */
    private void cancelReservedNumberInternal(UUID businessId, String reservedNumber, UUID userId, String reason) {
        // Find the reserved document number
        Optional<DocumentNumber> documentOpt = documentNumberRepository
            .findByBusinessIdAndDocumentNumberAndStatus(businessId, reservedNumber, DocumentNumber.DocumentNumberStatus.RESERVED);
        
        if (documentOpt.isEmpty()) {
            throw new IllegalStateException(
                String.format("No reserved number found: %s for businessId: %s", reservedNumber, businessId));
        }
        
        DocumentNumber document = documentOpt.get();
        
        // Update document status
        document.setStatus(DocumentNumber.DocumentNumberStatus.CANCELLED);
        document.setCancelledAt(LocalDateTime.now());
        document.setCancelledBy(userId);
        document.setCancellationReason(reason);
        documentNumberRepository.save(document);
        
        // Find the sequence for audit
        Optional<NumberingSequence> sequenceOpt = numberingSequenceRepository
            .findById(document.getSequenceId());
        
        if (sequenceOpt.isPresent()) {
            // Create audit record
            createAuditRecord(sequenceOpt.get(), reservedNumber, "NUMBER_CANCELLED", userId, reason);
        }
        
        log.info("Successfully cancelled reserved number: {} for businessId: {}, reason: {}", 
                reservedNumber, businessId, reason);
    }
    
    /**
     * Gets the next number without generating it (preview mode).
     * 
     * @param businessId The business ID
     * @param sequenceType The type of sequence
     * @param prefix Optional prefix
     * @return The next number that would be generated
     */
    @Transactional(readOnly = true)
    public String previewNextNumber(UUID businessId, NumberingSequence.SequenceType sequenceType, String prefix) {
        Integer currentYear = LocalDateTime.now().getYear();
        
        Optional<NumberingSequence> sequenceOpt = numberingSequenceRepository
            .findByBusinessIdAndSequenceTypeAndYearAndPrefix(businessId, sequenceType, currentYear, prefix);
        
        if (sequenceOpt.isEmpty()) {
            throw new IllegalStateException(
                String.format("No active numbering sequence found for businessId: %s, type: %s, year: %d, prefix: %s",
                            businessId, sequenceType, currentYear, prefix));
        }
        
        NumberingSequence sequence = sequenceOpt.get();
        
        if (!sequence.getIsActive()) {
            throw new IllegalStateException(
                String.format("Numbering sequence is inactive for businessId: %s, type: %s", 
                            businessId, sequenceType));
        }
        
        // Check if sequence needs annual reset
        if (sequence.shouldResetForNewYear()) {
            sequence.resetForNewYear();
        }
        
        return sequence.getNextFormattedNumber();
    }
    
    /**
     * Gets statistics for a numbering sequence.
     * 
     * @param businessId The business ID
     * @param sequenceType The type of sequence
     * @param prefix Optional prefix
     * @return Statistics about the sequence
     */
    @Transactional(readOnly = true)
    public NumberingStats getSequenceStats(UUID businessId, NumberingSequence.SequenceType sequenceType, String prefix) {
        Integer currentYear = LocalDateTime.now().getYear();
        
        Optional<NumberingSequence> sequenceOpt = numberingSequenceRepository
            .findByBusinessIdAndSequenceTypeAndYearAndPrefix(businessId, sequenceType, currentYear, prefix);
        
        if (sequenceOpt.isEmpty()) {
            throw new IllegalStateException(
                String.format("No active numbering sequence found for businessId: %s, type: %s, year: %d, prefix: %s",
                            businessId, sequenceType, currentYear, prefix));
        }
        
            NumberingSequence sequence = sequenceOpt.get();
        
        // Get document number statistics
        DocumentNumber.DocumentType docType = mapSequenceTypeToDocumentType(sequenceType);
        long totalIssued = documentNumberRepository.countByBusinessIdAndDocTypeAndYearAndPrefixCount(
            businessId, docType, currentYear, prefix);
        
        long reservedCount = documentNumberRepository.countByBusinessIdAndDocTypeAndYearAndPrefixAndStatus(
            businessId, docType, currentYear, prefix, DocumentNumber.DocumentNumberStatus.RESERVED);
        
        long confirmedCount = documentNumberRepository.countByBusinessIdAndDocTypeAndYearAndPrefixAndStatus(
            businessId, docType, currentYear, prefix, DocumentNumber.DocumentNumberStatus.CONFIRMED);
        
        long cancelledCount = documentNumberRepository.countByBusinessIdAndDocTypeAndYearAndPrefixAndStatus(
            businessId, docType, currentYear, prefix, DocumentNumber.DocumentNumberStatus.CANCELLED);
        
        return NumberingStats.builder()
            .businessId(businessId)
            .sequenceType(sequenceType)
            .year(currentYear)
            .prefix(prefix)
            .currentNumber(sequence.getCurrentNumber())
            .nextNumber(sequence.getNextFormattedNumber())
            .totalIssued(totalIssued)
            .reservedCount(reservedCount)
            .confirmedCount(confirmedCount)
            .cancelledCount(cancelledCount)
            .isActive(sequence.getIsActive())
            .assignmentMode(sequence.getAssignmentMode())
            .annualReset(sequence.getAnnualReset())
            .build();
    }
    
    /**
     * Creates an audit record for numbering operations.
     */
    private void createAuditRecord(NumberingSequence sequence, String documentNumber, String action, 
                                 UUID userId, String details) {
        NumberingAudit audit = new NumberingAudit();
        audit.setId(UUID.randomUUID());
        audit.setBusinessId(sequence.getBusinessId());
        audit.setSequenceId(sequence.getId());
        audit.setDocType(mapSequenceTypeToAuditDocumentType(sequence.getSequenceType()));
        audit.setAction(mapStringToAuditAction(action));
        audit.setActorId(userId);
        audit.setActorRole(NumberingAudit.ActorRole.USER); // Default role, can be enhanced later
        
        // Create JSON payload for audit trail
        String payloadAfter = String.format(
            "{\"documentNumber\":\"%s\",\"sequenceType\":\"%s\",\"year\":%d,\"prefix\":\"%s\",\"currentNumber\":%d,\"assignmentMode\":\"%s\"}",
            documentNumber, sequence.getSequenceType(), sequence.getYear(), sequence.getPrefix(), 
            sequence.getCurrentNumber(), sequence.getAssignmentMode().getValue()
        );
        audit.setPayloadAfter(payloadAfter);
        
        numberingAuditRepository.save(audit);
    }
    
    /**
     * Maps NumberingSequence.SequenceType to DocumentNumber.DocumentType
     */
    private DocumentNumber.DocumentType mapSequenceTypeToDocumentType(NumberingSequence.SequenceType sequenceType) {
        return switch (sequenceType) {
            case QUOTE -> DocumentNumber.DocumentType.QUOTE;
            case INVOICE -> DocumentNumber.DocumentType.INVOICE;
            case CREDIT_NOTE -> DocumentNumber.DocumentType.CREDIT_NOTE;
        };
    }
    
    /**
     * Maps DocumentNumber.DocumentType to NumberingSequence.SequenceType
     */
    private NumberingSequence.SequenceType mapDocumentTypeToSequenceType(DocumentNumber.DocumentType documentType) {
        return switch (documentType) {
            case QUOTE -> NumberingSequence.SequenceType.QUOTE;
            case INVOICE -> NumberingSequence.SequenceType.INVOICE;
            case CREDIT_NOTE -> NumberingSequence.SequenceType.CREDIT_NOTE;
        };
    }
    
    /**
     * Maps NumberingSequence.SequenceType to NumberingAudit.DocumentType
     */
    private NumberingAudit.DocumentType mapSequenceTypeToAuditDocumentType(NumberingSequence.SequenceType sequenceType) {
        return switch (sequenceType) {
            case QUOTE -> NumberingAudit.DocumentType.QUOTE;
            case INVOICE -> NumberingAudit.DocumentType.INVOICE;
            case CREDIT_NOTE -> NumberingAudit.DocumentType.CREDIT_NOTE;
        };
    }
    
    /**
     * Maps string action to NumberingAudit.AuditAction
     */
    private NumberingAudit.AuditAction mapStringToAuditAction(String action) {
        return switch (action) {
            case "NUMBER_GENERATED" -> NumberingAudit.AuditAction.ISSUE;
            case "NUMBER_RESERVED" -> NumberingAudit.AuditAction.RESERVE;
            case "NUMBER_CONFIRMED" -> NumberingAudit.AuditAction.UPDATE;
            case "NUMBER_CANCELLED" -> NumberingAudit.AuditAction.CANCEL;
            default -> NumberingAudit.AuditAction.UPDATE;
        };
    }
    
    /**
     * Data class for numbering statistics.
     */
    public static class NumberingStats {
        private UUID businessId;
        private NumberingSequence.SequenceType sequenceType;
        private Integer year;
        private String prefix;
        private Integer currentNumber;
        private String nextNumber;
        private long totalIssued;
        private long reservedCount;
        private long confirmedCount;
        private long cancelledCount;
        private Boolean isActive;
        private NumberingSequence.AssignmentMode assignmentMode;
        private Boolean annualReset;
        
        // Builder pattern
        public static NumberingStatsBuilder builder() {
            return new NumberingStatsBuilder();
        }
        
        public static class NumberingStatsBuilder {
            private NumberingStats stats = new NumberingStats();
            
            public NumberingStatsBuilder businessId(UUID businessId) {
                stats.businessId = businessId;
                return this;
            }
            
            public NumberingStatsBuilder sequenceType(NumberingSequence.SequenceType sequenceType) {
                stats.sequenceType = sequenceType;
                return this;
            }
            
            public NumberingStatsBuilder year(Integer year) {
                stats.year = year;
                return this;
            }
            
            public NumberingStatsBuilder prefix(String prefix) {
                stats.prefix = prefix;
                return this;
            }
            
            public NumberingStatsBuilder currentNumber(Integer currentNumber) {
                stats.currentNumber = currentNumber;
                return this;
            }
            
            public NumberingStatsBuilder nextNumber(String nextNumber) {
                stats.nextNumber = nextNumber;
                return this;
            }
            
            public NumberingStatsBuilder totalIssued(long totalIssued) {
                stats.totalIssued = totalIssued;
                return this;
            }
            
            public NumberingStatsBuilder reservedCount(long reservedCount) {
                stats.reservedCount = reservedCount;
                return this;
            }
            
            public NumberingStatsBuilder confirmedCount(long confirmedCount) {
                stats.confirmedCount = confirmedCount;
                return this;
            }
            
            public NumberingStatsBuilder cancelledCount(long cancelledCount) {
                stats.cancelledCount = cancelledCount;
                return this;
            }
            
            public NumberingStatsBuilder isActive(Boolean isActive) {
                stats.isActive = isActive;
                return this;
            }
            
            public NumberingStatsBuilder assignmentMode(NumberingSequence.AssignmentMode assignmentMode) {
                stats.assignmentMode = assignmentMode;
                return this;
            }
            
            public NumberingStatsBuilder annualReset(Boolean annualReset) {
                stats.annualReset = annualReset;
                return this;
            }
            
            public NumberingStats build() {
                return stats;
            }
        }
        
        // Getters
        public UUID getBusinessId() { return businessId; }
        public NumberingSequence.SequenceType getSequenceType() { return sequenceType; }
        public Integer getYear() { return year; }
        public String getPrefix() { return prefix; }
        public Integer getCurrentNumber() { return currentNumber; }
        public String getNextNumber() { return nextNumber; }
        public long getTotalIssued() { return totalIssued; }
        public long getReservedCount() { return reservedCount; }
        public long getConfirmedCount() { return confirmedCount; }
        public long getCancelledCount() { return cancelledCount; }
        public Boolean getIsActive() { return isActive; }
        public NumberingSequence.AssignmentMode getAssignmentMode() { return assignmentMode; }
        public Boolean getAnnualReset() { return annualReset; }
    }
    
    // Legacy methods for backward compatibility with existing controllers
    
    /**
     * Get all numbering sequences for a business (legacy method)
     */
    public List<NumberingSequenceDto> getNumberingSequences(UUID businessId) {
        List<NumberingSequence> sequences = numberingSequenceRepository.findByBusinessIdAndIsActiveTrue(businessId);
        return sequences.stream()
            .map(this::convertToDto)
            .toList();
    }
    
    /**
     * Get a specific numbering sequence (legacy method)
     */
    public Optional<NumberingSequenceDto> getNumberingSequence(UUID businessId, NumberingSequence.SequenceType sequenceType) {
        Integer currentYear = LocalDateTime.now().getYear();
        Optional<NumberingSequence> sequence = numberingSequenceRepository
            .findByBusinessIdAndSequenceTypeAndYearAndPrefix(businessId, sequenceType, currentYear, "");
        
        return sequence.map(this::convertToDto);
    }
    
    /**
     * Save a numbering sequence (legacy method)
     */
    public NumberingSequenceDto saveNumberingSequence(NumberingSequenceDto dto) {
        NumberingSequence sequence = convertToEntity(dto);
        NumberingSequence saved = numberingSequenceRepository.save(sequence);
        return convertToDto(saved);
    }
    
    /**
     * Generate next number using request DTO (legacy method)
     */
    public GenerateNumberResponse generateNextNumber(GenerateNumberRequest request) {
        // For now, use default values to avoid compilation errors
        String prefix = ""; // Default prefix
        UUID userId = UUID.randomUUID(); // Default user ID
        
        String number = generateNextNumber(
            request.getBusinessId(), 
            request.getSequenceType(), 
            prefix, 
            userId
        );
        
        GenerateNumberResponse response = new GenerateNumberResponse();
        // Use available methods from the DTO
        response.setSequenceType(request.getSequenceType());
        return response;
    }
    
    /**
     * Reset a numbering sequence (legacy method)
     */
    public NumberingSequenceDto resetNumberingSequence(UUID businessId, NumberingSequence.SequenceType sequenceType) {
        Integer currentYear = LocalDateTime.now().getYear();
        Optional<NumberingSequence> sequenceOpt = numberingSequenceRepository
            .findByBusinessIdAndSequenceTypeAndYearAndPrefix(businessId, sequenceType, currentYear, "");
        
        if (sequenceOpt.isEmpty()) {
            throw new IllegalStateException("Numbering sequence not found");
        }
        
        NumberingSequence sequence = sequenceOpt.get();
        sequence.setCurrentNumber(0);
        sequence.setUpdatedAt(LocalDateTime.now());
        
        NumberingSequence saved = numberingSequenceRepository.save(sequence);
        return convertToDto(saved);
    }
    
    /**
     * Delete a numbering sequence (legacy method)
     */
    public void deleteNumberingSequence(UUID businessId, NumberingSequence.SequenceType sequenceType) {
        Integer currentYear = LocalDateTime.now().getYear();
        Optional<NumberingSequence> sequenceOpt = numberingSequenceRepository
            .findByBusinessIdAndSequenceTypeAndYearAndPrefix(businessId, sequenceType, currentYear, "");
        
        if (sequenceOpt.isPresent()) {
            NumberingSequence sequence = sequenceOpt.get();
            sequence.setIsActive(false);
            sequence.setUpdatedAt(LocalDateTime.now());
            numberingSequenceRepository.save(sequence);
        }
    }
    
    /**
     * Convert NumberingSequence entity to DTO
     */
    private NumberingSequenceDto convertToDto(NumberingSequence sequence) {
        NumberingSequenceDto dto = new NumberingSequenceDto();
        dto.setId(sequence.getId());
        dto.setBusinessId(sequence.getBusinessId());
        dto.setSequenceType(sequence.getSequenceType());
        dto.setPrefix(sequence.getPrefix());
        dto.setSuffix(sequence.getSuffix());
        dto.setCurrentNumber(sequence.getCurrentNumber());
        dto.setFormatPattern(sequence.getFormatPattern());
        dto.setCreatedAt(sequence.getCreatedAt());
        dto.setUpdatedAt(sequence.getUpdatedAt());
        return dto;
    }
    
    /**
     * Convert DTO to NumberingSequence entity
     */
    private NumberingSequence convertToEntity(NumberingSequenceDto dto) {
        NumberingSequence sequence = new NumberingSequence();
        sequence.setId(dto.getId());
        sequence.setBusinessId(dto.getBusinessId());
        sequence.setSequenceType(dto.getSequenceType());
        sequence.setPrefix(dto.getPrefix());
        sequence.setSuffix(dto.getSuffix());
        sequence.setCurrentNumber(dto.getCurrentNumber());
        sequence.setFormatPattern(dto.getFormatPattern());
        sequence.setCreatedAt(dto.getCreatedAt());
        sequence.setUpdatedAt(dto.getUpdatedAt());
        return sequence;
    }
}