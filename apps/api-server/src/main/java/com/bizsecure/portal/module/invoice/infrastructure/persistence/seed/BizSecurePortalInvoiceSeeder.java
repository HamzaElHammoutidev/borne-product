package com.bizsecure.portal.module.invoice.infrastructure.persistence.seed;

import com.bizsecure.portal.module.invoice.infrastructure.persistence.entity.InvoiceEntity;
import com.bizsecure.portal.module.invoice.infrastructure.persistence.entity.InvoiceItemEntity;
import com.bizsecure.portal.module.invoice.infrastructure.persistence.entity.PaymentEntity;
import com.bizsecure.portal.module.invoice.infrastructure.persistence.repository.InvoiceJpaRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Arrays;
import java.util.List;
import java.util.UUID;

/**
 * Seeder for BizSecurePortal invoice data
 * Follows the same pattern as ClientDataSeeder
 */
@Component
public class BizSecurePortalInvoiceSeeder {
    
    private static final Logger logger = LoggerFactory.getLogger(BizSecurePortalInvoiceSeeder.class);
    
    // BizSecurePortal business ID (from SecurityUtils)
    private static final UUID BIZSECURE_BUSINESS_ID = UUID.fromString("123e4567-e89b-12d3-a456-426614174000");
    
    // Client IDs (from ClientDataSeeder)
    private static final UUID ENTERPRISE_SOLUTIONS_CLIENT_ID = UUID.fromString("11111111-1111-1111-1111-111111111111");
    private static final UUID GLOBAL_TECH_CLIENT_ID = UUID.fromString("11111111-1111-1111-1111-111111111112");
    private static final UUID DIGITAL_MARKETING_CLIENT_ID = UUID.fromString("11111111-1111-1111-1111-111111111113");
    private static final UUID CLOUD_INFRA_CLIENT_ID = UUID.fromString("11111111-1111-1111-1111-111111111114");
    private static final UUID FINTECH_CLIENT_ID = UUID.fromString("11111111-1111-1111-1111-111111111115");
    
    @Autowired
    private InvoiceJpaRepository invoiceJpaRepository;
    
    public void seedBasicData() {
        // Check if we already have invoices for BizSecurePortal business
        long existingCount = invoiceJpaRepository.countByBusinessId(BIZSECURE_BUSINESS_ID);
        
        if (existingCount == 0) {
            logger.info("Seeding BizSecurePortal invoice data...");
            seedBizSecurePortalInvoices();
            logger.info("BizSecurePortal invoice data seeded successfully");
        } else {
            logger.info("BizSecurePortal invoice data already exists ({} invoices), skipping seeding", existingCount);
        }
    }
    
    private void seedBizSecurePortalInvoices() {
        // Create sample invoices with various statuses and scenarios
        List<InvoiceEntity> invoices = Arrays.asList(
            createDraftInvoice(),
            createSentInvoice(),
            createPaidInvoice(),
            createOverdueInvoice(),
            createPartiallyPaidInvoice(),
            createRecentInvoice(),
            createLargeInvoice(),
            createSmallInvoice()
        );
        
        // Save all invoices
        invoiceJpaRepository.saveAll(invoices);
        logger.info("Seeded {} invoices for BizSecurePortal business", invoices.size());
        
        // Invoice items and payments are added through entity relationships
        // when creating the invoices, so no separate methods needed
        
        logger.info("BizSecurePortal invoice seeding completed successfully");
    }
    
    private InvoiceEntity createDraftInvoice() {
        InvoiceEntity invoice = new InvoiceEntity();
        invoice.setId(UUID.fromString("00000001-0001-0001-0001-000000000001"));
        invoice.setBusinessId(BIZSECURE_BUSINESS_ID);
        invoice.setClientId(ENTERPRISE_SOLUTIONS_CLIENT_ID);
        invoice.setInvoiceNumber("INV-2024-001");
        invoice.setIssueDate(LocalDate.of(2024, 1, 15));
        invoice.setDueDate(LocalDate.of(2024, 2, 15));
        invoice.setStatus(InvoiceEntity.InvoiceStatus.DRAFT);
        invoice.setSubtotal(new BigDecimal("5000.00"));
        invoice.setTotalVat(new BigDecimal("1000.00"));
        invoice.setTotalAmount(new BigDecimal("6000.00"));
        invoice.setPaidAmount(BigDecimal.ZERO);
        invoice.setPaymentTerms("Net 30 days");
        invoice.setNotes("Initial consultation and system analysis");
        invoice.setPriority(InvoiceEntity.InvoicePriority.HIGH);
        invoice.setCurrency("EUR");
        invoice.setVersion(1);
        invoice.setTerms("Payment is due within 30 days of invoice date. Late payments may incur additional charges.");
        invoice.setCreatedAt(LocalDateTime.of(2024, 1, 15, 10, 0, 0));
        invoice.setUpdatedAt(LocalDateTime.of(2024, 1, 15, 10, 0, 0));
        
        // Add invoice items
        invoice.addItem(createInvoiceItem("Initial consultation and requirements analysis", 1, new BigDecimal("2000.00"), 20, new BigDecimal("2400.00"), 1));
        invoice.addItem(createInvoiceItem("System architecture design", 1, new BigDecimal("1500.00"), 20, new BigDecimal("1800.00"), 2));
        invoice.addItem(createInvoiceItem("Technical documentation", 1, new BigDecimal("1000.00"), 20, new BigDecimal("1200.00"), 3));
        invoice.addItem(createInvoiceItem("Project management and coordination", 1, new BigDecimal("500.00"), 20, new BigDecimal("600.00"), 4));
        
        return invoice;
    }
    
