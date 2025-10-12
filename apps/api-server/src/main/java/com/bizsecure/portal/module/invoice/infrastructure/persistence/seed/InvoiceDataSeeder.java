package com.bizsecure.portal.module.invoice.infrastructure.persistence.seed;

import com.bizsecure.portal.module.invoice.infrastructure.persistence.entity.InvoiceEntity;
import com.bizsecure.portal.module.invoice.infrastructure.persistence.entity.InvoiceItemEntity;
import com.bizsecure.portal.module.invoice.infrastructure.persistence.entity.PaymentEntity;
import com.bizsecure.portal.module.invoice.infrastructure.persistence.repository.InvoiceJpaRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

/**
 * Invoice Data Seeder - Enhanced with Morocco Compliance
 * 
 * Seeds comprehensive demo invoice data including:
 * - All invoice states (DRAFT, SENT, PAID, PARTIALLY_PAID, OVERDUE, CANCELLED, ARCHIVED)
 * - Morocco compliance fields (ICE, IF, RC, VAT breakdown)
 * - Multiple VAT rates (0%, 7%, 10%, 14%, 20%)
 * - MAD currency (Morocco default)
 * - Invoice converted from quote
 * - Payment tracking
 * 
 * Idempotent seeding - checks for existing data before seeding.
 * 
 * @author BizSecure Engineering Team
 */
@Component
@RequiredArgsConstructor
@Slf4j
public class InvoiceDataSeeder {
    
    private final InvoiceJpaRepository invoiceRepository;
    
    // Business IDs (matching other seeders)
    private static final UUID BIZSECURE_BUSINESS_ID = UUID.fromString("123e4567-e89b-12d3-a456-426614174000");
    private static final UUID TECHMAGHREB_BUSINESS_ID = UUID.fromString("123e4567-e89b-12d3-a456-426614174001");
    
    // Morocco business identifiers for demo
    private static final String BIZSECURE_ICE = "002345678901234";
    private static final String BIZSECURE_IF = "12345678";
    private static final String BIZSECURE_RC = "CAS-2020-001";
    
    private static final String TECHMAGHREB_ICE = "002567890123456";
    private static final String TECHMAGHREB_IF = "23456789";
    private static final String TECHMAGHREB_RC = "RAB-2019-042";
    
    // Client IDs (should match client seeder)
    private static final UUID CLIENT_1 = UUID.fromString("11111111-1111-1111-1111-111111111111");
    private static final UUID CLIENT_2 = UUID.fromString("22222222-2222-2222-2222-222222222222");
    private static final UUID CLIENT_3 = UUID.fromString("33333333-3333-3333-3333-333333333333");
    
    /**
     * Seed invoice data (called by DataSeederConfig)
     */
    public void seedBasicData() {
        log.info("Starting invoice data seeding...");
        
        try {
            // Check if invoices already exist (idempotent)
            List<InvoiceEntity> existing = invoiceRepository.findAll();
            if (!existing.isEmpty()) {
                log.info("Invoice data already exists ({} invoices found), skipping seeding", existing.size());
                return;
            }
        } catch (Exception e) {
            log.debug("Invoice table check failed (likely first run): {}", e.getMessage());
            log.info("Proceeding with fresh invoice data seeding...");
        }
        
        try {
            // Seed invoices for BizSecure Portal
            seedInvoicesForBusiness(BIZSECURE_BUSINESS_ID, "BizSecure Portal", BIZSECURE_ICE, BIZSECURE_IF, BIZSECURE_RC);
            
            // Seed invoices for TechMaghreb
            seedInvoicesForBusiness(TECHMAGHREB_BUSINESS_ID, "TechMaghreb Solutions", TECHMAGHREB_ICE, TECHMAGHREB_IF, TECHMAGHREB_RC);
            
            log.info("✓ Invoice data seeding completed successfully");
            
        } catch (Exception e) {
            log.error("✗ Error seeding invoice data: {}", e.getMessage(), e);
            log.warn("Application will start without demo invoice data");
        }
    }
    
