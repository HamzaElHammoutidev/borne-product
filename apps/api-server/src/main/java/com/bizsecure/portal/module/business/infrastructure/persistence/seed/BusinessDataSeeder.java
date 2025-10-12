package com.bizsecure.portal.module.business.infrastructure.persistence.seed;

import com.bizsecure.portal.entity.NumberingSequence;
import com.bizsecure.portal.module.business.infrastructure.persistence.entity.BusinessEntity;
import com.bizsecure.portal.module.business.infrastructure.persistence.repository.BusinessJpaRepository;
import com.bizsecure.portal.repository.NumberingSequenceRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

/**
 * Business Data Seeder
 * Seeds realistic Moroccan business data for testing and development
 * Also creates default numbering sequences for each business
 */
@Component
@RequiredArgsConstructor
@Slf4j
public class BusinessDataSeeder {
    
    private final BusinessJpaRepository businessJpaRepository;
    private final NumberingSequenceRepository numberingSequenceRepository;
    
    /**
     * Seed business data if database is empty
     */
    public void seedBasicData() {
        if (businessJpaRepository.count() == 0) {
            log.info("Seeding Moroccan business data...");
            seedBusinessData();
            log.info("Business data seeding completed");
        } else {
            log.info("Business data already exists, skipping seeding");
        }
    }
    