    private InvoiceEntity createSentInvoice() {
        InvoiceEntity invoice = new InvoiceEntity();
        invoice.setId(UUID.fromString("00000001-0001-0001-0001-000000000002"));
        invoice.setBusinessId(BIZSECURE_BUSINESS_ID);
        invoice.setClientId(GLOBAL_TECH_CLIENT_ID);
        invoice.setInvoiceNumber("INV-2024-002");
        invoice.setIssueDate(LocalDate.of(2024, 1, 20));
        invoice.setDueDate(LocalDate.of(2024, 2, 20));
        invoice.setStatus(InvoiceEntity.InvoiceStatus.SENT);
        invoice.setSubtotal(new BigDecimal("7500.00"));
        invoice.setTotalVat(new BigDecimal("1500.00"));
        invoice.setTotalAmount(new BigDecimal("9000.00"));
        invoice.setPaidAmount(BigDecimal.ZERO);
        invoice.setPaymentTerms("Net 30 days");
        invoice.setNotes("Software development and implementation");
        invoice.setPriority(InvoiceEntity.InvoicePriority.MEDIUM);
        invoice.setCurrency("EUR");
        invoice.setVersion(1);
        invoice.setTerms("Payment is due within 30 days of invoice date. Late payments may incur additional charges.");
        invoice.setCreatedAt(LocalDateTime.of(2024, 1, 20, 14, 30, 0));
        invoice.setUpdatedAt(LocalDateTime.of(2024, 1, 20, 14, 30, 0));
        
        // Add invoice items
        invoice.addItem(createInvoiceItem("Frontend development (React/TypeScript)", 40, new BigDecimal("150.00"), 20, new BigDecimal("7200.00"), 1));
        invoice.addItem(createInvoiceItem("Backend API development (Java/Spring)", 20, new BigDecimal("150.00"), 20, new BigDecimal("3600.00"), 2));
        invoice.addItem(createInvoiceItem("Database design and implementation", 1, new BigDecimal("1000.00"), 20, new BigDecimal("1200.00"), 3));
        invoice.addItem(createInvoiceItem("Testing and quality assurance", 10, new BigDecimal("100.00"), 20, new BigDecimal("1200.00"), 4));
        
        return invoice;
    }
    
    private InvoiceEntity createPaidInvoice() {
        InvoiceEntity invoice = new InvoiceEntity();
        invoice.setId(UUID.fromString("00000001-0001-0001-0001-000000000003"));
        invoice.setBusinessId(BIZSECURE_BUSINESS_ID);
        invoice.setClientId(DIGITAL_MARKETING_CLIENT_ID);
        invoice.setInvoiceNumber("INV-2024-003");
        invoice.setIssueDate(LocalDate.of(2024, 1, 10));
        invoice.setDueDate(LocalDate.of(2024, 2, 10));
        invoice.setStatus(InvoiceEntity.InvoiceStatus.PAID);
        invoice.setSubtotal(new BigDecimal("3000.00"));
        invoice.setTotalVat(new BigDecimal("600.00"));
        invoice.setTotalAmount(new BigDecimal("3600.00"));
        invoice.setPaidAmount(new BigDecimal("3600.00"));
        invoice.setPaymentTerms("Net 30 days");
        invoice.setNotes("Marketing campaign development and execution");
        invoice.setPriority(InvoiceEntity.InvoicePriority.LOW);
        invoice.setCurrency("EUR");
        invoice.setLastPaymentDate(LocalDate.of(2024, 2, 5));
        invoice.setVersion(1);
        invoice.setTerms("Payment is due within 30 days of invoice date. Late payments may incur additional charges.");
        invoice.setCreatedAt(LocalDateTime.of(2024, 1, 10, 9, 15, 0));
        invoice.setUpdatedAt(LocalDateTime.of(2024, 2, 5, 16, 45, 0));
        
        // Add invoice items
        invoice.addItem(createInvoiceItem("Social media strategy development", 1, new BigDecimal("1000.00"), 20, new BigDecimal("1200.00"), 1));
        invoice.addItem(createInvoiceItem("Content creation and copywriting", 1, new BigDecimal("800.00"), 20, new BigDecimal("960.00"), 2));
        invoice.addItem(createInvoiceItem("Campaign setup and management", 1, new BigDecimal("600.00"), 20, new BigDecimal("720.00"), 3));
        invoice.addItem(createInvoiceItem("Analytics and reporting", 1, new BigDecimal("600.00"), 20, new BigDecimal("720.00"), 4));
        
        // Add payment (fully paid)
        invoice.addPayment(createPayment(new BigDecimal("3600.00"), LocalDate.of(2024, 2, 5), 
                                        PaymentEntity.PaymentMethod.BANK_TRANSFER, "TXN-2024-001", "Full payment received"));
        
        return invoice;
    }
    
