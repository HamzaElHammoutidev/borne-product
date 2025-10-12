package com.bizsecure.portal.module.invoice.domain.valueobject;

import org.junit.jupiter.api.Test;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

class InvoiceStatusTest {

    @Test
    void shouldCreateInvoiceStatusFromCode() {
        assertEquals(InvoiceStatus.DRAFT, InvoiceStatus.fromCode("draft"));
        assertEquals(InvoiceStatus.SENT, InvoiceStatus.fromCode("sent"));
        assertEquals(InvoiceStatus.PAID, InvoiceStatus.fromCode("paid"));
        assertEquals(InvoiceStatus.OVERDUE, InvoiceStatus.fromCode("overdue"));
        assertEquals(InvoiceStatus.CANCELLED, InvoiceStatus.fromCode("cancelled"));
        assertEquals(InvoiceStatus.ARCHIVED, InvoiceStatus.fromCode("archived"));
    }

    @Test
    void shouldThrowExceptionForInvalidCode() {
        assertThrows(IllegalArgumentException.class, () -> {
            InvoiceStatus.fromCode("invalid");
        });
    }

    @Test
    void shouldGetCorrectCode() {
        assertEquals("draft", InvoiceStatus.DRAFT.getCode());
        assertEquals("sent", InvoiceStatus.SENT.getCode());
        assertEquals("paid", InvoiceStatus.PAID.getCode());
        assertEquals("overdue", InvoiceStatus.OVERDUE.getCode());
        assertEquals("cancelled", InvoiceStatus.CANCELLED.getCode());
        assertEquals("archived", InvoiceStatus.ARCHIVED.getCode());
    }

    @Test
    void shouldGetCorrectDisplayName() {
        assertEquals("Brouillon", InvoiceStatus.DRAFT.getDisplayName());
        assertEquals("Envoyée", InvoiceStatus.SENT.getDisplayName());
        assertEquals("Payée", InvoiceStatus.PAID.getDisplayName());
        assertEquals("En retard", InvoiceStatus.OVERDUE.getDisplayName());
        assertEquals("Annulée", InvoiceStatus.CANCELLED.getDisplayName());
        assertEquals("Archivée", InvoiceStatus.ARCHIVED.getDisplayName());
    }

    @Test
    void shouldGetActiveStatuses() {
        List<InvoiceStatus> activeStatuses = InvoiceStatus.getActiveStatuses();
        
        assertEquals(5, activeStatuses.size());
        assertTrue(activeStatuses.contains(InvoiceStatus.DRAFT));
        assertTrue(activeStatuses.contains(InvoiceStatus.SENT));
        assertTrue(activeStatuses.contains(InvoiceStatus.PAID));
        assertTrue(activeStatuses.contains(InvoiceStatus.PARTIALLY_PAID));
        assertTrue(activeStatuses.contains(InvoiceStatus.OVERDUE));
    }

    @Test
    void shouldGetFinalStatuses() {
        List<InvoiceStatus> finalStatuses = InvoiceStatus.getFinalStatuses();
        
        assertEquals(4, finalStatuses.size());
        assertTrue(finalStatuses.contains(InvoiceStatus.PAID));
        assertTrue(finalStatuses.contains(InvoiceStatus.CANCELLED));
        assertTrue(finalStatuses.contains(InvoiceStatus.CREDIT_NOTE));
        assertTrue(finalStatuses.contains(InvoiceStatus.ARCHIVED));
    }

    @Test
    void shouldIdentifyActiveStatuses() {
        assertTrue(InvoiceStatus.DRAFT.isActive());
        assertTrue(InvoiceStatus.SENT.isActive());
        assertTrue(InvoiceStatus.PAID.isActive());
        assertTrue(InvoiceStatus.OVERDUE.isActive());
        assertFalse(InvoiceStatus.CANCELLED.isActive());
        assertFalse(InvoiceStatus.ARCHIVED.isActive());
    }

    @Test
    void shouldIdentifyFinalStatuses() {
        assertFalse(InvoiceStatus.DRAFT.isFinal());
        assertFalse(InvoiceStatus.SENT.isFinal());
        assertTrue(InvoiceStatus.PAID.isFinal());
        assertFalse(InvoiceStatus.OVERDUE.isFinal());
        assertTrue(InvoiceStatus.CANCELLED.isFinal());
        assertTrue(InvoiceStatus.ARCHIVED.isFinal());
    }