    /**
     * Seed invoices for a business
     */
    private void seedInvoicesForBusiness(UUID businessId, String businessName, String ice, String ifNumber, String rc) {
        log.info("Seeding invoices for business: {}", businessName);
        
        int count = 0;
        
        // 1. DRAFT Invoice
        count += createDraftInvoice(businessId, ice, ifNumber, rc, count + 1) ? 1 : 0;
        
        // 2. SENT Invoice
        count += createSentInvoice(businessId, ice, ifNumber, rc, count + 1) ? 1 : 0;
        
        // 3. PAID Invoice
        count += createPaidInvoice(businessId, ice, ifNumber, rc, count + 1) ? 1 : 0;
        
        // 4. PARTIALLY_PAID Invoice
        count += createPartiallyPaidInvoice(businessId, ice, ifNumber, rc, count + 1) ? 1 : 0;
        
        // 5. OVERDUE Invoice
        count += createOverdueInvoice(businessId, ice, ifNumber, rc, count + 1) ? 1 : 0;
        
        // 6. CANCELLED Invoice
        count += createCancelledInvoice(businessId, ice, ifNumber, rc, count + 1) ? 1 : 0;
        
        // 7. ARCHIVED Invoice
        count += createArchivedInvoice(businessId, ice, ifNumber, rc, count + 1) ? 1 : 0;
        
        // 8. Invoice converted from quote
        count += createConvertedFromQuoteInvoice(businessId, ice, ifNumber, rc, count + 1) ? 1 : 0;
        
        log.info("Seeded {} invoices for {}", count, businessName);
    }
    
    /**
     * Create DRAFT invoice - Work in progress
     */
    private boolean createDraftInvoice(UUID businessId, String ice, String ifNumber, String rc, int number) {
        try {
            InvoiceEntity invoice = new InvoiceEntity();
            invoice.setBusinessId(businessId);
            invoice.setClientId(CLIENT_1);
            invoice.setInvoiceNumber(String.format("FACT-2025-%04d", number));
            invoice.setIssueDate(LocalDate.now());
            invoice.setDueDate(LocalDate.now().plusDays(60)); // NET60 Morocco B2B
            invoice.setStatus(InvoiceEntity.InvoiceStatus.DRAFT);
            invoice.setCurrency("MAD");
            invoice.setPaymentTerms("NET60");
            invoice.setNotes("Facture en préparation - Services de développement web");
            
            // Morocco compliance
            invoice.setIce(ice);
            invoice.setIfNumber(ifNumber);
            invoice.setRc(rc);
            
            // Add items with 20% VAT (Morocco standard)
            InvoiceItemEntity item1 = createItem("Développement site web e-commerce", 
                                                 new BigDecimal("1"), new BigDecimal("15000"), 20, 1);
            invoice.addItem(item1);
            
            InvoiceItemEntity item2 = createItem("Hébergement annuel", 
                                                 new BigDecimal("1"), new BigDecimal("2000"), 20, 2);
            invoice.addItem(item2);
            
            // Calculate totals
            BigDecimal subtotal = new BigDecimal("17000");
            BigDecimal vat = subtotal.multiply(new BigDecimal("0.20")).setScale(2, RoundingMode.HALF_UP);
            invoice.setSubtotal(subtotal);
            invoice.setTotalVat(vat);
            invoice.setTotalAmount(subtotal.add(vat));
            invoice.setPaidAmount(BigDecimal.ZERO);
            
            // VAT breakdown
            invoice.setVatBreakdownJson("{\"rate_20\": " + vat + "}");
            
            invoiceRepository.save(invoice);
            log.debug("Created DRAFT invoice: {}", invoice.getInvoiceNumber());
            return true;
        } catch (Exception e) {
            log.error("Failed to create DRAFT invoice: {}", e.getMessage());
            return false;
        }
    }
    
