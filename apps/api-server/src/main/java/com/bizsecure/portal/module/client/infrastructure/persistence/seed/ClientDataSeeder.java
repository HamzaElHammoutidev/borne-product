package com.bizsecure.portal.module.client.infrastructure.persistence.seed;

import com.bizsecure.portal.module.client.infrastructure.persistence.entity.ClientEntity;
import com.bizsecure.portal.module.client.infrastructure.persistence.entity.ClientGroupEntity;
import com.bizsecure.portal.module.client.infrastructure.persistence.entity.ClientGroupMemberEntity;
import com.bizsecure.portal.module.client.infrastructure.persistence.entity.ContactEntity;
import com.bizsecure.portal.module.client.infrastructure.persistence.repository.ClientGroupJpaRepository;
import com.bizsecure.portal.module.client.infrastructure.persistence.repository.ClientGroupMemberJpaRepository;
import com.bizsecure.portal.module.client.infrastructure.persistence.repository.ClientJpaRepository;
import com.bizsecure.portal.module.client.infrastructure.persistence.repository.ContactJpaRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.*;

/**
 * Client Data Seeder
 * 
 * Idempotent seeding for clients, contacts, and groups.
 * 
 * Features:
 * - Find-or-create pattern (fully idempotent)
 * - Seeds demo data for all businesses
 * - Realistic clients with complete information
 * - Multiple contacts per client
 * - Client groups with memberships
 * 
 * Runs as part of foundational data seeding (with auth + business + catalog)
 * 
 * @author BizSecure Engineering Team
 */
@Component
@RequiredArgsConstructor
@Slf4j
public class ClientDataSeeder {
    
    private final ClientJpaRepository clientRepository;
    private final ContactJpaRepository contactRepository;
    private final ClientGroupJpaRepository groupRepository;
    private final ClientGroupMemberJpaRepository memberRepository;
    
    // Business IDs from BusinessDataSeeder (matching catalog seeder)
    private static final UUID BIZSECURE_BUSINESS_ID = UUID.fromString("123e4567-e89b-12d3-a456-426614174000");
    private static final UUID TECHMAGHREB_BUSINESS_ID = UUID.fromString("123e4567-e89b-12d3-a456-426614174001");
    
    /**
     * Seed client data if database is empty
     */
    public void seedBasicData() {
        log.info("Starting client data seeding...");
        
        try {
            // Check if clients already exist (simple check)
            // If table doesn't exist yet, this will throw an exception and we'll proceed with seeding
            List<ClientEntity> existingClients = clientRepository.findByBusinessIdOrderByCreatedAtDesc(BIZSECURE_BUSINESS_ID);
            
            if (!existingClients.isEmpty()) {
                log.info("Client data already exists ({} clients found), skipping seeding", existingClients.size());
                return;
            }
        } catch (Exception e) {
            // Table might not exist yet or other startup issue - proceed with seeding
            log.debug("Clients table check failed (likely first run): {}", e.getMessage());
            log.info("Proceeding with fresh client data seeding...");
        }
        
        try {
            // Seed for BizSecure Portal (demo business)
            seedClientsForBusiness(BIZSECURE_BUSINESS_ID, "BizSecure Portal");
            
            // Seed for TechMaghreb (another demo business)
            seedClientsForBusiness(TECHMAGHREB_BUSINESS_ID, "TechMaghreb Solutions");
            
            log.info("✓ Client data seeding completed successfully");
            
        } catch (Exception e) {
            log.error("✗ Error seeding client data: {}", e.getMessage(), e);
            // Don't re-throw - allow application to start even if seeding fails
            log.warn("Application will start without demo client data");
        }
    }
    
    /**
     * Seed clients, contacts, and groups for a business
     */
    private void seedClientsForBusiness(UUID businessId, String businessName) {
        log.info("Seeding clients for business: {}", businessName);
        
        // Create client groups first
        List<ClientGroupEntity> groups = seedClientGroups(businessId);
        
        // Create clients with contacts
        List<ClientEntity> clients = seedClients(businessId, businessName);
        
        // Assign clients to groups
        assignClientsToGroups(clients, groups);
        
        log.info("Seeded {} clients, {} groups for {}", clients.size(), groups.size(), businessName);
    }
    