    /**
     * Seed comprehensive Moroccan business data
     */
    private void seedBusinessData() {
        List<BusinessEntity> businesses = new ArrayList<>();
        
        // 0. BizSecure Portal (The platform itself)
        businesses.add(createMoroccanBusiness(
            "123e4567-e89b-12d3-a456-426614174000",
            "123e4567-e89b-12d3-a456-426614174000",
            "BizSecure Portal",
            "Technology",
            "11-50",
            "Boulevard Mohammed V",
            "Casablanca",
            "20000",
            "001234567891230",
            "100000",
            "1000000",
            "IF10000",
            "PAT000",
            "+212522000000",
            "contact@bizsecure.ma",
            "https://www.bizsecure.ma"
        ));
        
        // 1. Technology and IT Services
        businesses.add(createMoroccanBusiness(
            "123e4567-e89b-12d3-a456-426614174001",
            "123e4567-e89b-12d3-a456-426614174001",
            "TechMaghreb Solutions",
            "Technology",
            "11-50",
            "12 Boulevard Zerktouni",
            "Casablanca",
            "20250",
            "001234567891234",
            "123456",
            "1234567",
            "IF12345",
            "PAT001",
            "+212522123456",
            "contact@techmaghreb.ma",
            "https://www.techmaghreb.ma"
        ));
        
        // 2. Manufacturing and Industry
        businesses.add(createMoroccanBusiness(
            "123e4567-e89b-12d3-a456-426614174002",
            "123e4567-e89b-12d3-a456-426614174002",
            "Industries Marocaines SA",
            "Manufacturing",
            "201-500",
            "Zone Industrielle Ain Sebaa",
            "Casablanca",
            "20470",
            "001234567891235",
            "234567",
            "2345678",
            "IF23456",
            "PAT002",
            "+212522345678",
            "info@industries-ma.com",
            "https://www.industries-ma.com"
        ));
        
        // 3. Retail and Commerce
        businesses.add(createMoroccanBusiness(
            "123e4567-e89b-12d3-a456-426614174003",
            "123e4567-e89b-12d3-a456-426614174003",
            "Maroc Commerce & Distribution",
            "Retail",
            "501-1000",
            "Avenue Hassan II",
            "Rabat",
            "10000",
            "001234567891236",
            "345678",
            "3456789",
            "IF34567",
            "PAT003",
            "+212537456789",
            "service@maroccommerce.ma",
            "https://www.maroccommerce.ma"
        ));
        
        // 4. Construction and Real Estate
        businesses.add(createMoroccanBusiness(
            "123e4567-e89b-12d3-a456-426614174004",
            "123e4567-e89b-12d3-a456-426614174004",
            "Bâtiment & Construction Maroc",
            "Construction",
            "51-200",
            "Quartier des Affaires",
            "Marrakech",
            "40000",
            "001234567891237",
            "456789",
            "4567890",
            "IF45678",
            "PAT004",
            "+212524567890",
            "contact@batiment-maroc.ma",
            "https://www.batiment-maroc.ma"
        ));
        
        // 5. Food and Beverage
        businesses.add(createMoroccanBusiness(
            "123e4567-e89b-12d3-a456-426614174005",
            "123e4567-e89b-12d3-a456-426614174005",
            "Saveurs du Maroc",
            "Food & Beverage",
            "11-50",
            "Route de Fès",
            "Meknès",
            "50000",
            "001234567891238",
            "567890",
            "5678901",
            "IF56789",
            "PAT005",
            "+212535678901",
            "info@saveurs-maroc.ma",
            "https://www.saveurs-maroc.ma"
        ));
        
        // 6. Professional Services
        businesses.add(createMoroccanBusiness(
            "123e4567-e89b-12d3-a456-426614174006",
            "123e4567-e89b-12d3-a456-426614174006",
            "Cabinet Conseil Maghreb",
            "Professional Services",
            "11-50",
            "Rue Abdelmoumen",
            "Casablanca",
            "20360",
            "001234567891239",
            "678901",
            "6789012",
            "IF67890",
            "PAT006",
            "+212522678901",
            "cabinet@conseil-maghreb.ma",
            "https://www.conseil-maghreb.ma"
        ));
        
        // 7. Healthcare and Pharmaceuticals
        businesses.add(createMoroccanBusiness(
            "123e4567-e89b-12d3-a456-426614174007",
            "123e4567-e89b-12d3-a456-426614174007",
            "Pharma Santé Maroc",
            "Healthcare",
            "51-200",
            "Boulevard Abdelmoumen",
            "Casablanca",
            "20250",
            "001234567891240",
            "789012",
            "7890123",
            "IF78901",
            "PAT007",
            "+212522789012",
            "contact@pharmasante.ma",
            "https://www.pharmasante.ma"
        ));
        
        // 8. Education and Training
        businesses.add(createMoroccanBusiness(
            "123e4567-e89b-12d3-a456-426614174008",
            "123e4567-e89b-12d3-a456-426614174008",
            "École Supérieure de Commerce",
            "Education",
            "101-200",
            "Avenue des FAR",
            "Agadir",
            "80000",
            "001234567891241",
            "890123",
            "8901234",
            "IF89012",
            "PAT008",
            "+212528890123",
            "info@escmaroc.ma",
            "https://www.escmaroc.ma"
        ));
        
        // 9. Tourism and Hospitality
        businesses.add(createMoroccanBusiness(
            "123e4567-e89b-12d3-a456-426614174009",
            "123e4567-e89b-12d3-a456-426614174009",
            "Riad & Hôtels du Maroc",
            "Tourism & Hospitality",
            "51-200",
            "Place Jemaa El Fna",
            "Marrakech",
            "40000",
            "001234567891242",
            "901234",
            "9012345",
            "IF90123",
            "PAT009",
            "+212524901234",
            "reservation@riadmaroc.ma",
            "https://www.riadmaroc.ma"
        ));
        
        // 10. Agriculture and Agribusiness
        businesses.add(createMoroccanBusiness(
            "123e4567-e89b-12d3-a456-426614174010",
            "123e4567-e89b-12d3-a456-426614174010",
            "Agri-Business Maghreb",
            "Agriculture",
            "51-200",
            "Route de Souk Sebt",
            "Béni Mellal",
            "23000",
            "001234567891243",
            "012345",
            "0123456",
            "IF01234",
            "PAT010",
            "+212523012345",
            "contact@agribusiness.ma",
            "https://www.agribusiness.ma"
        ));
        
        // 11. Transportation and Logistics
        businesses.add(createMoroccanBusiness(
            "123e4567-e89b-12d3-a456-426614174011",
            "123e4567-e89b-12d3-a456-426614174011",
            "Trans-Maroc Logistique",
            "Transportation & Logistics",
            "101-200",
            "Zone Logistique du Port",
            "Tanger",
            "90000",
            "001234567891244",
            "112345",
            "1123456",
            "IF11234",
            "PAT011",
            "+212539112345",
            "dispatch@transmaroc.ma",
            "https://www.transmaroc.ma"
        ));
        
        // 12. Energy and Utilities
        businesses.add(createMoroccanBusiness(
            "123e4567-e89b-12d3-a456-426614174012",
            "123e4567-e89b-12d3-a456-426614174012",
            "Énergies Renouvelables Maroc",
            "Energy",
            "201-500",
            "Technopolis Rabat-Shore",
            "Rabat",
            "11100",
            "001234567891245",
            "212345",
            "2123456",
            "IF21234",
            "PAT012",
            "+212537212345",
            "info@energies-ma.com",
            "https://www.energies-ma.com"
        ));
        
        // 13. Financial Services
        businesses.add(createMoroccanBusiness(
            "123e4567-e89b-12d3-a456-426614174013",
            "123e4567-e89b-12d3-a456-426614174013",
            "Services Financiers Maghreb",
            "Financial Services",
            "51-200",
            "Twin Center",
            "Casablanca",
            "20100",
            "001234567891246",
            "312345",
            "3123456",
            "IF31234",
            "PAT013",
            "+212522312345",
            "contact@sfmaghreb.ma",
            "https://www.sfmaghreb.ma"
        ));
        
        // 14. Media and Communication
        businesses.add(createMoroccanBusiness(
            "123e4567-e89b-12d3-a456-426614174014",
            "123e4567-e89b-12d3-a456-426614174014",
            "Média & Communication Maroc",
            "Media & Communications",
            "11-50",
            "Avenue Mohammed V",
            "Rabat",
            "10000",
            "001234567891247",
            "412345",
            "4123456",
            "IF41234",
            "PAT014",
            "+212537412345",
            "redaction@mediamaroc.ma",
            "https://www.mediamaroc.ma"
        ));
        
        // 15. Textile and Fashion
        businesses.add(createMoroccanBusiness(
            "123e4567-e89b-12d3-a456-426614174015",
            "123e4567-e89b-12d3-a456-426614174015",
            "Textile & Mode Maroc",
            "Textile & Fashion",
            "101-200",
            "Quartier Industriel",
            "Fès",
            "30000",
            "001234567891248",
            "512345",
            "5123456",
            "IF51234",
            "PAT015",
            "+212535512345",
            "commercial@textilemaroc.ma",
            "https://www.textilemaroc.ma"
        ));
        
        businessJpaRepository.saveAll(businesses);
        log.info("Successfully seeded {} Moroccan business entities", businesses.size());
        
        // Create default numbering sequences for all businesses
        createDefaultNumberingSequences(businesses);
    }
    