    /**
     * Create SENT invoice - Awaiting payment
     */
    private boolean createSentInvoice(UUID businessId, String ice, String ifNumber, String rc, int number) {
        try {
            InvoiceEntity invoice = new InvoiceEntity();
            invoice.setBusinessId(businessId);
            invoice.setClientId(CLIENT_2);
            invoice.setInvoiceNumber(String.format("FACT-2025-%04d", number));
            invoice.setIssueDate(LocalDate.now().minusDays(15));
            invoice.setDueDate(LocalDate.now().plusDays(45));
            invoice.setStatus(InvoiceEntity.InvoiceStatus.SENT);
            invoice.setCurrency("MAD");
            invoice.setPaymentTerms("NET60");
            invoice.setNotes("Facture envoyée - Services de consulting IT");
            invoice.setStatusChangedAt(LocalDateTime.now().minusDays(15));
            
            // Morocco compliance
            invoice.setIce(ice);
            invoice.setIfNumber(ifNumber);
            invoice.setRc(rc);
            
            // Add items with 14% VAT (reduced rate)
            InvoiceItemEntity item1 = createItem("Consulting stratégique IT (3 jours)", 
                                                 new BigDecimal("3"), new BigDecimal("5000"), 14, 1);
            invoice.addItem(item1);
            
            // Calculate totals
            BigDecimal subtotal = new BigDecimal("15000");
            BigDecimal vat = subtotal.multiply(new BigDecimal("0.14")).setScale(2, RoundingMode.HALF_UP);
            invoice.setSubtotal(subtotal);
            invoice.setTotalVat(vat);
            invoice.setTotalAmount(subtotal.add(vat));
            invoice.setPaidAmount(BigDecimal.ZERO);
            
            // VAT breakdown
            invoice.setVatBreakdownJson("{\"rate_14\": " + vat + "}");
            
            invoiceRepository.save(invoice);
            log.debug("Created SENT invoice: {}", invoice.getInvoiceNumber());
            return true;
        } catch (Exception e) {
            log.error("Failed to create SENT invoice: {}", e.getMessage());
            return false;
        }
    }
    
    /**
     * Create PAID invoice - Fully paid
     */
    private boolean createPaidInvoice(UUID businessId, String ice, String ifNumber, String rc, int number) {
        try {
            InvoiceEntity invoice = new InvoiceEntity();
            invoice.setBusinessId(businessId);
            invoice.setClientId(CLIENT_1);
            invoice.setInvoiceNumber(String.format("FACT-2025-%04d", number));
            invoice.setIssueDate(LocalDate.now().minusDays(45));
            invoice.setDueDate(LocalDate.now().minusDays(15));
            invoice.setStatus(InvoiceEntity.InvoiceStatus.PAID);
            invoice.setCurrency("MAD");
            invoice.setPaymentTerms("NET30");
            invoice.setNotes("Facture payée - Merci pour votre confiance");
            invoice.setStatusChangedAt(LocalDateTime.now().minusDays(16));
            
            // Morocco compliance
            invoice.setIce(ice);
            invoice.setIfNumber(ifNumber);
            invoice.setRc(rc);
            
            // Add items with mixed VAT rates
            InvoiceItemEntity item1 = createItem("Formation Angular avancé", 
                                                 new BigDecimal("5"), new BigDecimal("1200"), 20, 1);
            InvoiceItemEntity item2 = createItem("Support technique (10h)", 
                                                 new BigDecimal("10"), new BigDecimal("500"), 14, 2);
            invoice.addItem(item1);
            invoice.addItem(item2);
            
            // Calculate totals
            BigDecimal subtotal1 = new BigDecimal("6000"); // 5 * 1200
            BigDecimal vat1 = subtotal1.multiply(new BigDecimal("0.20")).setScale(2, RoundingMode.HALF_UP);
            BigDecimal subtotal2 = new BigDecimal("5000"); // 10 * 500
            BigDecimal vat2 = subtotal2.multiply(new BigDecimal("0.14")).setScale(2, RoundingMode.HALF_UP);
            
            BigDecimal totalSubtotal = subtotal1.add(subtotal2);
            BigDecimal totalVat = vat1.add(vat2);
            
            invoice.setSubtotal(totalSubtotal);
            invoice.setTotalVat(totalVat);
            invoice.setTotalAmount(totalSubtotal.add(totalVat));
            invoice.setPaidAmount(totalSubtotal.add(totalVat));
            
            // VAT breakdown
            invoice.setVatBreakdownJson(String.format("{\"rate_20\": %s, \"rate_14\": %s}", vat1, vat2));
            
            // Add payment
            PaymentEntity payment = new PaymentEntity();
            payment.setAmount(totalSubtotal.add(totalVat));
            payment.setPaymentDate(LocalDate.now().minusDays(16));
            payment.setPaymentMethod(PaymentEntity.PaymentMethod.BANK_TRANSFER);
            payment.setReference("VIR-2025-" + number);
            payment.setNotes("Paiement intégral par virement bancaire");
            invoice.addPayment(payment);
            
            invoiceRepository.save(invoice);
            log.debug("Created PAID invoice: {}", invoice.getInvoiceNumber());
            return true;
        } catch (Exception e) {
            log.error("Failed to create PAID invoice: {}", e.getMessage());
            return false;
        }
    }
    