    private InvoiceEntity createOverdueInvoice() {
        InvoiceEntity invoice = new InvoiceEntity();
        invoice.setId(UUID.fromString("00000001-0001-0001-0001-000000000004"));
        invoice.setBusinessId(BIZSECURE_BUSINESS_ID);
        invoice.setClientId(CLOUD_INFRA_CLIENT_ID);
        invoice.setInvoiceNumber("INV-2024-004");
        invoice.setIssueDate(LocalDate.of(2024, 1, 5));
        invoice.setDueDate(LocalDate.of(2024, 2, 5));
        invoice.setStatus(InvoiceEntity.InvoiceStatus.OVERDUE);
        invoice.setSubtotal(new BigDecimal("12000.00"));
        invoice.setTotalVat(new BigDecimal("2400.00"));
        invoice.setTotalAmount(new BigDecimal("14400.00"));
        invoice.setPaidAmount(BigDecimal.ZERO);
        invoice.setPaymentTerms("Net 30 days");
        invoice.setNotes("Cloud infrastructure setup and migration");
        invoice.setPriority(InvoiceEntity.InvoicePriority.HIGH);
        invoice.setCurrency("EUR");
        invoice.setVersion(1);
        invoice.setTerms("Payment is due within 30 days of invoice date. Late payments may incur additional charges.");
        invoice.setCreatedAt(LocalDateTime.of(2024, 1, 5, 11, 20, 0));
        invoice.setUpdatedAt(LocalDateTime.of(2024, 1, 5, 11, 20, 0));
        
        // Add invoice items
        invoice.addItem(createInvoiceItem("Cloud infrastructure assessment", 1, new BigDecimal("2000.00"), 20, new BigDecimal("2400.00"), 1));
        invoice.addItem(createInvoiceItem("AWS/Azure setup and configuration", 1, new BigDecimal("5000.00"), 20, new BigDecimal("6000.00"), 2));
        invoice.addItem(createInvoiceItem("Data migration services", 1, new BigDecimal("3000.00"), 20, new BigDecimal("3600.00"), 3));
        invoice.addItem(createInvoiceItem("Security implementation and monitoring", 1, new BigDecimal("2000.00"), 20, new BigDecimal("2400.00"), 4));
        
        return invoice;
    }
    