    /**
     * Create a Moroccan business entity with complete details
     */
    private BusinessEntity createMoroccanBusiness(
            String businessId, String ownerId, String businessName,
            String industry, String companySize, String address, 
            String city, String postalCode, String ice, String rc, 
            String cnss, String ifField, String patent, String phone,
            String email, String website) {
        
        BusinessEntity business = new BusinessEntity();
        business.setId(UUID.fromString(businessId));
        business.setBusinessName(businessName);
        business.setAddress(address);
        business.setCity(city);
        business.setPostalCode(postalCode);
        business.setCountry("Morocco");
        business.setTaxId(ice); // Use ICE as primary tax ID
        business.setPhone(phone);
        business.setEmail(email);
        business.setWebsite(website);
        business.setLogo(null); // Can be populated later
        
        // Moroccan business identifiers
        business.setIce(ice);
        business.setRc(rc);
        business.setCnss(cnss);
        business.setIfField(ifField);
        business.setPatent(patent);
        
        // Business metadata
        business.setOwnerId(UUID.fromString(ownerId));
        business.setIndustry(industry);
        business.setCompanySize(companySize);
        business.setFiscalYearEnd(12); // December
        business.setTimezone("Africa/Casablanca");
        business.setLocale("fr_MA");
        
        // Status and subscription
        business.setIsActive(true);
        business.setSubscriptionStatus("ACTIVE");
        business.setSubscriptionPlan("PROFESSIONAL");
        business.setSubscriptionExpiresAt(LocalDateTime.now().plusYears(1));
        
        business.setCreatedAt(LocalDateTime.now().minusMonths(6));
        business.setUpdatedAt(LocalDateTime.now());
        
        return business;
    }
    
