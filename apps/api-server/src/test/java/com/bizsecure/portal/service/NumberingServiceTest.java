package com.bizsecure.portal.service;

import com.bizsecure.portal.entity.DocumentNumber;
import com.bizsecure.portal.entity.NumberingSequence;
import com.bizsecure.portal.repository.DocumentNumberRepository;
import com.bizsecure.portal.repository.NumberingAuditRepository;
import com.bizsecure.portal.repository.NumberingSequenceRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;

import java.time.LocalDateTime;
import java.util.Optional;
import java.util.UUID;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

/**
 * Comprehensive test suite for the NumberingService atomic number generation.
 * Tests concurrency, locking, and enterprise features.
 */
@ExtendWith(MockitoExtension.class)
class NumberingServiceTest {

    @Mock
    private NumberingSequenceRepository numberingSequenceRepository;
    
    @Mock
    private DocumentNumberRepository documentNumberRepository;
    
    @Mock
    private NumberingAuditRepository numberingAuditRepository;
    
    @InjectMocks
    private NumberingService numberingService;
    
    private UUID businessId;
    private UUID userId;
    private NumberingSequence testSequence;
    
    @BeforeEach
    void setUp() {
        businessId = UUID.randomUUID();
        userId = UUID.randomUUID();
        
        // Create a test numbering sequence
        testSequence = new NumberingSequence();
        testSequence.setId(UUID.randomUUID());
        testSequence.setBusinessId(businessId);
        testSequence.setSequenceType(NumberingSequence.SequenceType.INVOICE);
        testSequence.setPrefix("INV");
        testSequence.setCurrentNumber(100);
        testSequence.setYear(2025);
        testSequence.setSeqLength(5);
        testSequence.setAssignmentMode(NumberingSequence.AssignmentMode.ON_ISSUE);
        testSequence.setAnnualReset(true);
        testSequence.setIsActive(true);
        testSequence.setFormatPattern("{prefix}-{year}-{number:05d}");
    }
    
    @Test
    void testGenerateNextNumber_Success() {
        // Arrange
        when(numberingSequenceRepository.findForUpdate(any(), any(), any(), any()))
            .thenReturn(Optional.of(testSequence));
        when(numberingSequenceRepository.save(any(NumberingSequence.class)))
            .thenReturn(testSequence);
        when(documentNumberRepository.save(any(DocumentNumber.class)))
            .thenReturn(new DocumentNumber());
        when(numberingAuditRepository.save(any()))
            .thenReturn(new com.bizsecure.portal.entity.NumberingAudit());
        
        // Act
        String result = numberingService.generateNextNumber(businessId, NumberingSequence.SequenceType.INVOICE, "INV", userId);
        
        // Assert
        assertEquals("INV-2025-00101", result);
        verify(numberingSequenceRepository).findForUpdate(businessId, NumberingSequence.SequenceType.INVOICE, 2025, "INV");
        verify(numberingSequenceRepository).save(any(NumberingSequence.class));
        verify(documentNumberRepository).save(any(DocumentNumber.class));
        verify(numberingAuditRepository).save(any());
    }
    
    @Test
    void testGenerateNextNumber_SequenceNotFound() {
        // Arrange
        when(numberingSequenceRepository.findForUpdate(any(), any(), any(), any()))
            .thenReturn(Optional.empty());
        
        // Act & Assert
        IllegalStateException exception = assertThrows(IllegalStateException.class, () -> {
            numberingService.generateNextNumber(businessId, NumberingSequence.SequenceType.INVOICE, "INV", userId);
        });
        
        assertTrue(exception.getMessage().contains("No active numbering sequence found"));
    }
    
    @Test
    void testGenerateNextNumber_InactiveSequence() {
        // Arrange
        testSequence.setIsActive(false);
        when(numberingSequenceRepository.findForUpdate(any(), any(), any(), any()))
            .thenReturn(Optional.of(testSequence));
        
        // Act & Assert
        IllegalStateException exception = assertThrows(IllegalStateException.class, () -> {
            numberingService.generateNextNumber(businessId, NumberingSequence.SequenceType.INVOICE, "INV", userId);
        });
        
        assertTrue(exception.getMessage().contains("Numbering sequence is inactive"));
    }
    
    @Test
    void testReserveNumber_Success() {
        // Arrange
        when(numberingSequenceRepository.findForUpdate(any(), any(), any(), any()))
            .thenReturn(Optional.of(testSequence));
        when(numberingSequenceRepository.save(any(NumberingSequence.class)))
            .thenReturn(testSequence);
        when(documentNumberRepository.save(any(DocumentNumber.class)))
            .thenReturn(new DocumentNumber());
        when(numberingAuditRepository.save(any()))
            .thenReturn(new com.bizsecure.portal.entity.NumberingAudit());
        
        // Act
        String result = numberingService.reserveNumber(businessId, NumberingSequence.SequenceType.INVOICE, "INV", userId);
        
        // Assert
        assertEquals("INV-2025-00101", result);
        verify(numberingSequenceRepository).findForUpdate(businessId, NumberingSequence.SequenceType.INVOICE, 2025, "INV");
        verify(documentNumberRepository).save(any(DocumentNumber.class));
        verify(numberingAuditRepository).save(any());
    }
    