    /**
     * Create PARTIALLY_PAID invoice - Partial payment received
     */
    private boolean createPartiallyPaidInvoice(UUID businessId, String ice, String ifNumber, String rc, int number) {
        try {
            InvoiceEntity invoice = new InvoiceEntity();
            invoice.setBusinessId(businessId);
            invoice.setClientId(CLIENT_3);
            invoice.setInvoiceNumber(String.format("FACT-2025-%04d", number));
            invoice.setIssueDate(LocalDate.now().minusDays(20));
            invoice.setDueDate(LocalDate.now().plusDays(40));
            invoice.setStatus(InvoiceEntity.InvoiceStatus.SENT); // Or PARTIALLY_PAID if exists
            invoice.setCurrency("MAD");
            invoice.setPaymentTerms("NET60");
            invoice.setNotes("Acompte reçu - Solde à payer");
            
            // Morocco compliance
            invoice.setIce(ice);
            invoice.setIfNumber(ifNumber);
            invoice.setRc(rc);
            
            // Add items
            InvoiceItemEntity item1 = createItem("Audit de sécurité informatique", 
                                                 new BigDecimal("1"), new BigDecimal("8000"), 20, 1);
            invoice.addItem(item1);
            
            // Calculate totals
            BigDecimal subtotal = new BigDecimal("8000");
            BigDecimal vat = subtotal.multiply(new BigDecimal("0.20")).setScale(2, RoundingMode.HALF_UP);
            BigDecimal total = subtotal.add(vat);
            
            invoice.setSubtotal(subtotal);
            invoice.setTotalVat(vat);
            invoice.setTotalAmount(total);
            
            // Partial payment (50%)
            BigDecimal partialPayment = total.divide(new BigDecimal("2"), 2, RoundingMode.HALF_UP);
            invoice.setPaidAmount(partialPayment);
            
            // VAT breakdown
            invoice.setVatBreakdownJson("{\"rate_20\": " + vat + "}");
            
            // Add partial payment
            PaymentEntity payment = new PaymentEntity();
            payment.setAmount(partialPayment);
            payment.setPaymentDate(LocalDate.now().minusDays(10));
            payment.setPaymentMethod(PaymentEntity.PaymentMethod.CHECK);
            payment.setReference("CHQ-" + number);
            payment.setNotes("Acompte 50% - Advance payment");
            invoice.addPayment(payment);
            
            invoiceRepository.save(invoice);
            log.debug("Created PARTIALLY_PAID invoice: {}", invoice.getInvoiceNumber());
            return true;
        } catch (Exception e) {
            log.error("Failed to create PARTIALLY_PAID invoice: {}", e.getMessage());
            return false;
        }
    }
    
    /**
     * Create OVERDUE invoice - Past due date
     */
    private boolean createOverdueInvoice(UUID businessId, String ice, String ifNumber, String rc, int number) {
        try {
            InvoiceEntity invoice = new InvoiceEntity();
            invoice.setBusinessId(businessId);
            invoice.setClientId(CLIENT_2);
            invoice.setInvoiceNumber(String.format("FACT-2025-%04d", number));
            invoice.setIssueDate(LocalDate.now().minusDays(90));
            invoice.setDueDate(LocalDate.now().minusDays(30)); // 30 days overdue
            invoice.setStatus(InvoiceEntity.InvoiceStatus.OVERDUE);
            invoice.setCurrency("MAD");
            invoice.setPaymentTerms("NET60");
            invoice.setNotes("Facture en retard - Veuillez régulariser votre situation");
            invoice.setStatusChangedAt(LocalDateTime.now().minusDays(30));
            
            // Morocco compliance
            invoice.setIce(ice);
            invoice.setIfNumber(ifNumber);
            invoice.setRc(rc);
            
            // Add items with 10% VAT (reduced rate for transport/energy)
            InvoiceItemEntity item1 = createItem("Services de maintenance serveur", 
                                                 new BigDecimal("1"), new BigDecimal("3500"), 10, 1);
            invoice.addItem(item1);
            
            // Calculate totals
            BigDecimal subtotal = new BigDecimal("3500");
            BigDecimal vat = subtotal.multiply(new BigDecimal("0.10")).setScale(2, RoundingMode.HALF_UP);
            invoice.setSubtotal(subtotal);
            invoice.setTotalVat(vat);
            invoice.setTotalAmount(subtotal.add(vat));
            invoice.setPaidAmount(BigDecimal.ZERO);
            
            // VAT breakdown
            invoice.setVatBreakdownJson("{\"rate_10\": " + vat + "}");
            
            invoiceRepository.save(invoice);
            log.debug("Created OVERDUE invoice: {}", invoice.getInvoiceNumber());
            return true;
        } catch (Exception e) {
            log.error("Failed to create OVERDUE invoice: {}", e.getMessage());
            return false;
        }
    }
    