    /**
     * Seed client groups (VIP, Enterprise, SMB, Retail)
     */
    private List<ClientGroupEntity> seedClientGroups(UUID businessId) {
        List<ClientGroupEntity> groups = new ArrayList<>();
        
        // VIP Clients
        ClientGroupEntity vipGroup = findOrCreateGroup(
                businessId,
                "VIP Clients",
                "High-value clients with priority support and exclusive benefits",
                "MANUAL",
                "#FFD700",  // Gold
                "star",
                1
        );
        groups.add(vipGroup);
        
        // Enterprise Customers
        ClientGroupEntity enterpriseGroup = findOrCreateGroup(
                businessId,
                "Enterprise",
                "Large enterprise clients with custom agreements",
                "MANUAL",
                "#4169E1",  // Royal Blue
                "building",
                2
        );
        groups.add(enterpriseGroup);
        
        // SMB (Small-Medium Business)
        ClientGroupEntity smbGroup = findOrCreateGroup(
                businessId,
                "SMB",
                "Small and medium-sized business clients",
                "MANUAL",
                "#32CD32",  // Lime Green
                "users",
                3
        );
        groups.add(smbGroup);
        
        // Retail/Individual
        ClientGroupEntity retailGroup = findOrCreateGroup(
                businessId,
                "Retail",
                "Individual customers and small retail clients",
                "MANUAL",
                "#FF6347",  // Tomato
                "shopping-bag",
                4
        );
        groups.add(retailGroup);
        
        log.debug("Seeded/verified {} groups", groups.size());
        return groups;
    }
    
    /**
     * Seed clients with realistic data
     */
    private List<ClientEntity> seedClients(UUID businessId, String businessName) {
        List<ClientEntity> clients = new ArrayList<>();
        
        // Client 1: Large Enterprise (VIP)
        ClientEntity client1 = findOrCreateClient(
                businessId,
                "Acme Corporation SARL",
                "contact@acmecorp.ma",
                "+212522334455",
                "123 Avenue Mohammed V, Casablanca 20000",
                "001234567890123", // ICE
                "RC1234567",
                "COMPANY",
                "Technology",
                new String[]{"vip", "enterprise", "strategic"},
                30,
                new BigDecimal("100000.00"),
                false
        );
        clients.add(client1);
        seedContactsForClient(client1, new String[][]{
                {"Hassan Alami", "hassan.alami@acmecorp.ma", "+212661123456", "CEO"},
                {"Fatima Bennani", "fatima.bennani@acmecorp.ma", "+212662234567", "CFO"},
                {"Youssef Tazi", "youssef.tazi@acmecorp.ma", "+212663345678", "Purchasing Manager"}
        });
        
        // Client 2: Medium Enterprise
        ClientEntity client2 = findOrCreateClient(
                businessId,
                "Boune Technologies",
                "info@bounetech.ma",
                "+212537445566",
                "456 Boulevard Zerktouni, Rabat 10000",
                "001987654321098",
                "RC9876543",
                "COMPANY",
                "Technology",
                new String[]{"enterprise", "technology"},
                45,
                new BigDecimal("75000.00"),
                false
        );
        clients.add(client2);
        seedContactsForClient(client2, new String[][]{
                {"Mehdi Benjelloun", "mehdi@bounetech.ma", "+212664456789", "CTO"},
                {"Amina Chraibi", "amina@bounetech.ma", "+212665567890", "Operations Manager"}
        });
        
        // Client 3: SMB
        ClientEntity client3 = findOrCreateClient(
                businessId,
                "Atlas Consulting",
                "contact@atlas-consulting.ma",
                "+212528556677",
                "789 Rue des FAR, Marrakech 40000",
                "001555666777888",
                "RC5556667",
                "COMPANY",
                "Consulting",
                new String[]{"smb", "professional-services"},
                15,
                new BigDecimal("25000.00"),
                false
        );
        clients.add(client3);
        seedContactsForClient(client3, new String[][]{
                {"Karim Idrissi", "karim@atlas-consulting.ma", "+212666678901", "Managing Partner"}
        });
        
        // Client 4: Retail/Individual (VIP)
        ClientEntity client4 = findOrCreateClient(
                businessId,
                "Société Générale Immobilière",
                "sgi@immobilier.ma",
                "+212539667788",
                "321 Avenue Hassan II, Fès 30000",
                "001111222333444",
                "RC1112223",
                "COMPANY",
                "Real Estate",
                new String[]{"vip", "real-estate"},
                30,
                new BigDecimal("150000.00"),
                false
        );
        clients.add(client4);
        seedContactsForClient(client4, new String[][]{
                {"Laila Alaoui", "laila.alaoui@sgi.ma", "+212667789012", "Director"},
                {"Omar Filali", "omar.filali@sgi.ma", "+212668890123", "Head of Sales"}
        });
        
        // Client 5: Government/NGO
        ClientEntity client5 = findOrCreateClient(
                businessId,
                "Association Al Amal",
                "contact@alamal.org.ma",
                "+212540778899",
                "567 Boulevard Mohammed VI, Tanger 90000",
                "001222333444555",
                "RC2223334",
                "NGO",
                "Non-Profit",
                new String[]{"ngo", "social"},
                60,
                new BigDecimal("50000.00"),
                true  // Tax exempt
        );
        clients.add(client5);
        seedContactsForClient(client5, new String[][]{
                {"Nadia Slaoui", "nadia@alamal.org.ma", "+212669901234", "President"}
        });
        
        log.debug("Seeded {} clients for {}", clients.size(), businessName);
        return clients;
    }
    