    @Test
    void shouldAllowValidStatusTransitions() {
        // Draft can transition to Sent or Cancelled
        assertTrue(InvoiceStatus.DRAFT.canTransitionTo(InvoiceStatus.SENT));
        assertTrue(InvoiceStatus.DRAFT.canTransitionTo(InvoiceStatus.CANCELLED));
        
        // Sent can transition to Paid, Overdue, or Cancelled
        assertTrue(InvoiceStatus.SENT.canTransitionTo(InvoiceStatus.PAID));
        assertTrue(InvoiceStatus.SENT.canTransitionTo(InvoiceStatus.OVERDUE));
        assertTrue(InvoiceStatus.SENT.canTransitionTo(InvoiceStatus.CANCELLED));
        
        // Paid can transition to Archived
        assertTrue(InvoiceStatus.PAID.canTransitionTo(InvoiceStatus.ARCHIVED));
        
        // Overdue can transition to Paid or Cancelled
        assertTrue(InvoiceStatus.OVERDUE.canTransitionTo(InvoiceStatus.PAID));
        assertTrue(InvoiceStatus.OVERDUE.canTransitionTo(InvoiceStatus.CANCELLED));
    }

    @Test
    void shouldNotAllowInvalidStatusTransitions() {
        // Draft cannot transition to Paid, Overdue, or Archived
        assertFalse(InvoiceStatus.DRAFT.canTransitionTo(InvoiceStatus.PAID));
        assertFalse(InvoiceStatus.DRAFT.canTransitionTo(InvoiceStatus.OVERDUE));
        assertFalse(InvoiceStatus.DRAFT.canTransitionTo(InvoiceStatus.ARCHIVED));
        
        // Sent cannot transition to Draft or Archived
        assertFalse(InvoiceStatus.SENT.canTransitionTo(InvoiceStatus.DRAFT));
        assertFalse(InvoiceStatus.SENT.canTransitionTo(InvoiceStatus.ARCHIVED));
        
        // Paid cannot transition to any other status except Archived
        assertFalse(InvoiceStatus.PAID.canTransitionTo(InvoiceStatus.DRAFT));
        assertFalse(InvoiceStatus.PAID.canTransitionTo(InvoiceStatus.SENT));
        assertFalse(InvoiceStatus.PAID.canTransitionTo(InvoiceStatus.OVERDUE));
        assertFalse(InvoiceStatus.PAID.canTransitionTo(InvoiceStatus.CANCELLED));
        
        // Overdue cannot transition to Draft, Sent, or Archived
        assertFalse(InvoiceStatus.OVERDUE.canTransitionTo(InvoiceStatus.DRAFT));
        assertFalse(InvoiceStatus.OVERDUE.canTransitionTo(InvoiceStatus.SENT));
        assertFalse(InvoiceStatus.OVERDUE.canTransitionTo(InvoiceStatus.ARCHIVED));
        
        // Cancelled and Archived cannot transition to any status
        assertFalse(InvoiceStatus.CANCELLED.canTransitionTo(InvoiceStatus.DRAFT));
        assertFalse(InvoiceStatus.CANCELLED.canTransitionTo(InvoiceStatus.SENT));
        assertFalse(InvoiceStatus.CANCELLED.canTransitionTo(InvoiceStatus.PAID));
        assertFalse(InvoiceStatus.CANCELLED.canTransitionTo(InvoiceStatus.OVERDUE));
        assertFalse(InvoiceStatus.CANCELLED.canTransitionTo(InvoiceStatus.ARCHIVED));
        
        assertFalse(InvoiceStatus.ARCHIVED.canTransitionTo(InvoiceStatus.DRAFT));
        assertFalse(InvoiceStatus.ARCHIVED.canTransitionTo(InvoiceStatus.SENT));
        assertFalse(InvoiceStatus.ARCHIVED.canTransitionTo(InvoiceStatus.PAID));
        assertFalse(InvoiceStatus.ARCHIVED.canTransitionTo(InvoiceStatus.OVERDUE));
        assertFalse(InvoiceStatus.ARCHIVED.canTransitionTo(InvoiceStatus.CANCELLED));
    }

    @Test
    void shouldReturnCodeAsString() {
        assertEquals("draft", InvoiceStatus.DRAFT.toString());
        assertEquals("sent", InvoiceStatus.SENT.toString());
        assertEquals("paid", InvoiceStatus.PAID.toString());
        assertEquals("overdue", InvoiceStatus.OVERDUE.toString());
        assertEquals("cancelled", InvoiceStatus.CANCELLED.toString());
        assertEquals("archived", InvoiceStatus.ARCHIVED.toString());
    }
}