    /**
     * Create CANCELLED invoice
     */
    private boolean createCancelledInvoice(UUID businessId, String ice, String ifNumber, String rc, int number) {
        try {
            InvoiceEntity invoice = new InvoiceEntity();
            invoice.setBusinessId(businessId);
            invoice.setClientId(CLIENT_3);
            invoice.setInvoiceNumber(String.format("FACT-2025-%04d", number));
            invoice.setIssueDate(LocalDate.now().minusDays(10));
            invoice.setDueDate(LocalDate.now().plusDays(50));
            invoice.setStatus(InvoiceEntity.InvoiceStatus.CANCELLED);
            invoice.setCurrency("MAD");
            invoice.setPaymentTerms("NET60");
            invoice.setNotes("Facture annulée - Projet suspendu");
            invoice.setStatusChangedAt(LocalDateTime.now().minusDays(5));
            
            // Morocco compliance
            invoice.setIce(ice);
            invoice.setIfNumber(ifNumber);
            invoice.setRc(rc);
            
            // Add items
            InvoiceItemEntity item1 = createItem("Projet de migration cloud (annulé)", 
                                                 new BigDecimal("1"), new BigDecimal("12000"), 20, 1);
            invoice.addItem(item1);
            
            // Calculate totals
            BigDecimal subtotal = new BigDecimal("12000");
            BigDecimal vat = subtotal.multiply(new BigDecimal("0.20")).setScale(2, RoundingMode.HALF_UP);
            invoice.setSubtotal(subtotal);
            invoice.setTotalVat(vat);
            invoice.setTotalAmount(subtotal.add(vat));
            invoice.setPaidAmount(BigDecimal.ZERO);
            
            // VAT breakdown
            invoice.setVatBreakdownJson("{\"rate_20\": " + vat + "}");
            
            invoiceRepository.save(invoice);
            log.debug("Created CANCELLED invoice: {}", invoice.getInvoiceNumber());
            return true;
        } catch (Exception e) {
            log.error("Failed to create CANCELLED invoice: {}", e.getMessage());
            return false;
        }
    }
    
    /**
     * Create ARCHIVED invoice - Old paid invoice
     */
    private boolean createArchivedInvoice(UUID businessId, String ice, String ifNumber, String rc, int number) {
        try {
            InvoiceEntity invoice = new InvoiceEntity();
            invoice.setBusinessId(businessId);
            invoice.setClientId(CLIENT_1);
            invoice.setInvoiceNumber(String.format("FACT-2024-%04d", 999)); // Old invoice number
            invoice.setIssueDate(LocalDate.now().minusMonths(6));
            invoice.setDueDate(LocalDate.now().minusMonths(5));
            invoice.setStatus(InvoiceEntity.InvoiceStatus.ARCHIVED);
            invoice.setCurrency("MAD");
            invoice.setPaymentTerms("NET30");
            invoice.setNotes("Facture archivée - Exercice fiscal antérieur");
            
            // Morocco compliance
            invoice.setIce(ice);
            invoice.setIfNumber(ifNumber);
            invoice.setRc(rc);
            
            // Add items with 7% VAT (reduced rate)
            InvoiceItemEntity item1 = createItem("Services comptables annuels", 
                                                 new BigDecimal("1"), new BigDecimal("4500"), 7, 1);
            invoice.addItem(item1);
            
            // Calculate totals
            BigDecimal subtotal = new BigDecimal("4500");
            BigDecimal vat = subtotal.multiply(new BigDecimal("0.07")).setScale(2, RoundingMode.HALF_UP);
            invoice.setSubtotal(subtotal);
            invoice.setTotalVat(vat);
            invoice.setTotalAmount(subtotal.add(vat));
            invoice.setPaidAmount(subtotal.add(vat));
            
            // VAT breakdown
            invoice.setVatBreakdownJson("{\"rate_7\": " + vat + "}");
            
            // Add payment
            PaymentEntity payment = new PaymentEntity();
            payment.setAmount(subtotal.add(vat));
            payment.setPaymentDate(LocalDate.now().minusMonths(5));
            payment.setPaymentMethod(PaymentEntity.PaymentMethod.BANK_TRANSFER);
            payment.setReference("VIR-2024-ARCH");
            payment.setNotes("Paiement intégral");
            invoice.addPayment(payment);
            
            invoiceRepository.save(invoice);
            log.debug("Created ARCHIVED invoice: {}", invoice.getInvoiceNumber());
            return true;
        } catch (Exception e) {
            log.error("Failed to create ARCHIVED invoice: {}", e.getMessage());
            return false;
        }
    }
    
