package com.bizsecure.portal.module.invoice.infrastructure.adapter.secondary;

import com.bizsecure.portal.module.invoice.application.port.secondary.CreditNoteRepositoryPort;
import com.bizsecure.portal.module.invoice.domain.entity.CreditNote;
import com.bizsecure.portal.module.invoice.domain.entity.CreditNoteLine;
import com.bizsecure.portal.module.invoice.domain.valueobject.CreditNoteStatus;
import com.bizsecure.portal.module.invoice.domain.valueobject.CreditNoteType;
import com.bizsecure.portal.module.invoice.infrastructure.persistence.entity.CreditNoteEntity;
import com.bizsecure.portal.module.invoice.infrastructure.persistence.entity.CreditNoteLineEntity;
import com.bizsecure.portal.module.invoice.infrastructure.persistence.repository.CreditNoteJpaRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import java.util.stream.Collectors;

/**
 * Repository adapter for credit note operations
 * Maps between domain entities and JPA entities
 */
@Component
@Transactional
public class CreditNoteRepositoryAdapter implements CreditNoteRepositoryPort {
    
    private static final Logger logger = LoggerFactory.getLogger(CreditNoteRepositoryAdapter.class);
    
    @Autowired
    private CreditNoteJpaRepository creditNoteJpaRepository;
    
    @Override
    public CreditNote save(CreditNote creditNote) {
        logger.debug("Saving credit note: {}", creditNote.getId());
        
        CreditNoteEntity entity = mapToEntity(creditNote);
        CreditNoteEntity savedEntity = creditNoteJpaRepository.save(entity);
        
        logger.debug("Credit note saved with ID: {}", savedEntity.getId());
        return mapToDomain(savedEntity);
    }
    
    @Override
    public Optional<CreditNote> findById(UUID creditNoteId) {
        logger.debug("Finding credit note by ID: {}", creditNoteId);
        
        return creditNoteJpaRepository.findById(creditNoteId)
                .map(this::mapToDomain);
    }
    
    @Override
    public Optional<CreditNote> findByIdAndBusinessId(UUID creditNoteId, UUID businessId) {
        logger.debug("Finding credit note by ID: {} and business ID: {}", creditNoteId, businessId);
        
        return creditNoteJpaRepository.findByIdAndBusinessId(creditNoteId, businessId)
                .map(this::mapToDomain);
    }
    
    @Override
    public List<CreditNote> findByBusinessId(UUID businessId) {
        logger.debug("Finding all credit notes for business: {}", businessId);
        
        return creditNoteJpaRepository.findByBusinessId(businessId).stream()
                .map(this::mapToDomain)
                .collect(Collectors.toList());
    }
    
    @Override
    public Page<CreditNote> findByBusinessId(UUID businessId, Pageable pageable) {
        logger.debug("Finding credit notes for business: {} with pagination", businessId);
        
        return creditNoteJpaRepository.findByBusinessId(businessId, pageable)
                .map(this::mapToDomain);
    }
    
    @Override
    public List<CreditNote> findByBusinessIdAndStatus(UUID businessId, CreditNoteStatus status) {
        logger.debug("Finding credit notes for business: {} and status: {}", businessId, status);
        
        CreditNoteEntity.Status entityStatus = mapToEntityStatus(status);
        return creditNoteJpaRepository.findByBusinessIdAndStatus(businessId, entityStatus).stream()
                .map(this::mapToDomain)
                .collect(Collectors.toList());
    }
    
    @Override
    public Page<CreditNote> findByBusinessIdAndStatus(UUID businessId, CreditNoteStatus status, Pageable pageable) {
        logger.debug("Finding credit notes for business: {} and status: {} with pagination", businessId, status);
        
        CreditNoteEntity.Status entityStatus = mapToEntityStatus(status);
        return creditNoteJpaRepository.findByBusinessIdAndStatus(businessId, entityStatus, pageable)
                .map(this::mapToDomain);
    }
    
