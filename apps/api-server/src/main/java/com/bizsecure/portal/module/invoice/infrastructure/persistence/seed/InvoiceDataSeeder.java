package com.bizsecure.portal.module.invoice.infrastructure.persistence.seed;

import com.bizsecure.portal.module.invoice.infrastructure.persistence.entity.InvoiceEntity;
import com.bizsecure.portal.module.invoice.infrastructure.persistence.entity.InvoiceItemEntity;
import com.bizsecure.portal.module.invoice.infrastructure.persistence.entity.PaymentEntity;
import com.bizsecure.portal.module.invoice.infrastructure.persistence.repository.InvoiceJpaRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;

@Component
@Order(6)
public class InvoiceDataSeeder implements CommandLineRunner {
    
    private static final Logger logger = LoggerFactory.getLogger(InvoiceDataSeeder.class);
    
    @Autowired
    private InvoiceJpaRepository invoiceJpaRepository;
    
    @Override
    public void run(String... args) throws Exception {
        if (invoiceJpaRepository.count() == 0) {
            logger.info("Seeding invoice data...");
            seedInvoiceData();
            logger.info("Invoice data seeded successfully");
        } else {
            logger.info("Invoice data already exists, skipping seeding");
        }
    }
    
    private void seedInvoiceData() {
        // Default business ID (from existing seeders)
        UUID defaultBusinessId = UUID.fromString("00000000-0000-0000-0000-000000000001");
        
        // Create sample invoices
        createSampleInvoice1(defaultBusinessId);
        createSampleInvoice2(defaultBusinessId);
        createSampleInvoice3(defaultBusinessId);
    }
    
    private void createSampleInvoice1(UUID businessId) {
        InvoiceEntity invoice = new InvoiceEntity();
        invoice.setBusinessId(businessId);
        invoice.setClientId(UUID.fromString("11111111-1111-1111-1111-111111111111")); // Sample client ID
        invoice.setInvoiceNumber("INV-2024-001");
        invoice.setIssueDate(LocalDate.now().minusDays(10));
        invoice.setDueDate(LocalDate.now().plusDays(20));
        invoice.setStatus(InvoiceEntity.InvoiceStatus.SENT);
        invoice.setPaymentTerms("Payment due within 30 days");
        invoice.setNotes("Thank you for your business!");
        
        // Add invoice items
        InvoiceItemEntity item1 = new InvoiceItemEntity();
        item1.setProductId(null);
        item1.setDescription("Web Development Services");
        item1.setQuantity(new BigDecimal("40"));
        item1.setUnitPrice(new BigDecimal("75.00"));
        item1.setVatRate(20);
        item1.setLineTotal(new BigDecimal("3600.00"));
        item1.setSortOrder(1);
        invoice.addItem(item1);
        
        InvoiceItemEntity item2 = new InvoiceItemEntity();
        item2.setProductId(null);
        item2.setDescription("Domain Registration");
        item2.setQuantity(new BigDecimal("1"));
        item2.setUnitPrice(new BigDecimal("15.00"));
        item2.setVatRate(20);
        item2.setLineTotal(new BigDecimal("18.00"));
        item2.setSortOrder(2);
        invoice.addItem(item2);
        
        // Set totals
        invoice.setSubtotal(new BigDecimal("3615.00"));
        invoice.setTotalVat(new BigDecimal("723.00"));
        invoice.setTotalAmount(new BigDecimal("4338.00"));
        invoice.setPaidAmount(BigDecimal.ZERO);
        
        invoiceJpaRepository.save(invoice);
        logger.info("Created sample invoice: {}", invoice.getInvoiceNumber());
    }
    
    private void createSampleInvoice2(UUID businessId) {
        InvoiceEntity invoice = new InvoiceEntity();
        invoice.setBusinessId(businessId);
        invoice.setClientId(UUID.fromString("22222222-2222-2222-2222-222222222222")); // Sample client ID
        invoice.setInvoiceNumber("INV-2024-002");
        invoice.setIssueDate(LocalDate.now().minusDays(5));
        invoice.setDueDate(LocalDate.now().plusDays(25));
        invoice.setStatus(InvoiceEntity.InvoiceStatus.PAID);
        invoice.setPaymentTerms("Payment due within 30 days");
        invoice.setNotes("Project completed successfully");
        
        // Add invoice items
        InvoiceItemEntity item1 = new InvoiceItemEntity();
        item1.setProductId(null);
        item1.setDescription("Mobile App Development");
        item1.setQuantity(new BigDecimal("60"));
        item1.setUnitPrice(new BigDecimal("85.00"));
        item1.setVatRate(20);
        item1.setLineTotal(new BigDecimal("6120.00"));
        item1.setSortOrder(1);
        invoice.addItem(item1);
        
        InvoiceItemEntity item2 = new InvoiceItemEntity();
        item2.setProductId(null);
        item2.setDescription("App Store Submission");
        item2.setQuantity(new BigDecimal("1"));
        item2.setUnitPrice(new BigDecimal("99.00"));
        item2.setVatRate(20);
        item2.setLineTotal(new BigDecimal("118.80"));
        item2.setSortOrder(2);
        invoice.addItem(item2);
        
        // Set totals
        invoice.setSubtotal(new BigDecimal("6219.00"));
        invoice.setTotalVat(new BigDecimal("1243.80"));
        invoice.setTotalAmount(new BigDecimal("7462.80"));
        invoice.setPaidAmount(new BigDecimal("7462.80"));
        
        // Add payment
        PaymentEntity payment = new PaymentEntity();
        payment.setAmount(new BigDecimal("7462.80"));
        payment.setPaymentDate(LocalDate.now().minusDays(2));
        payment.setPaymentMethod(PaymentEntity.PaymentMethod.BANK_TRANSFER);
        payment.setReference("TXN-2024-001");
        payment.setNotes("Full payment received");
        invoice.addPayment(payment);
        
        invoiceJpaRepository.save(invoice);
        logger.info("Created sample invoice: {}", invoice.getInvoiceNumber());
    }
    
    private void createSampleInvoice3(UUID businessId) {
        InvoiceEntity invoice = new InvoiceEntity();
        invoice.setBusinessId(businessId);
        invoice.setClientId(UUID.fromString("33333333-3333-3333-3333-333333333333")); // Sample client ID
        invoice.setInvoiceNumber("INV-2024-003");
        invoice.setIssueDate(LocalDate.now().minusDays(15));
        invoice.setDueDate(LocalDate.now().minusDays(5)); // Overdue
        invoice.setStatus(InvoiceEntity.InvoiceStatus.OVERDUE);
        invoice.setPaymentTerms("Payment due within 30 days");
        invoice.setNotes("Please contact us for payment arrangements");
        
        // Add invoice items
        InvoiceItemEntity item1 = new InvoiceItemEntity();
        item1.setProductId(null);
        item1.setDescription("Consulting Services");
        item1.setQuantity(new BigDecimal("20"));
        item1.setUnitPrice(new BigDecimal("120.00"));
        item1.setVatRate(20);
        item1.setLineTotal(new BigDecimal("2880.00"));
        item1.setSortOrder(1);
        invoice.addItem(item1);
        
        // Set totals
        invoice.setSubtotal(new BigDecimal("2400.00"));
        invoice.setTotalVat(new BigDecimal("480.00"));
        invoice.setTotalAmount(new BigDecimal("2880.00"));
        invoice.setPaidAmount(BigDecimal.ZERO);
        
        invoiceJpaRepository.save(invoice);
        logger.info("Created sample invoice: {}", invoice.getInvoiceNumber());
    }
}