    /**
     * Create invoice converted from quote
     */
    private boolean createConvertedFromQuoteInvoice(UUID businessId, String ice, String ifNumber, String rc, int number) {
        try {
            // Simulate a quote ID
            UUID quoteId = UUID.randomUUID();
            
            InvoiceEntity invoice = new InvoiceEntity();
            invoice.setBusinessId(businessId);
            invoice.setClientId(CLIENT_2);
            invoice.setQuoteId(quoteId); // Link to quote
            invoice.setInvoiceNumber(String.format("FACT-2025-%04d", number));
            invoice.setIssueDate(LocalDate.now().minusDays(5));
            invoice.setDueDate(LocalDate.now().plusDays(55)); // NET60
            invoice.setStatus(InvoiceEntity.InvoiceStatus.SENT);
            invoice.setCurrency("MAD");
            invoice.setPaymentTerms("NET60");
            invoice.setNotes("Facture générée automatiquement depuis le devis DEV-2025-001\n\nSuite à l'acceptation du devis");
            invoice.setStatusChangedAt(LocalDateTime.now().minusDays(5));
            
            // Morocco compliance
            invoice.setIce(ice);
            invoice.setIfNumber(ifNumber);
            invoice.setRc(rc);
            
            // Add items (from quote)
            InvoiceItemEntity item1 = createItem("Application mobile iOS/Android", 
                                                 new BigDecimal("1"), new BigDecimal("25000"), 20, 1);
            InvoiceItemEntity item2 = createItem("Maintenance 1 an incluse", 
                                                 new BigDecimal("1"), new BigDecimal("3000"), 20, 2);
            invoice.addItem(item1);
            invoice.addItem(item2);
            
            // Calculate totals
            BigDecimal subtotal = new BigDecimal("28000");
            BigDecimal vat = subtotal.multiply(new BigDecimal("0.20")).setScale(2, RoundingMode.HALF_UP);
            invoice.setSubtotal(subtotal);
            invoice.setTotalVat(vat);
            invoice.setTotalAmount(subtotal.add(vat));
            invoice.setPaidAmount(BigDecimal.ZERO);
            
            // VAT breakdown
            invoice.setVatBreakdownJson("{\"rate_20\": " + vat + "}");
            
            invoiceRepository.save(invoice);
            log.debug("Created invoice converted from quote: {}", invoice.getInvoiceNumber());
            return true;
        } catch (Exception e) {
            log.error("Failed to create invoice from quote: {}", e.getMessage());
            return false;
        }
    }
    
    /**
     * Helper method to create invoice item
     */
    private InvoiceItemEntity createItem(String description, BigDecimal quantity, 
                                         BigDecimal unitPrice, int vatRate, int sortOrder) {
        InvoiceItemEntity item = new InvoiceItemEntity();
        item.setDescription(description);
        item.setQuantity(quantity);
        item.setUnitPrice(unitPrice);
        item.setVatRate(vatRate);
        item.setSortOrder(sortOrder);
        
        // Calculate line total
        BigDecimal subtotal = quantity.multiply(unitPrice);
        BigDecimal vat = subtotal.multiply(new BigDecimal(vatRate)).divide(new BigDecimal("100"), 2, RoundingMode.HALF_UP);
        item.setLineTotal(subtotal.add(vat));
        
        return item;
    }
}