    /**
     * Find or create client (idempotent)
     */
    private ClientEntity findOrCreateClient(UUID businessId, String name, String email, String phone,
                                           String address, String ice, String rc, String clientType,
                                           String industry, String[] tags, Integer paymentTerms,
                                           BigDecimal creditLimit, Boolean taxExempt) {
        // Find existing by ICE (unique business identifier)
        Optional<ClientEntity> existing = clientRepository.findByIdAndBusinessId(
                UUID.nameUUIDFromBytes((businessId.toString() + ice).getBytes()),
                businessId
        );
        
        if (existing.isPresent()) {
            log.debug("Client already exists: {}", name);
            return existing.get();
        }
        
        // Create new client
        ClientEntity client = new ClientEntity();
        client.setId(UUID.nameUUIDFromBytes((businessId.toString() + ice).getBytes()));
        client.setBusinessId(businessId);
        client.setName(name);
        client.setEmail(email);
        client.setPhone(phone);
        client.setAddress(address);
        client.setIce(ice);
        client.setRc(rc);
        client.setClientType(clientType);
        client.setIndustry(industry);
        client.setTags(tags);
        client.setPaymentTerms(paymentTerms);
        client.setCreditLimit(creditLimit);
        client.setTaxExempt(taxExempt);
        client.setIsActive(true);
        client.setCountry("Morocco");
        
        // Set realistic financial data
        client.setTotalInvoiced(creditLimit.multiply(new BigDecimal("0.6")));
        client.setTotalPaid(client.getTotalInvoiced().multiply(new BigDecimal("0.85")));
        client.setOutstandingBalance(client.getTotalInvoiced().subtract(client.getTotalPaid()));
        client.setLastInvoiceDate(LocalDate.now().minusDays((long) (Math.random() * 60)));
        
        ClientEntity saved = clientRepository.save(client);
        log.debug("Created client: {}", name);
        return saved;
    }
    
    /**
     * Seed contacts for a client
     */
    private void seedContactsForClient(ClientEntity client, String[][] contactsData) {
        for (int i = 0; i < contactsData.length; i++) {
            String[] data = contactsData[i];
            findOrCreateContact(
                    client.getId(),
                    data[0],  // fullName
                    data[1],  // email
                    data[2],  // phone
                    data[3],  // position
                    i == 0    // isPrimary (first contact is primary)
            );
        }
    }
    