    private InvoiceEntity createPartiallyPaidInvoice() {
        InvoiceEntity invoice = new InvoiceEntity();
        invoice.setId(UUID.fromString("00000001-0001-0001-0001-000000000005"));
        invoice.setBusinessId(BIZSECURE_BUSINESS_ID);
        invoice.setClientId(FINTECH_CLIENT_ID);
        invoice.setInvoiceNumber("INV-2024-005");
        invoice.setIssueDate(LocalDate.of(2024, 1, 25));
        invoice.setDueDate(LocalDate.of(2024, 2, 25));
        invoice.setStatus(InvoiceEntity.InvoiceStatus.SENT);
        invoice.setSubtotal(new BigDecimal("8000.00"));
        invoice.setTotalVat(new BigDecimal("1600.00"));
        invoice.setTotalAmount(new BigDecimal("9600.00"));
        invoice.setPaidAmount(new BigDecimal("4800.00"));
        invoice.setPaymentTerms("Net 30 days");
        invoice.setNotes("Financial software development - Phase 1");
        invoice.setPriority(InvoiceEntity.InvoicePriority.MEDIUM);
        invoice.setCurrency("EUR");
        invoice.setLastPaymentDate(LocalDate.of(2024, 2, 10));
        invoice.setVersion(1);
        invoice.setTerms("Payment is due within 30 days of invoice date. Late payments may incur additional charges.");
        invoice.setCreatedAt(LocalDateTime.of(2024, 1, 25, 13, 45, 0));
        invoice.setUpdatedAt(LocalDateTime.of(2024, 2, 10, 10, 30, 0));
        
        // Add invoice items
        invoice.addItem(createInvoiceItem("Financial software architecture", 1, new BigDecimal("2000.00"), 20, new BigDecimal("2400.00"), 1));
        invoice.addItem(createInvoiceItem("Payment processing module", 1, new BigDecimal("3000.00"), 20, new BigDecimal("3600.00"), 2));
        invoice.addItem(createInvoiceItem("User interface development", 1, new BigDecimal("2000.00"), 20, new BigDecimal("2400.00"), 3));
        invoice.addItem(createInvoiceItem("Integration and testing", 1, new BigDecimal("1000.00"), 20, new BigDecimal("1200.00"), 4));
        
        // Add partial payment
        invoice.addPayment(createPayment(new BigDecimal("4800.00"), LocalDate.of(2024, 2, 10), 
                                        PaymentEntity.PaymentMethod.BANK_TRANSFER, "TXN-2024-002", "Partial payment - 50%"));
        
        return invoice;
    }
    
    private InvoiceEntity createRecentInvoice() {
        InvoiceEntity invoice = new InvoiceEntity();
        invoice.setId(UUID.fromString("00000001-0001-0001-0001-000000000006"));
        invoice.setBusinessId(BIZSECURE_BUSINESS_ID);
        invoice.setClientId(ENTERPRISE_SOLUTIONS_CLIENT_ID);
        invoice.setInvoiceNumber("INV-2024-006");
        invoice.setIssueDate(LocalDate.of(2024, 2, 1));
        invoice.setDueDate(LocalDate.of(2024, 3, 1));
        invoice.setStatus(InvoiceEntity.InvoiceStatus.SENT);
        invoice.setSubtotal(new BigDecimal("15000.00"));
        invoice.setTotalVat(new BigDecimal("3000.00"));
        invoice.setTotalAmount(new BigDecimal("18000.00"));
        invoice.setPaidAmount(BigDecimal.ZERO);
        invoice.setPaymentTerms("Net 30 days");
        invoice.setNotes("Complete system overhaul and modernization");
        invoice.setPriority(InvoiceEntity.InvoicePriority.HIGH);
        invoice.setCurrency("EUR");
        invoice.setVersion(1);
        invoice.setTerms("Payment is due within 30 days of invoice date. Late payments may incur additional charges.");
        invoice.setCreatedAt(LocalDateTime.of(2024, 2, 1, 8, 0, 0));
        invoice.setUpdatedAt(LocalDateTime.of(2024, 2, 1, 8, 0, 0));
        
        // Add invoice items
        invoice.addItem(createInvoiceItem("Legacy system analysis and documentation", 1, new BigDecimal("3000.00"), 20, new BigDecimal("3600.00"), 1));
        invoice.addItem(createInvoiceItem("Modern architecture design", 1, new BigDecimal("4000.00"), 20, new BigDecimal("4800.00"), 2));
        invoice.addItem(createInvoiceItem("System migration and deployment", 1, new BigDecimal("5000.00"), 20, new BigDecimal("6000.00"), 3));
        invoice.addItem(createInvoiceItem("Training and knowledge transfer", 1, new BigDecimal("2000.00"), 20, new BigDecimal("2400.00"), 4));
        invoice.addItem(createInvoiceItem("Post-migration support and maintenance", 1, new BigDecimal("1000.00"), 20, new BigDecimal("1200.00"), 5));
        
        return invoice;
    }
    
