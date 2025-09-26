package com.bizsecure.portal.service;

import com.bizsecure.portal.entity.NumberingAudit;
import com.bizsecure.portal.entity.NumberingSequence;
import com.bizsecure.portal.repository.NumberingAuditRepository;
import com.bizsecure.portal.security.NumberingSecurityService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

/**
 * Service for managing numbering system audit trails.
 * Provides comprehensive audit logging and reporting capabilities.
 * 
 * @author BizSecure Portal Team
 * @version 1.0
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class NumberingAuditService {

    private final NumberingAuditRepository auditRepository;
    private final NumberingSecurityService securityService;

    /**
     * Create an audit record for a numbering operation
     */
    @Transactional
    public void createAuditRecord(UUID businessId, UUID sequenceId, String documentNumber, 
                                NumberingAudit.AuditAction action, UUID actorId, 
                                String payloadBefore, String payloadAfter, String ipAddress, String userAgent) {
        
        // Validate permissions
        securityService.validatePermission(NumberingSecurityService.NumberingPermission.VIEW_AUDIT);
        
        NumberingAudit audit = new NumberingAudit();
        audit.setId(UUID.randomUUID());
        audit.setBusinessId(businessId);
        audit.setSequenceId(sequenceId);
        audit.setDocType(mapSequenceTypeToAuditDocumentType(documentNumber));
        audit.setAction(action);
        audit.setActorId(actorId);
        audit.setActorRole(NumberingAudit.ActorRole.USER); // Default role, can be enhanced
        audit.setPayloadBefore(payloadBefore);
        audit.setPayloadAfter(payloadAfter);
        audit.setIpAddress(ipAddress);
        audit.setUserAgent(userAgent);
        
        auditRepository.save(audit);
        
        log.debug("Created audit record for action {} by user {} on sequence {}", 
                 action, actorId, sequenceId);
    }

    /**
     * Get audit records for a specific business
     */
    @Transactional(readOnly = true)
    public Page<NumberingAudit> getAuditRecordsByBusiness(UUID businessId, Pageable pageable) {
        // Validate permissions
        securityService.validatePermission(NumberingSecurityService.NumberingPermission.VIEW_AUDIT);
        securityService.validateBusinessAccess(businessId);
        
        return auditRepository.findByBusinessIdOrderByCreatedAtDesc(businessId, pageable);
    }

    /**
     * Get audit records for a specific sequence
     */
    @Transactional(readOnly = true)
    public Page<NumberingAudit> getAuditRecordsBySequence(UUID sequenceId, Pageable pageable) {
        // Validate permissions
        securityService.validatePermission(NumberingSecurityService.NumberingPermission.VIEW_AUDIT);
        
        return auditRepository.findBySequenceIdOrderByCreatedAtDesc(sequenceId, pageable);
    }

    /**
     * Get audit records for a specific user
     */
    @Transactional(readOnly = true)
    public Page<NumberingAudit> getAuditRecordsByUser(UUID userId, Pageable pageable) {
        // Validate permissions
        securityService.validatePermission(NumberingSecurityService.NumberingPermission.VIEW_AUDIT);
        
        return auditRepository.findByActorIdOrderByCreatedAtDesc(userId, pageable);
    }

    /**
     * Get audit records within a date range
     */
    @Transactional(readOnly = true)
    public Page<NumberingAudit> getAuditRecordsByDateRange(UUID businessId, LocalDateTime startDate, 
                                                          LocalDateTime endDate, Pageable pageable) {
        // Validate permissions
        securityService.validatePermission(NumberingSecurityService.NumberingPermission.VIEW_AUDIT);
        securityService.validateBusinessAccess(businessId);
        
        return auditRepository.findByBusinessIdAndCreatedAtBetweenOrderByCreatedAtDesc(
            businessId, startDate, endDate, pageable);
    }

    /**
     * Get audit records by action type
     */
    @Transactional(readOnly = true)
    public Page<NumberingAudit> getAuditRecordsByAction(UUID businessId, NumberingAudit.AuditAction action, 
                                                       Pageable pageable) {
        // Validate permissions
        securityService.validatePermission(NumberingSecurityService.NumberingPermission.VIEW_AUDIT);
        securityService.validateBusinessAccess(businessId);
        
        return auditRepository.findByBusinessIdAndActionOrderByCreatedAtDesc(businessId, action, pageable);
    }

    /**
     * Get audit statistics for a business
     */
    @Transactional(readOnly = true)
    public AuditStatistics getAuditStatistics(UUID businessId) {
        // Validate permissions
        securityService.validatePermission(NumberingSecurityService.NumberingPermission.VIEW_AUDIT);
        securityService.validateBusinessAccess(businessId);
        
        long totalRecords = auditRepository.countByBusinessId(businessId);
        long todayRecords = auditRepository.countByBusinessIdAndCreatedAtAfter(
            businessId, LocalDateTime.now().toLocalDate().atStartOfDay());
        long thisWeekRecords = auditRepository.countByBusinessIdAndCreatedAtAfter(
            businessId, LocalDateTime.now().minusWeeks(1));
        long thisMonthRecords = auditRepository.countByBusinessIdAndCreatedAtAfter(
            businessId, LocalDateTime.now().minusMonths(1));
        
        return AuditStatistics.builder()
            .businessId(businessId)
            .totalRecords(totalRecords)
            .todayRecords(todayRecords)
            .thisWeekRecords(thisWeekRecords)
            .thisMonthRecords(thisMonthRecords)
            .build();
    }

    /**
     * Get audit records for compliance reporting
     */
    @Transactional(readOnly = true)
    public List<NumberingAudit> getComplianceAuditRecords(UUID businessId, LocalDateTime startDate, 
                                                         LocalDateTime endDate) {
        // Validate permissions
        securityService.validatePermission(NumberingSecurityService.NumberingPermission.VIEW_AUDIT);
        securityService.validateBusinessAccess(businessId);
        
        return auditRepository.findByBusinessIdAndCreatedAtBetweenOrderByCreatedAtDesc(
            businessId, startDate, endDate, Pageable.unpaged()).getContent();
    }

    /**
     * Export audit records for a business
     */
    @Transactional(readOnly = true)
    public List<NumberingAudit> exportAuditRecords(UUID businessId, LocalDateTime startDate, 
                                                  LocalDateTime endDate) {
        // Validate permissions
        securityService.validatePermission(NumberingSecurityService.NumberingPermission.VIEW_AUDIT);
        securityService.validateBusinessAccess(businessId);
        
        return auditRepository.findByBusinessIdAndCreatedAtBetweenOrderByCreatedAtDesc(
            businessId, startDate, endDate, Pageable.unpaged()).getContent();
    }

    /**
     * Map sequence type to audit document type
     */
    private NumberingAudit.DocumentType mapSequenceTypeToAuditDocumentType(String documentNumber) {
        if (documentNumber == null) {
            return NumberingAudit.DocumentType.INVOICE; // Default
        }
        
        String upperNumber = documentNumber.toUpperCase();
        if (upperNumber.contains("QUOTE") || upperNumber.contains("DEV")) {
            return NumberingAudit.DocumentType.QUOTE;
        } else if (upperNumber.contains("CREDIT") || upperNumber.contains("AVOIR")) {
            return NumberingAudit.DocumentType.CREDIT_NOTE;
        } else {
            return NumberingAudit.DocumentType.INVOICE;
        }
    }

    /**
     * Data class for audit statistics
     */
    public static class AuditStatistics {
        private UUID businessId;
        private long totalRecords;
        private long todayRecords;
        private long thisWeekRecords;
        private long thisMonthRecords;
        
        // Builder pattern
        public static AuditStatisticsBuilder builder() {
            return new AuditStatisticsBuilder();
        }
        
        public static class AuditStatisticsBuilder {
            private AuditStatistics stats = new AuditStatistics();
            
            public AuditStatisticsBuilder businessId(UUID businessId) {
                stats.businessId = businessId;
                return this;
            }
            
            public AuditStatisticsBuilder totalRecords(long totalRecords) {
                stats.totalRecords = totalRecords;
                return this;
            }
            
            public AuditStatisticsBuilder todayRecords(long todayRecords) {
                stats.todayRecords = todayRecords;
                return this;
            }
            
            public AuditStatisticsBuilder thisWeekRecords(long thisWeekRecords) {
                stats.thisWeekRecords = thisWeekRecords;
                return this;
            }
            
            public AuditStatisticsBuilder thisMonthRecords(long thisMonthRecords) {
                stats.thisMonthRecords = thisMonthRecords;
                return this;
            }
            
            public AuditStatistics build() {
                return stats;
            }
        }
        
        // Getters
        public UUID getBusinessId() { return businessId; }
        public long getTotalRecords() { return totalRecords; }
        public long getTodayRecords() { return todayRecords; }
        public long getThisWeekRecords() { return thisWeekRecords; }
        public long getThisMonthRecords() { return thisMonthRecords; }
    }
}