    @Override
    public List<CreditNote> findByBusinessIdAndCreditType(UUID businessId, CreditNoteType creditType) {
        logger.debug("Finding credit notes for business: {} and credit type: {}", businessId, creditType);
        
        CreditNoteEntity.CreditType entityCreditType = mapToEntityCreditType(creditType);
        return creditNoteJpaRepository.findByBusinessIdAndCreditType(businessId, entityCreditType).stream()
                .map(this::mapToDomain)
                .collect(Collectors.toList());
    }
    
    @Override
    public List<CreditNote> findByOriginalInvoiceId(UUID originalInvoiceId) {
        logger.debug("Finding credit notes for original invoice: {}", originalInvoiceId);
        
        return creditNoteJpaRepository.findByOriginalInvoiceId(originalInvoiceId).stream()
                .map(this::mapToDomain)
                .collect(Collectors.toList());
    }
    
    @Override
    public List<CreditNote> findByBusinessIdAndOriginalInvoiceId(UUID businessId, UUID originalInvoiceId) {
        logger.debug("Finding credit notes for business: {} and original invoice: {}", businessId, originalInvoiceId);
        
        return creditNoteJpaRepository.findByBusinessIdAndOriginalInvoiceId(businessId, originalInvoiceId).stream()
                .map(this::mapToDomain)
                .collect(Collectors.toList());
    }
    
    @Override
    public Optional<CreditNote> findByBusinessIdAndCreditNoteNumber(UUID businessId, String creditNoteNumber) {
        logger.debug("Finding credit note for business: {} and number: {}", businessId, creditNoteNumber);
        
        return creditNoteJpaRepository.findByBusinessIdAndCreditNoteNumber(businessId, creditNoteNumber)
                .map(this::mapToDomain);
    }
    
    @Override
    public List<CreditNote> findByBusinessIdAndIssueDateBetween(UUID businessId, LocalDate startDate, LocalDate endDate) {
        logger.debug("Finding credit notes for business: {} between dates: {} and {}", businessId, startDate, endDate);
        
        return creditNoteJpaRepository.findByBusinessIdAndIssueDateBetween(businessId, startDate, endDate).stream()
                .map(this::mapToDomain)
                .collect(Collectors.toList());
    }
    
    @Override
    public Page<CreditNote> findByBusinessIdAndIssueDateBetween(UUID businessId, LocalDate startDate, LocalDate endDate, Pageable pageable) {
        logger.debug("Finding credit notes for business: {} between dates: {} and {} with pagination", businessId, startDate, endDate);
        
        return creditNoteJpaRepository.findByBusinessIdAndIssueDateBetween(businessId, startDate, endDate, pageable)
                .map(this::mapToDomain);
    }
    
    @Override
    public List<CreditNote> findByBusinessIdAndCreatedBy(UUID businessId, UUID createdBy) {
        logger.debug("Finding credit notes for business: {} and created by: {}", businessId, createdBy);
        
        return creditNoteJpaRepository.findByBusinessIdAndCreatedBy(businessId, createdBy).stream()
                .map(this::mapToDomain)
                .collect(Collectors.toList());
    }
    
    @Override
    public long countByBusinessId(UUID businessId) {
        logger.debug("Counting credit notes for business: {}", businessId);
        
        return creditNoteJpaRepository.countByBusinessId(businessId);
    }
    
    @Override
    public long countByBusinessIdAndStatus(UUID businessId, CreditNoteStatus status) {
        logger.debug("Counting credit notes for business: {} and status: {}", businessId, status);
        
        CreditNoteEntity.Status entityStatus = mapToEntityStatus(status);
        return creditNoteJpaRepository.countByBusinessIdAndStatus(businessId, entityStatus);
    }
    
    @Override
    public long countByBusinessIdAndCreditType(UUID businessId, CreditNoteType creditType) {
        logger.debug("Counting credit notes for business: {} and credit type: {}", businessId, creditType);
        
        CreditNoteEntity.CreditType entityCreditType = mapToEntityCreditType(creditType);
        return creditNoteJpaRepository.countByBusinessIdAndCreditType(businessId, entityCreditType);
    }
    
