package com.bizsecure.portal;

import com.bizsecure.portal.entity.NumberingSequence;
import com.bizsecure.portal.entity.DocumentNumber;
import com.bizsecure.portal.entity.NumberingAudit;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.BeforeEach;
import static org.junit.jupiter.api.Assertions.*;

import java.time.LocalDateTime;
import java.util.UUID;

/**
 * Test class for the enhanced numbering system
 * Tests the core functionality of our Phase 1 enhancements
 */
public class NumberingSystemTest {

    private NumberingSequence testSequence;
    private UUID testBusinessId;

    @BeforeEach
    void setUp() {
        testBusinessId = UUID.randomUUID();
        
        // Create a test numbering sequence
        testSequence = new NumberingSequence();
        testSequence.setId(UUID.randomUUID());
        testSequence.setBusinessId(testBusinessId);
        testSequence.setSequenceType(NumberingSequence.SequenceType.INVOICE);
        testSequence.setPrefix("FAC");
        testSequence.setSuffix("");
        testSequence.setCurrentNumber(1);
        testSequence.setFormatPattern("{year}-{prefix}-{number:05d}{suffix}");
        testSequence.setYear(2025);
        testSequence.setSeqLength(5);
        testSequence.setAssignmentMode(NumberingSequence.AssignmentMode.ON_ISSUE);
        testSequence.setAnnualReset(true);
        testSequence.setIsActive(true);
    }

    @Test
    void testNumberingSequenceCreation() {
        assertNotNull(testSequence);
        assertEquals(testBusinessId, testSequence.getBusinessId());
        assertEquals(NumberingSequence.SequenceType.INVOICE, testSequence.getSequenceType());
        assertEquals("FAC", testSequence.getPrefix());
        assertEquals(2025, testSequence.getYear());
        assertEquals(5, testSequence.getSeqLength());
        assertEquals(NumberingSequence.AssignmentMode.ON_ISSUE, testSequence.getAssignmentMode());
        assertTrue(testSequence.getAnnualReset());
        assertTrue(testSequence.getIsActive());
    }

    @Test
    void testGenerateNextNumber() {
        String number = testSequence.generateNextNumber();
        assertEquals("2025-FAC-00001", number);
        assertEquals(2, testSequence.getCurrentNumber());
        
        String nextNumber = testSequence.generateNextNumber();
        assertEquals("2025-FAC-00002", nextNumber);
        assertEquals(3, testSequence.getCurrentNumber());
    }

    @Test
    void testGetCurrentFormattedNumber() {
        String currentNumber = testSequence.getCurrentFormattedNumber();
        assertEquals("2025-FAC-00001", currentNumber);
        assertEquals(1, testSequence.getCurrentNumber()); // Should not increment
    }

    @Test
    void testGetNextFormattedNumber() {
        String nextNumber = testSequence.getNextFormattedNumber();
        assertEquals("2025-FAC-00001", nextNumber);
        assertEquals(1, testSequence.getCurrentNumber()); // Should not increment
    }

    @Test
    void testGetStandardFormat() {
        String standardFormat = testSequence.getStandardFormat();
        assertEquals("2025-FAC-00001", standardFormat);
    }

    @Test
    void testShouldResetForNewYear() {
        // Current year is 2025, sequence year is 2025, should not reset
        assertFalse(testSequence.shouldResetForNewYear());
        
        // Set sequence year to 2024, should reset
        testSequence.setYear(2024);
        assertTrue(testSequence.shouldResetForNewYear());
    }

    @Test
    void testResetForNewYear() {
        testSequence.setCurrentNumber(100);
        testSequence.setYear(2024); // Set to previous year to trigger reset
        testSequence.resetForNewYear();
        assertEquals(1, testSequence.getCurrentNumber());
        assertEquals(2025, testSequence.getYear());
    }

    @Test
    void testDocumentNumberCreation() {
        DocumentNumber docNumber = new DocumentNumber();
        docNumber.setId(UUID.randomUUID());
        docNumber.setBusinessId(testBusinessId);
        docNumber.setSequenceId(testSequence.getId());
        docNumber.setNumber("2025-FAC-00001");
        docNumber.setDocType(DocumentNumber.DocumentType.INVOICE);
        docNumber.setYear(2025);
        docNumber.setPrefix("FAC");
        docNumber.setSeq(1);
        docNumber.setIssuedAt(LocalDateTime.now());
        docNumber.setIssuedBy(UUID.randomUUID());
        
        assertNotNull(docNumber);
        assertEquals(testBusinessId, docNumber.getBusinessId());
        assertEquals("2025-FAC-00001", docNumber.getNumber());
        assertEquals(DocumentNumber.DocumentType.INVOICE, docNumber.getDocType());
    }

    @Test
    void testNumberingAuditCreation() {
        NumberingAudit audit = new NumberingAudit();
        audit.setId(UUID.randomUUID());
        audit.setBusinessId(testBusinessId);
        audit.setSequenceId(testSequence.getId());
        audit.setDocType(NumberingAudit.DocumentType.INVOICE);
        audit.setAction(NumberingAudit.AuditAction.ISSUE);
        audit.setActorId(UUID.randomUUID());
        audit.setActorRole(NumberingAudit.ActorRole.USER);
        audit.setPayloadAfter("{\"documentNumber\":\"2025-FAC-00001\",\"action\":\"NUMBER_GENERATED\"}");
        
        assertNotNull(audit);
        assertEquals(testBusinessId, audit.getBusinessId());
        assertEquals(NumberingAudit.AuditAction.ISSUE, audit.getAction());
        assertEquals(NumberingAudit.DocumentType.INVOICE, audit.getDocType());
    }

    @Test
    void testAssignmentModeEnum() {
        assertEquals("ON_ISSUE", NumberingSequence.AssignmentMode.ON_ISSUE.getValue());
        assertEquals("ON_RESERVE", NumberingSequence.AssignmentMode.ON_RESERVE.getValue());
        
        assertEquals(NumberingSequence.AssignmentMode.ON_ISSUE, 
            NumberingSequence.AssignmentMode.fromValue("ON_ISSUE"));
        assertEquals(NumberingSequence.AssignmentMode.ON_RESERVE, 
            NumberingSequence.AssignmentMode.fromValue("ON_RESERVE"));
    }

    @Test
    void testSequenceTypeEnum() {
        assertEquals("quote", NumberingSequence.SequenceType.QUOTE.getValue());
        assertEquals("invoice", NumberingSequence.SequenceType.INVOICE.getValue());
        assertEquals("credit_note", NumberingSequence.SequenceType.CREDIT_NOTE.getValue());
        
        assertEquals(NumberingSequence.SequenceType.QUOTE, 
            NumberingSequence.SequenceType.fromValue("quote"));
        assertEquals(NumberingSequence.SequenceType.INVOICE, 
            NumberingSequence.SequenceType.fromValue("invoice"));
        assertEquals(NumberingSequence.SequenceType.CREDIT_NOTE, 
            NumberingSequence.SequenceType.fromValue("credit_note"));
    }
}
