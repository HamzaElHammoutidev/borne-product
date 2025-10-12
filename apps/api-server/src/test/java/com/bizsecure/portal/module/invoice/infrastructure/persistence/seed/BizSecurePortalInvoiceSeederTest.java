package com.bizsecure.portal.module.invoice.infrastructure.persistence.seed;

import com.bizsecure.portal.module.invoice.infrastructure.persistence.entity.InvoiceEntity;
import com.bizsecure.portal.module.invoice.infrastructure.persistence.repository.InvoiceJpaRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;

/**
 * Test for BizSecurePortalInvoiceSeeder
 * Verifies that the seeder creates the expected invoice data
 */
@SpringBootTest
@ActiveProfiles("test")
@Transactional
class BizSecurePortalInvoiceSeederTest {
    
    @Autowired
    private BizSecurePortalInvoiceSeeder invoiceSeeder;
    
    @Autowired
    private InvoiceJpaRepository invoiceJpaRepository;
    
    // BizSecurePortal business ID (from SecurityUtils)
    private static final UUID BIZSECURE_BUSINESS_ID = UUID.fromString("123e4567-e89b-12d3-a456-426614174000");
    
    @Test
    void shouldSeedInvoiceData() {
        // Clear any existing data
        invoiceJpaRepository.deleteAll();
        
        // Verify no invoices exist initially
        long initialCount = invoiceJpaRepository.countByBusinessId(BIZSECURE_BUSINESS_ID);
        assertEquals(0, initialCount);
        
        // Run the seeder
        invoiceSeeder.seedBasicData();
        
        // Verify invoices were created
        long finalCount = invoiceJpaRepository.countByBusinessId(BIZSECURE_BUSINESS_ID);
        assertEquals(8, finalCount);
        
        // Verify specific invoices exist
        assertTrue(invoiceJpaRepository.findByBusinessIdAndInvoiceNumber(BIZSECURE_BUSINESS_ID, "INV-2024-001").isPresent());
        assertTrue(invoiceJpaRepository.findByBusinessIdAndInvoiceNumber(BIZSECURE_BUSINESS_ID, "INV-2024-002").isPresent());
        assertTrue(invoiceJpaRepository.findByBusinessIdAndInvoiceNumber(BIZSECURE_BUSINESS_ID, "INV-2024-003").isPresent());
        assertTrue(invoiceJpaRepository.findByBusinessIdAndInvoiceNumber(BIZSECURE_BUSINESS_ID, "INV-2024-004").isPresent());
        assertTrue(invoiceJpaRepository.findByBusinessIdAndInvoiceNumber(BIZSECURE_BUSINESS_ID, "INV-2024-005").isPresent());
        assertTrue(invoiceJpaRepository.findByBusinessIdAndInvoiceNumber(BIZSECURE_BUSINESS_ID, "INV-2024-006").isPresent());
        assertTrue(invoiceJpaRepository.findByBusinessIdAndInvoiceNumber(BIZSECURE_BUSINESS_ID, "INV-2024-007").isPresent());
        assertTrue(invoiceJpaRepository.findByBusinessIdAndInvoiceNumber(BIZSECURE_BUSINESS_ID, "INV-2024-008").isPresent());
    }
    
    @Test
    void shouldNotSeedIfDataAlreadyExists() {
        // Clear any existing data
        invoiceJpaRepository.deleteAll();
        
        // Run the seeder first time
        invoiceSeeder.seedBasicData();
        long firstRunCount = invoiceJpaRepository.countByBusinessId(BIZSECURE_BUSINESS_ID);
        assertEquals(8, firstRunCount);
        
        // Run the seeder second time - should not add more data
        invoiceSeeder.seedBasicData();
        long secondRunCount = invoiceJpaRepository.countByBusinessId(BIZSECURE_BUSINESS_ID);
        assertEquals(8, secondRunCount);
    }
    