    @Override
    public boolean existsByIdAndBusinessId(UUID creditNoteId, UUID businessId) {
        logger.debug("Checking if credit note exists for ID: {} and business: {}", creditNoteId, businessId);
        
        return creditNoteJpaRepository.existsByIdAndBusinessId(creditNoteId, businessId);
    }
    
    @Override
    public boolean existsByBusinessIdAndCreditNoteNumber(UUID businessId, String creditNoteNumber) {
        logger.debug("Checking if credit note number exists for business: {} and number: {}", businessId, creditNoteNumber);
        
        return creditNoteJpaRepository.existsByBusinessIdAndCreditNoteNumber(businessId, creditNoteNumber);
    }
    
    @Override
    public void deleteById(UUID creditNoteId) {
        logger.debug("Deleting credit note by ID: {}", creditNoteId);
        
        creditNoteJpaRepository.deleteById(creditNoteId);
    }
    
    @Override
    public void deleteByIdAndBusinessId(UUID creditNoteId, UUID businessId) {
        logger.debug("Deleting credit note by ID: {} and business: {}", creditNoteId, businessId);
        
        // Note: JPA doesn't have a direct method for this, so we need to check existence first
        if (creditNoteJpaRepository.existsByIdAndBusinessId(creditNoteId, businessId)) {
            creditNoteJpaRepository.deleteById(creditNoteId);
        }
    }
    
    @Override
    public List<CreditNote> searchCreditNotes(UUID businessId, String searchTerm, CreditNoteStatus status, 
                                            CreditNoteType creditType, LocalDate startDate, LocalDate endDate) {
        logger.debug("Searching credit notes for business: {} with term: {}", businessId, searchTerm);
        
        CreditNoteEntity.Status entityStatus = status != null ? mapToEntityStatus(status) : null;
        CreditNoteEntity.CreditType entityCreditType = creditType != null ? mapToEntityCreditType(creditType) : null;
        
        return creditNoteJpaRepository.searchCreditNotes(businessId, searchTerm, entityStatus, entityCreditType, startDate, endDate).stream()
                .map(this::mapToDomain)
                .collect(Collectors.toList());
    }
    
    @Override
    public Page<CreditNote> searchCreditNotes(UUID businessId, String searchTerm, CreditNoteStatus status, 
                                            CreditNoteType creditType, LocalDate startDate, LocalDate endDate, 
                                            Pageable pageable) {
        logger.debug("Searching credit notes for business: {} with term: {} and pagination", businessId, searchTerm);
        
        CreditNoteEntity.Status entityStatus = status != null ? mapToEntityStatus(status) : null;
        CreditNoteEntity.CreditType entityCreditType = creditType != null ? mapToEntityCreditType(creditType) : null;
        
        return creditNoteJpaRepository.searchCreditNotes(businessId, searchTerm, entityStatus, entityCreditType, startDate, endDate, pageable)
                .map(this::mapToDomain);
    }
    
    @Override
    public CreditNoteStatistics getCreditNoteStatistics(UUID businessId) {
        logger.debug("Getting credit note statistics for business: {}", businessId);
        
        Object[] stats = creditNoteJpaRepository.getCreditNoteStatistics(businessId);
        if (stats == null || stats.length == 0) {
            return new CreditNoteStatistics(0, 0, 0, 0, 0, 0, 0.0, 0.0, 0.0);
        }
        
        // Handle H2 database returning nested Object arrays
        Object[] result = (Object[]) stats[0];
        if (result == null || result.length == 0) {
            return new CreditNoteStatistics(0, 0, 0, 0, 0, 0, 0.0, 0.0, 0.0);
        }
        
        // Handle different return types from H2 database
        long totalCreditNotes = result[0] != null ? ((Number) result[0]).longValue() : 0L;
        long draftCreditNotes = result[1] != null ? ((Number) result[1]).longValue() : 0L;
        long validatedCreditNotes = result[2] != null ? ((Number) result[2]).longValue() : 0L;
        long cancelledCreditNotes = result[3] != null ? ((Number) result[3]).longValue() : 0L;
        long productReturnCreditNotes = result[4] != null ? ((Number) result[4]).longValue() : 0L;
        long financialCreditNotes = result[5] != null ? ((Number) result[5]).longValue() : 0L;
        double totalAmount = result[6] != null ? ((Number) result[6]).doubleValue() : 0.0;
        double totalVat = result[7] != null ? ((Number) result[7]).doubleValue() : 0.0;
        double subtotal = result[8] != null ? ((Number) result[8]).doubleValue() : 0.0;
        
        return new CreditNoteStatistics(
            totalCreditNotes,
            draftCreditNotes,
            validatedCreditNotes,
            cancelledCreditNotes,
            productReturnCreditNotes,
            financialCreditNotes,
            totalAmount,
            totalVat,
            subtotal
        );
    }
    