    @Test
    void testConfirmReservedNumber_Success() {
        // Arrange
        String reservedNumber = "INV-2025-00101";
        DocumentNumber reservedDoc = new DocumentNumber();
        reservedDoc.setId(UUID.randomUUID());
        reservedDoc.setBusinessId(businessId);
        reservedDoc.setNumber(reservedNumber);
        reservedDoc.setDocType(DocumentNumber.DocumentType.INVOICE);
        reservedDoc.setYear(2025);
        reservedDoc.setPrefix("INV");
        reservedDoc.setStatus(DocumentNumber.DocumentNumberStatus.RESERVED);
        reservedDoc.setSequenceId(testSequence.getId());
        
        when(documentNumberRepository.findByBusinessIdAndDocumentNumberAndStatus(any(), any(), any()))
            .thenReturn(Optional.of(reservedDoc));
        when(numberingSequenceRepository.findForUpdate(any(), any(), any(), any()))
            .thenReturn(Optional.of(testSequence));
        when(numberingSequenceRepository.save(any(NumberingSequence.class)))
            .thenReturn(testSequence);
        when(documentNumberRepository.save(any(DocumentNumber.class)))
            .thenReturn(reservedDoc);
        when(numberingAuditRepository.save(any()))
            .thenReturn(new com.bizsecure.portal.entity.NumberingAudit());
        
        // Act
        numberingService.confirmReservedNumber(businessId, reservedNumber, userId);
        
        // Assert
        verify(documentNumberRepository).findByBusinessIdAndDocumentNumberAndStatus(businessId, reservedNumber, DocumentNumber.DocumentNumberStatus.RESERVED);
        verify(numberingSequenceRepository).findForUpdate(businessId, NumberingSequence.SequenceType.INVOICE, 2025, "INV");
        verify(numberingSequenceRepository).save(any(NumberingSequence.class));
        verify(documentNumberRepository).save(any(DocumentNumber.class));
        verify(numberingAuditRepository).save(any());
    }
    
    @Test
    void testCancelReservedNumber_Success() {
        // Arrange
        String reservedNumber = "INV-2025-00101";
        DocumentNumber reservedDoc = new DocumentNumber();
        reservedDoc.setId(UUID.randomUUID());
        reservedDoc.setBusinessId(businessId);
        reservedDoc.setNumber(reservedNumber);
        reservedDoc.setDocType(DocumentNumber.DocumentType.INVOICE);
        reservedDoc.setYear(2025);
        reservedDoc.setPrefix("INV");
        reservedDoc.setStatus(DocumentNumber.DocumentNumberStatus.RESERVED);
        reservedDoc.setSequenceId(testSequence.getId());
        
        when(documentNumberRepository.findByBusinessIdAndDocumentNumberAndStatus(any(), any(), any()))
            .thenReturn(Optional.of(reservedDoc));
        when(numberingSequenceRepository.findById(any()))
            .thenReturn(Optional.of(testSequence));
        when(documentNumberRepository.save(any(DocumentNumber.class)))
            .thenReturn(reservedDoc);
        when(numberingAuditRepository.save(any()))
            .thenReturn(new com.bizsecure.portal.entity.NumberingAudit());
        
        // Act
        numberingService.cancelReservedNumber(businessId, reservedNumber, userId, "Test cancellation");
        
        // Assert
        verify(documentNumberRepository).findByBusinessIdAndDocumentNumberAndStatus(businessId, reservedNumber, DocumentNumber.DocumentNumberStatus.RESERVED);
        verify(documentNumberRepository).save(any(DocumentNumber.class));
        verify(numberingAuditRepository).save(any());
    }
    
    @Test
    void testPreviewNextNumber_Success() {
        // Arrange
        when(numberingSequenceRepository.findByBusinessIdAndSequenceTypeAndYearAndPrefix(any(), any(), any(), any()))
            .thenReturn(Optional.of(testSequence));
        
        // Act
        String result = numberingService.previewNextNumber(businessId, NumberingSequence.SequenceType.INVOICE, "INV");
        
        // Assert
        assertEquals("INV-2025-00101", result);
        verify(numberingSequenceRepository).findByBusinessIdAndSequenceTypeAndYearAndPrefix(businessId, NumberingSequence.SequenceType.INVOICE, 2025, "INV");
    }
    
