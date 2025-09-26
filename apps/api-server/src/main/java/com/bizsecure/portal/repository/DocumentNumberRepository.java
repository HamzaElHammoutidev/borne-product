package com.bizsecure.portal.repository;

import com.bizsecure.portal.entity.DocumentNumber;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface DocumentNumberRepository extends JpaRepository<DocumentNumber, UUID> {
    
    /**
     * Find document numbers by business ID
     */
    List<DocumentNumber> findByBusinessId(UUID businessId);
    
    /**
     * Find document numbers by business ID and document type
     */
    List<DocumentNumber> findByBusinessIdAndDocType(UUID businessId, DocumentNumber.DocumentType docType);
    
    /**
     * Find document numbers by business ID, document type, and year
     */
    List<DocumentNumber> findByBusinessIdAndDocTypeAndYear(UUID businessId, DocumentNumber.DocumentType docType, Integer year);
    
    /**
     * Find document numbers by business ID, document type, year, and prefix
     */
    List<DocumentNumber> findByBusinessIdAndDocTypeAndYearAndPrefix(UUID businessId, DocumentNumber.DocumentType docType, Integer year, String prefix);
    
    /**
     * Find document number by business ID and number
     */
    Optional<DocumentNumber> findByBusinessIdAndNumber(UUID businessId, String number);
    
    /**
     * Find document number by document ID and document table
     */
    Optional<DocumentNumber> findByDocumentIdAndDocumentTable(UUID documentId, String documentTable);
    
    /**
     * Find document numbers by status
     */
    List<DocumentNumber> findByBusinessIdAndStatus(UUID businessId, DocumentNumber.DocumentNumberStatus status);
    
    /**
     * Find the highest sequence number for a given business, document type, year, and prefix
     */
    @Query("SELECT MAX(dn.seq) FROM DocumentNumber dn WHERE dn.businessId = :businessId AND dn.docType = :docType AND dn.year = :year AND dn.prefix = :prefix")
    Optional<Integer> findMaxSeqByBusinessIdAndDocTypeAndYearAndPrefix(
        @Param("businessId") UUID businessId, 
        @Param("docType") DocumentNumber.DocumentType docType, 
        @Param("year") Integer year, 
        @Param("prefix") String prefix
    );
    
    /**
     * Count document numbers by business ID, document type, year, and prefix
     */
    @Query("SELECT COUNT(dn) FROM DocumentNumber dn WHERE dn.businessId = :businessId AND dn.docType = :docType AND dn.year = :year AND dn.prefix = :prefix")
    Long countByBusinessIdAndDocTypeAndYearAndPrefix(
        @Param("businessId") UUID businessId, 
        @Param("docType") DocumentNumber.DocumentType docType, 
        @Param("year") Integer year, 
        @Param("prefix") String prefix
    );
    
    /**
     * Find document numbers issued within a date range
     */
    @Query("SELECT dn FROM DocumentNumber dn WHERE dn.businessId = :businessId AND dn.issuedAt BETWEEN :startDate AND :endDate ORDER BY dn.issuedAt DESC")
    List<DocumentNumber> findByBusinessIdAndIssuedAtBetween(
        @Param("businessId") UUID businessId, 
        @Param("startDate") java.time.LocalDateTime startDate, 
        @Param("endDate") java.time.LocalDateTime endDate
    );
    
    /**
     * Find cancelled document numbers
     */
    List<DocumentNumber> findByBusinessIdAndStatusOrderByCancelledAtDesc(UUID businessId, DocumentNumber.DocumentNumberStatus status);
    
    /**
     * Check if a number already exists for a business
     */
    boolean existsByBusinessIdAndNumber(UUID businessId, String number);
    
    /**
     * Find document numbers by issued by user
     */
    List<DocumentNumber> findByBusinessIdAndIssuedBy(UUID businessId, UUID issuedBy);

    /**
     * Find document number by business ID, document number, and status
     */
    @Query("SELECT dn FROM DocumentNumber dn WHERE dn.businessId = :businessId AND dn.number = :documentNumber AND dn.status = :status")
    Optional<DocumentNumber> findByBusinessIdAndDocumentNumberAndStatus(@Param("businessId") UUID businessId, 
                                                                       @Param("documentNumber") String documentNumber, 
                                                                       @Param("status") DocumentNumber.DocumentNumberStatus status);

    /**
     * Count document numbers by business ID, document type, year, and prefix
     */
    @Query("SELECT COUNT(dn) FROM DocumentNumber dn WHERE dn.businessId = :businessId AND dn.docType = :docType AND dn.year = :year AND dn.prefix = :prefix")
    long countByBusinessIdAndDocTypeAndYearAndPrefixCount(@Param("businessId") UUID businessId, 
                                                         @Param("docType") DocumentNumber.DocumentType docType, 
                                                         @Param("year") Integer year, 
                                                         @Param("prefix") String prefix);

    /**
     * Count document numbers by business ID, document type, year, prefix, and status
     */
    @Query("SELECT COUNT(dn) FROM DocumentNumber dn WHERE dn.businessId = :businessId AND dn.docType = :docType AND dn.year = :year AND dn.prefix = :prefix AND dn.status = :status")
    long countByBusinessIdAndDocTypeAndYearAndPrefixAndStatus(@Param("businessId") UUID businessId, 
                                                             @Param("docType") DocumentNumber.DocumentType docType, 
                                                             @Param("year") Integer year, 
                                                             @Param("prefix") String prefix, 
                                                             @Param("status") DocumentNumber.DocumentNumberStatus status);
}