    /**
     * Create default numbering sequences for all businesses
     * 
     * Creates Invoice, Quote, and Credit Note sequences with standard prefixes:
     * - Invoice: INV
     * - Quote: QT
     * - Credit Note: CN
     * 
     * Format: {year}-{prefix}-{number:05d}
     * Example: 2025-INV-00001, 2025-QT-00001
     */
    private void createDefaultNumberingSequences(List<BusinessEntity> businesses) {
        log.info("Creating default numbering sequences for {} businesses", businesses.size());
        
        List<NumberingSequence> allSequences = new ArrayList<>();
        Integer currentYear = LocalDateTime.now().getYear();
        
        for (BusinessEntity business : businesses) {
            UUID businessId = business.getId();
            
            // Create Invoice sequence
            NumberingSequence invoiceSeq = new NumberingSequence();
            invoiceSeq.setId(UUID.randomUUID());
            invoiceSeq.setBusinessId(businessId);
            invoiceSeq.setSequenceType(NumberingSequence.SequenceType.INVOICE);
            invoiceSeq.setPrefix("INV");
            invoiceSeq.setSuffix("");
            invoiceSeq.setCurrentNumber(1);
            invoiceSeq.setSeqLength(5);
            invoiceSeq.setFormatPattern("{year}-{prefix}-{number:05d}");
            invoiceSeq.setYear(currentYear);
            invoiceSeq.setAnnualReset(true);
            invoiceSeq.setAssignmentMode(NumberingSequence.AssignmentMode.ON_ISSUE);
            invoiceSeq.setIsActive(true);
            invoiceSeq.setVersion(0L);
            invoiceSeq.setCreatedAt(LocalDateTime.now());
            invoiceSeq.setUpdatedAt(LocalDateTime.now());
            allSequences.add(invoiceSeq);
            
            // Create Quote sequence
            NumberingSequence quoteSeq = new NumberingSequence();
            quoteSeq.setId(UUID.randomUUID());
            quoteSeq.setBusinessId(businessId);
            quoteSeq.setSequenceType(NumberingSequence.SequenceType.QUOTE);
            quoteSeq.setPrefix("QT");
            quoteSeq.setSuffix("");
            quoteSeq.setCurrentNumber(1);
            quoteSeq.setSeqLength(5);
            quoteSeq.setFormatPattern("{year}-{prefix}-{number:05d}");
            quoteSeq.setYear(currentYear);
            quoteSeq.setAnnualReset(true);
            quoteSeq.setAssignmentMode(NumberingSequence.AssignmentMode.ON_ISSUE);
            quoteSeq.setIsActive(true);
            quoteSeq.setVersion(0L);
            quoteSeq.setCreatedAt(LocalDateTime.now());
            quoteSeq.setUpdatedAt(LocalDateTime.now());
            allSequences.add(quoteSeq);
            
            // Create Credit Note sequence
            NumberingSequence creditNoteSeq = new NumberingSequence();
            creditNoteSeq.setId(UUID.randomUUID());
            creditNoteSeq.setBusinessId(businessId);
            creditNoteSeq.setSequenceType(NumberingSequence.SequenceType.CREDIT_NOTE);
            creditNoteSeq.setPrefix("CN");
            creditNoteSeq.setSuffix("");
            creditNoteSeq.setCurrentNumber(1);
            creditNoteSeq.setSeqLength(5);
            creditNoteSeq.setFormatPattern("{year}-{prefix}-{number:05d}");
            creditNoteSeq.setYear(currentYear);
            creditNoteSeq.setAnnualReset(true);
            creditNoteSeq.setAssignmentMode(NumberingSequence.AssignmentMode.ON_ISSUE);
            creditNoteSeq.setIsActive(true);
            creditNoteSeq.setVersion(0L);
            creditNoteSeq.setCreatedAt(LocalDateTime.now());
            creditNoteSeq.setUpdatedAt(LocalDateTime.now());
            allSequences.add(creditNoteSeq);
        }
        
        // Save all sequences in batch
        numberingSequenceRepository.saveAll(allSequences);
        log.info("Successfully created {} numbering sequences (3 per business: INV, QT, CN)", allSequences.size());
    }
}