    @Test
    void testGetSequenceStats_Success() {
        // Arrange
        when(numberingSequenceRepository.findByBusinessIdAndSequenceTypeAndYearAndPrefix(any(), any(), any(), any()))
            .thenReturn(Optional.of(testSequence));
        when(documentNumberRepository.countByBusinessIdAndDocTypeAndYearAndPrefixCount(any(), any(), any(), any()))
            .thenReturn(5L);
        when(documentNumberRepository.countByBusinessIdAndDocTypeAndYearAndPrefixAndStatus(any(), any(), any(), any(), any()))
            .thenReturn(2L, 3L, 0L); // reserved, confirmed, cancelled
        
        // Act
        NumberingService.NumberingStats stats = numberingService.getSequenceStats(businessId, NumberingSequence.SequenceType.INVOICE, "INV");
        
        // Assert
        assertNotNull(stats);
        assertEquals(businessId, stats.getBusinessId());
        assertEquals(NumberingSequence.SequenceType.INVOICE, stats.getSequenceType());
        assertEquals(2025, stats.getYear());
        assertEquals("INV", stats.getPrefix());
        assertEquals(100, stats.getCurrentNumber());
        assertEquals("INV-2025-00101", stats.getNextNumber());
        assertEquals(5L, stats.getTotalIssued());
        assertEquals(2L, stats.getReservedCount());
        assertEquals(3L, stats.getConfirmedCount());
        assertEquals(0L, stats.getCancelledCount());
        assertTrue(stats.getIsActive());
        assertEquals(NumberingSequence.AssignmentMode.ON_ISSUE, stats.getAssignmentMode());
        assertTrue(stats.getAnnualReset());
    }
    
    @Test
    void testConcurrentNumberGeneration() throws InterruptedException, java.util.concurrent.ExecutionException, java.util.concurrent.TimeoutException {
        // Arrange
        when(numberingSequenceRepository.findForUpdate(any(), any(), any(), any()))
            .thenReturn(Optional.of(testSequence));
        when(numberingSequenceRepository.save(any(NumberingSequence.class)))
            .thenReturn(testSequence);
        when(documentNumberRepository.save(any(DocumentNumber.class)))
            .thenReturn(new DocumentNumber());
        when(numberingAuditRepository.save(any()))
            .thenReturn(new com.bizsecure.portal.entity.NumberingAudit());
        
        // Act - Generate numbers concurrently
        ExecutorService executor = Executors.newFixedThreadPool(10);
        CompletableFuture<String>[] futures = new CompletableFuture[10];
        
        for (int i = 0; i < 10; i++) {
            futures[i] = CompletableFuture.supplyAsync(() -> {
                return numberingService.generateNextNumber(businessId, NumberingSequence.SequenceType.INVOICE, "INV", userId);
            }, executor);
        }
        
        CompletableFuture.allOf(futures).get(5, TimeUnit.SECONDS);
        
        // Assert
        for (CompletableFuture<String> future : futures) {
            assertNotNull(future.get());
            assertTrue(future.get().startsWith("INV-2025-"));
        }
        
        // Verify that the sequence was updated 10 times
        verify(numberingSequenceRepository, times(10)).save(any(NumberingSequence.class));
        
        executor.shutdown();
    }
    
    @Test
    void testAnnualReset() {
        // Arrange
        testSequence.setYear(2024); // Previous year
        when(numberingSequenceRepository.findForUpdate(any(), any(), any(), any()))
            .thenReturn(Optional.of(testSequence));
        when(numberingSequenceRepository.save(any(NumberingSequence.class)))
            .thenReturn(testSequence);
        when(documentNumberRepository.save(any(DocumentNumber.class)))
            .thenReturn(new DocumentNumber());
        when(numberingAuditRepository.save(any()))
            .thenReturn(new com.bizsecure.portal.entity.NumberingAudit());
        
        // Act
        String result = numberingService.generateNextNumber(businessId, NumberingSequence.SequenceType.INVOICE, "INV", userId);
        
        // Assert
        assertEquals("INV-2025-00001", result); // Should reset to 1 for new year
        verify(numberingSequenceRepository).save(any(NumberingSequence.class));
    }
    
    @Test
    void testAssignmentModeOnReserve() {
        // Arrange
        testSequence.setAssignmentMode(NumberingSequence.AssignmentMode.ON_RESERVE);
        when(numberingSequenceRepository.findForUpdate(any(), any(), any(), any()))
            .thenReturn(Optional.of(testSequence));
        when(numberingSequenceRepository.save(any(NumberingSequence.class)))
            .thenReturn(testSequence);
        when(documentNumberRepository.save(any(DocumentNumber.class)))
            .thenReturn(new DocumentNumber());
        when(numberingAuditRepository.save(any()))
            .thenReturn(new com.bizsecure.portal.entity.NumberingAudit());
        
        // Act
        String result = numberingService.reserveNumber(businessId, NumberingSequence.SequenceType.INVOICE, "INV", userId);
        
        // Assert
        assertEquals("INV-2025-00101", result);
        verify(documentNumberRepository).save(any(DocumentNumber.class));
    }
}