    // Mapping methods
    
    /**
     * Map domain entity to JPA entity
     */
    private CreditNoteEntity mapToEntity(CreditNote domain) {
        CreditNoteEntity entity = new CreditNoteEntity();
        entity.setId(domain.getId());
        entity.setBusinessId(domain.getBusinessId());
        entity.setOriginalInvoiceId(domain.getOriginalInvoiceId());
        entity.setCreditNoteNumber(domain.getCreditNoteNumber().getValue());
        entity.setIssueDate(domain.getIssueDate());
        entity.setReason(domain.getReason());
        entity.setCreditType(mapToEntityCreditType(domain.getCreditType()));
        entity.setStatus(mapToEntityStatus(domain.getStatus()));
        entity.setTotalAmount(domain.getTotalAmount().getAmount());
        entity.setTotalVat(domain.getTotalVat().getAmount());
        entity.setSubtotal(domain.getSubtotal().getAmount());
        entity.setNotes(domain.getNotes());
        entity.setCreatedBy(domain.getCreatedBy());
        entity.setCreatedAt(domain.getCreatedAt());
        entity.setUpdatedAt(domain.getUpdatedAt());
        entity.setStatusChangedAt(domain.getStatusChangedAt());
        entity.setStatusChangedBy(domain.getStatusChangedBy());
        
        // Map lines
        List<CreditNoteLineEntity> lineEntities = domain.getLines().stream()
                .map(this::mapToEntityLine)
                .collect(Collectors.toList());
        entity.setLines(lineEntities);
        
        return entity;
    }
    
    /**
     * Map JPA entity to domain entity
     */
    private CreditNote mapToDomain(CreditNoteEntity entity) {
        CreditNote domain = new CreditNote();
        domain.setId(entity.getId());
        domain.setBusinessId(entity.getBusinessId());
        domain.setOriginalInvoiceId(entity.getOriginalInvoiceId());
        domain.setCreditNoteNumber(new com.bizsecure.portal.module.invoice.domain.valueobject.CreditNoteNumber(entity.getCreditNoteNumber()));
        domain.setIssueDate(entity.getIssueDate());
        domain.setReason(entity.getReason());
        domain.setCreditType(mapToDomainCreditType(entity.getCreditType()));
        domain.setStatus(mapToDomainStatus(entity.getStatus()));
        domain.setTotalAmount(new com.bizsecure.portal.module.invoice.domain.valueobject.Money(entity.getTotalAmount()));
        domain.setTotalVat(new com.bizsecure.portal.module.invoice.domain.valueobject.Money(entity.getTotalVat()));
        domain.setSubtotal(new com.bizsecure.portal.module.invoice.domain.valueobject.Money(entity.getSubtotal()));
        domain.setNotes(entity.getNotes());
        domain.setCreatedBy(entity.getCreatedBy());
        domain.setCreatedAt(entity.getCreatedAt());
        domain.setUpdatedAt(entity.getUpdatedAt());
        domain.setStatusChangedAt(entity.getStatusChangedAt());
        domain.setStatusChangedBy(entity.getStatusChangedBy());
        
        // Map lines
        List<CreditNoteLine> domainLines = entity.getLines().stream()
                .map(this::mapToDomainLine)
                .collect(Collectors.toList());
        domain.setLines(domainLines);
        
        return domain;
    }
    