    @Test
    void shouldCreateInvoicesWithCorrectStatuses() {
        // Clear any existing data
        invoiceJpaRepository.deleteAll();
        
        // Run the seeder
        invoiceSeeder.seedBasicData();
        
        // Verify status distribution
        long draftCount = invoiceJpaRepository.countByBusinessIdAndStatus(BIZSECURE_BUSINESS_ID, InvoiceEntity.InvoiceStatus.DRAFT);
        long sentCount = invoiceJpaRepository.countByBusinessIdAndStatus(BIZSECURE_BUSINESS_ID, InvoiceEntity.InvoiceStatus.SENT);
        long paidCount = invoiceJpaRepository.countByBusinessIdAndStatus(BIZSECURE_BUSINESS_ID, InvoiceEntity.InvoiceStatus.PAID);
        long overdueCount = invoiceJpaRepository.countByBusinessIdAndStatus(BIZSECURE_BUSINESS_ID, InvoiceEntity.InvoiceStatus.OVERDUE);
        
        assertEquals(2, draftCount);  // INV-2024-001, INV-2024-007
        assertEquals(4, sentCount);   // INV-2024-002, INV-2024-005, INV-2024-006, INV-2024-008
        assertEquals(1, paidCount);   // INV-2024-003
        assertEquals(1, overdueCount); // INV-2024-004
    }
    
    @Test
    void shouldCreateInvoicesWithItemsAndPayments() {
        // Clear any existing data
        invoiceJpaRepository.deleteAll();
        
        // Run the seeder
        invoiceSeeder.seedBasicData();
        
        // Get a paid invoice and verify it has items and payments
        var paidInvoice = invoiceJpaRepository.findByBusinessIdAndInvoiceNumber(BIZSECURE_BUSINESS_ID, "INV-2024-003");
        assertTrue(paidInvoice.isPresent());
        
        InvoiceEntity invoice = paidInvoice.get();
        assertFalse(invoice.getItems().isEmpty());
        assertFalse(invoice.getPayments().isEmpty());
        assertTrue(invoice.isFullyPaid());
        
        // Get a partially paid invoice and verify it has items and payments
        var partiallyPaidInvoice = invoiceJpaRepository.findByBusinessIdAndInvoiceNumber(BIZSECURE_BUSINESS_ID, "INV-2024-005");
        assertTrue(partiallyPaidInvoice.isPresent());
        
        InvoiceEntity partialInvoice = partiallyPaidInvoice.get();
        assertFalse(partialInvoice.getItems().isEmpty());
        assertFalse(partialInvoice.getPayments().isEmpty());
        assertFalse(partialInvoice.isFullyPaid());
        assertTrue(partialInvoice.getPaidAmount().compareTo(partialInvoice.getTotalAmount()) > 0);
    }
    
    @Test
    void shouldCreateInvoicesWithCorrectPriorities() {
        // Clear any existing data
        invoiceJpaRepository.deleteAll();
        
        // Run the seeder
        invoiceSeeder.seedBasicData();
        
        // Get all invoices and verify priorities
        var invoices = invoiceJpaRepository.findByBusinessId(BIZSECURE_BUSINESS_ID);
        
        long highPriorityCount = invoices.stream()
            .filter(invoice -> invoice.getPriority() == InvoiceEntity.InvoicePriority.HIGH)
            .count();
        
        long mediumPriorityCount = invoices.stream()
            .filter(invoice -> invoice.getPriority() == InvoiceEntity.InvoicePriority.MEDIUM)
            .count();
        
        long lowPriorityCount = invoices.stream()
            .filter(invoice -> invoice.getPriority() == InvoiceEntity.InvoicePriority.LOW)
            .count();
        
        assertEquals(4, highPriorityCount);  // INV-2024-001, INV-2024-004, INV-2024-006, INV-2024-007
        assertEquals(2, mediumPriorityCount); // INV-2024-002, INV-2024-005
        assertEquals(2, lowPriorityCount);   // INV-2024-003, INV-2024-008
    }
}