    private InvoiceEntity createLargeInvoice() {
        InvoiceEntity invoice = new InvoiceEntity();
        invoice.setId(UUID.fromString("00000001-0001-0001-0001-000000000007"));
        invoice.setBusinessId(BIZSECURE_BUSINESS_ID);
        invoice.setClientId(GLOBAL_TECH_CLIENT_ID);
        invoice.setInvoiceNumber("INV-2024-007");
        invoice.setIssueDate(LocalDate.of(2024, 2, 5));
        invoice.setDueDate(LocalDate.of(2024, 3, 5));
        invoice.setStatus(InvoiceEntity.InvoiceStatus.DRAFT);
        invoice.setSubtotal(new BigDecimal("25000.00"));
        invoice.setTotalVat(new BigDecimal("5000.00"));
        invoice.setTotalAmount(new BigDecimal("30000.00"));
        invoice.setPaidAmount(BigDecimal.ZERO);
        invoice.setPaymentTerms("Net 30 days");
        invoice.setNotes("Enterprise software suite development");
        invoice.setPriority(InvoiceEntity.InvoicePriority.HIGH);
        invoice.setCurrency("EUR");
        invoice.setVersion(1);
        invoice.setTerms("Payment is due within 30 days of invoice date. Late payments may incur additional charges.");
        invoice.setCreatedAt(LocalDateTime.of(2024, 2, 5, 16, 20, 0));
        invoice.setUpdatedAt(LocalDateTime.of(2024, 2, 5, 16, 20, 0));
        
        // Add invoice items
        invoice.addItem(createInvoiceItem("Enterprise software suite design", 1, new BigDecimal("5000.00"), 20, new BigDecimal("6000.00"), 1));
        invoice.addItem(createInvoiceItem("Core application development", 100, new BigDecimal("150.00"), 20, new BigDecimal("18000.00"), 2));
        invoice.addItem(createInvoiceItem("Integration modules", 20, new BigDecimal("200.00"), 20, new BigDecimal("4800.00"), 3));
        invoice.addItem(createInvoiceItem("Security and compliance features", 1, new BigDecimal("1000.00"), 20, new BigDecimal("1200.00"), 4));
        
        return invoice;
    }
    
    private InvoiceEntity createSmallInvoice() {
        InvoiceEntity invoice = new InvoiceEntity();
        invoice.setId(UUID.fromString("00000001-0001-0001-0001-000000000008"));
        invoice.setBusinessId(BIZSECURE_BUSINESS_ID);
        invoice.setClientId(DIGITAL_MARKETING_CLIENT_ID);
        invoice.setInvoiceNumber("INV-2024-008");
        invoice.setIssueDate(LocalDate.of(2024, 2, 10));
        invoice.setDueDate(LocalDate.of(2024, 3, 10));
        invoice.setStatus(InvoiceEntity.InvoiceStatus.SENT);
        invoice.setSubtotal(new BigDecimal("1200.00"));
        invoice.setTotalVat(new BigDecimal("240.00"));
        invoice.setTotalAmount(new BigDecimal("1440.00"));
        invoice.setPaidAmount(BigDecimal.ZERO);
        invoice.setPaymentTerms("Net 30 days");
        invoice.setNotes("Social media campaign setup");
        invoice.setPriority(InvoiceEntity.InvoicePriority.LOW);
        invoice.setCurrency("EUR");
        invoice.setVersion(1);
        invoice.setTerms("Payment is due within 30 days of invoice date. Late payments may incur additional charges.");
        invoice.setCreatedAt(LocalDateTime.of(2024, 2, 10, 12, 15, 0));
        invoice.setUpdatedAt(LocalDateTime.of(2024, 2, 10, 12, 15, 0));
        
        // Add invoice items
        invoice.addItem(createInvoiceItem("Social media account setup", 1, new BigDecimal("300.00"), 20, new BigDecimal("360.00"), 1));
        invoice.addItem(createInvoiceItem("Content calendar creation", 1, new BigDecimal("400.00"), 20, new BigDecimal("480.00"), 2));
        invoice.addItem(createInvoiceItem("Campaign configuration", 1, new BigDecimal("300.00"), 20, new BigDecimal("360.00"), 3));
        invoice.addItem(createInvoiceItem("Initial content creation", 1, new BigDecimal("200.00"), 20, new BigDecimal("240.00"), 4));
        
        return invoice;
    }
    
    private InvoiceItemEntity createInvoiceItem(String description, int quantity, BigDecimal unitPrice, 
                                               int vatRate, BigDecimal lineTotal, int sortOrder) {
        InvoiceItemEntity item = new InvoiceItemEntity();
        item.setDescription(description);
        item.setQuantity(new BigDecimal(quantity));
        item.setUnitPrice(unitPrice);
        item.setVatRate(vatRate);
        item.setLineTotal(lineTotal);
        item.setSortOrder(sortOrder);
        return item;
    }
    
    private PaymentEntity createPayment(BigDecimal amount, LocalDate paymentDate, 
                                      PaymentEntity.PaymentMethod paymentMethod, 
                                      String reference, String notes) {
        PaymentEntity payment = new PaymentEntity();
        payment.setAmount(amount);
        payment.setPaymentDate(paymentDate);
        payment.setPaymentMethod(paymentMethod);
        payment.setReference(reference);
        payment.setNotes(notes);
        return payment;
    }
}