    /**
     * Map domain line to JPA line entity
     */
    private CreditNoteLineEntity mapToEntityLine(CreditNoteLine domainLine) {
        CreditNoteLineEntity entityLine = new CreditNoteLineEntity();
        entityLine.setId(domainLine.getId());
        entityLine.setCreditNoteId(domainLine.getCreditNoteId());
        entityLine.setOriginalInvoiceItemId(domainLine.getOriginalInvoiceItemId());
        entityLine.setProductId(domainLine.getProductId());
        entityLine.setDescription(domainLine.getDescription());
        entityLine.setQuantity(domainLine.getQuantity());
        entityLine.setUnitPrice(domainLine.getUnitPrice().getAmount());
        entityLine.setVatRate(domainLine.getVatRate());
        entityLine.setLineTotal(domainLine.getLineTotal().getAmount());
        entityLine.setVatAmount(domainLine.getVatAmount().getAmount());
        entityLine.setTotalAmount(domainLine.getTotalAmount().getAmount());
        entityLine.setSortOrder(domainLine.getSortOrder());
        entityLine.setNotes(domainLine.getNotes());
        entityLine.setCreatedAt(domainLine.getCreatedAt());
        entityLine.setUpdatedAt(domainLine.getUpdatedAt());
        return entityLine;
    }
    
    /**
     * Map JPA line entity to domain line
     */
    private CreditNoteLine mapToDomainLine(CreditNoteLineEntity entityLine) {
        CreditNoteLine domainLine = new CreditNoteLine();
        domainLine.setId(entityLine.getId());
        domainLine.setCreditNoteId(entityLine.getCreditNoteId());
        domainLine.setOriginalInvoiceItemId(entityLine.getOriginalInvoiceItemId());
        domainLine.setProductId(entityLine.getProductId());
        domainLine.setDescription(entityLine.getDescription());
        domainLine.setQuantity(entityLine.getQuantity());
        domainLine.setUnitPrice(new com.bizsecure.portal.module.invoice.domain.valueobject.Money(entityLine.getUnitPrice()));
        domainLine.setVatRate(entityLine.getVatRate());
        domainLine.setLineTotal(new com.bizsecure.portal.module.invoice.domain.valueobject.Money(entityLine.getLineTotal()));
        domainLine.setVatAmount(new com.bizsecure.portal.module.invoice.domain.valueobject.Money(entityLine.getVatAmount()));
        domainLine.setTotalAmount(new com.bizsecure.portal.module.invoice.domain.valueobject.Money(entityLine.getTotalAmount()));
        domainLine.setSortOrder(entityLine.getSortOrder());
        domainLine.setNotes(entityLine.getNotes());
        domainLine.setCreatedAt(entityLine.getCreatedAt());
        domainLine.setUpdatedAt(entityLine.getUpdatedAt());
        return domainLine;
    }
    
    /**
     * Map domain status to entity status
     */
    private CreditNoteEntity.Status mapToEntityStatus(CreditNoteStatus domainStatus) {
        return CreditNoteEntity.Status.fromCode(domainStatus.getCode());
    }
    
    /**
     * Map entity status to domain status
     */
    private CreditNoteStatus mapToDomainStatus(CreditNoteEntity.Status entityStatus) {
        return CreditNoteStatus.fromCode(entityStatus.getCode());
    }
    
    /**
     * Map domain credit type to entity credit type
     */
    private CreditNoteEntity.CreditType mapToEntityCreditType(CreditNoteType domainCreditType) {
        return CreditNoteEntity.CreditType.fromCode(domainCreditType.getCode());
    }
    
    /**
     * Map entity credit type to domain credit type
     */
    private CreditNoteType mapToDomainCreditType(CreditNoteEntity.CreditType entityCreditType) {
        return CreditNoteType.fromCode(entityCreditType.getCode());
    }
}