    /**
     * Find or create contact (idempotent)
     */
    private ContactEntity findOrCreateContact(UUID clientId, String fullName, String email,
                                             String phone, String position, boolean isPrimary) {
        // Find existing by email (unique within client)
        UUID contactId = UUID.nameUUIDFromBytes((clientId.toString() + email).getBytes());
        Optional<ContactEntity> existing = contactRepository.findByIdAndClientId(contactId, clientId);
        
        if (existing.isPresent()) {
            log.debug("Contact already exists: {}", fullName);
            return existing.get();
        }
        
        // Create new contact
        ContactEntity contact = new ContactEntity();
        contact.setId(contactId);
        contact.setClientId(clientId);
        contact.setFullName(fullName);
        contact.setEmail(email);
        contact.setPhone(phone);
        contact.setPosition(position);
        contact.setIsPrimary(isPrimary);
        contact.setIsActive(true);
        
        ContactEntity saved = contactRepository.save(contact);
        log.debug("Created contact: {} for client: {}", fullName, clientId);
        return saved;
    }
    
    /**
     * Find or create group (idempotent)
     */
    private ClientGroupEntity findOrCreateGroup(UUID businessId, String name, String description,
                                               String groupType, String color, String icon, int sortOrder) {
        // Find existing by name
        Optional<ClientGroupEntity> existing = groupRepository.findByNameAndBusinessId(name, businessId);
        
        if (existing.isPresent()) {
            log.debug("Group already exists: {}", name);
            return existing.get();
        }
        
        // Create new group
        ClientGroupEntity group = new ClientGroupEntity();
        group.setId(UUID.nameUUIDFromBytes((businessId.toString() + name).getBytes()));
        group.setBusinessId(businessId);
        group.setName(name);
        group.setDescription(description);
        group.setGroupType(groupType);
        group.setColor(color);
        group.setIcon(icon);
        group.setSortOrder(sortOrder);
        group.setMemberCount(0);
        group.setIsActive(true);
        
        ClientGroupEntity saved = groupRepository.save(group);
        log.debug("Created group: {}", name);
        return saved;
    }
    
    /**
     * Assign clients to appropriate groups
     */
    private void assignClientsToGroups(List<ClientEntity> clients, List<ClientGroupEntity> groups) {
        ClientGroupEntity vipGroup = groups.get(0);
        ClientGroupEntity enterpriseGroup = groups.get(1);
        ClientGroupEntity smbGroup = groups.get(2);
        ClientGroupEntity retailGroup = groups.get(3);
        
        for (ClientEntity client : clients) {
            Set<String> clientTags = client.getTagsAsSet();
            
            // Assign based on tags
            if (clientTags.contains("vip")) {
                addClientToGroupIfNotExists(vipGroup.getId(), client.getId());
            }
            if (clientTags.contains("enterprise") || clientTags.contains("strategic")) {
                addClientToGroupIfNotExists(enterpriseGroup.getId(), client.getId());
            }
            if (clientTags.contains("smb") || clientTags.contains("professional-services")) {
                addClientToGroupIfNotExists(smbGroup.getId(), client.getId());
            }
            if (clientTags.contains("retail") || "INDIVIDUAL".equals(client.getClientType())) {
                addClientToGroupIfNotExists(retailGroup.getId(), client.getId());
            }
        }
        
        log.debug("Assigned {} clients to groups", clients.size());
    }
    
    /**
     * Add client to group if not already member (idempotent)
     */
    private void addClientToGroupIfNotExists(UUID groupId, UUID clientId) {
        if (!memberRepository.existsByGroupIdAndClientId(groupId, clientId)) {
            ClientGroupMemberEntity membership = new ClientGroupMemberEntity(groupId, clientId, null);
            memberRepository.save(membership);
            log.debug("Added client {} to group {}", clientId, groupId);
        }
    }
}
