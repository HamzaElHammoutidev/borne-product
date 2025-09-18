package com.bizsecure.portal.module.client.infrastructure.persistence.seed;

import com.bizsecure.portal.module.client.infrastructure.persistence.entity.ClientEntity;
import com.bizsecure.portal.module.client.infrastructure.persistence.repository.ClientJpaRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;

import java.time.LocalDateTime;
import java.util.Arrays;
import java.util.List;
import java.util.UUID;

@Component
public class ClientDataSeeder {
    
    private static final Logger logger = LoggerFactory.getLogger(ClientDataSeeder.class);
    
    private final ClientJpaRepository clientJpaRepository;
    
    @Autowired
    public ClientDataSeeder(ClientJpaRepository clientJpaRepository) {
        this.clientJpaRepository = clientJpaRepository;
    }
    
    public void seedBasicData() {
        if (clientJpaRepository.count() == 0) {
            logger.info("Seeding client data...");
            seedClientData();
            logger.info("Client data seeding completed");
        } else {
            logger.info("Client data already exists, skipping seeding");
        }
    }
    
    private void seedClientData() {
        List<ClientEntity> clients = Arrays.asList(
            // Clients for BizSecure Portal (System Business)
            createClient(
                "11111111-1111-1111-1111-111111111111",
                "123e4567-e89b-12d3-a456-426614174000", // BizSecure Portal business
                "Enterprise Solutions Inc",
                "enterprise@example.com",
                "+1-555-1000",
                "1234 Corporate Plaza, Business District, BD 10001",
                "ICE123456789",
                "RC12345"
            ),
            createClient(
                "11111111-1111-1111-1111-111111111112",
                "123e4567-e89b-12d3-a456-426614174000",
                "Global Tech Partners",
                "partners@globaltech.com",
                "+1-555-1001",
                "5678 Innovation Drive, Tech City, TC 10002",
                "ICE987654321",
                "RC54321"
            ),
            
            // Clients for TechCorp Solutions
            createClient(
                "22222222-2222-2222-2222-222222222221",
                "123e4567-e89b-12d3-a456-426614174001", // TechCorp Solutions business
                "Startup Ventures LLC",
                "contact@startupventures.com",
                "+1-555-2000",
                "9012 Startup Street, Innovation Hub, IH 20001",
                "ICE111222333",
                "RC11111"
            ),
            createClient(
                "22222222-2222-2222-2222-222222222222",
                "123e4567-e89b-12d3-a456-426614174001",
                "Digital Marketing Agency",
                "hello@digitalmarketing.com",
                "+1-555-2001",
                "3456 Marketing Avenue, Digital District, DD 20002",
                "ICE444555666",
                "RC22222"
            ),
            createClient(
                "22222222-2222-2222-2222-222222222223",
                "123e4567-e89b-12d3-a456-426614174001",
                "Cloud Infrastructure Co",
                "info@cloudinfra.com",
                "+1-555-2002",
                "7890 Cloud Boulevard, Data Center, DC 20003",
                "ICE777888999",
                "RC33333"
            ),
            
            // Clients for Creative Design Studio
            createClient(
                "33333333-3333-3333-3333-333333333331",
                "123e4567-e89b-12d3-a456-426614174003", // Creative Design Studio business
                "Fashion Brand Co",
                "design@fashionbrand.com",
                "+1-555-3000",
                "2468 Fashion Street, Style District, SD 30001",
                "ICE123123123",
                "RC44444"
            ),
            createClient(
                "33333333-3333-3333-3333-333333333332",
                "123e4567-e89b-12d3-a456-426614174003",
                "Restaurant Chain",
                "marketing@restaurantchain.com",
                "+1-555-3001",
                "1357 Food Court, Culinary Quarter, CQ 30002",
                "ICE456456456",
                "RC55555"
            ),
            createClient(
                "33333333-3333-3333-3333-333333333333",
                "123e4567-e89b-12d3-a456-426614174003",
                "Event Planning Services",
                "events@planning.com",
                "+1-555-3002",
                "9753 Event Plaza, Celebration Center, CC 30003",
                "ICE789789789",
                "RC66666"
            ),
            
            // Clients for Green Energy Co
            createClient(
                "44444444-4444-4444-4444-444444444441",
                "123e4567-e89b-12d3-a456-426614174005", // Green Energy Co business
                "Solar Panel Installers",
                "sales@solarinstallers.com",
                "+1-555-4000",
                "1111 Solar Street, Renewable District, RD 40001",
                "ICE111111111",
                "RC77777"
            ),
            createClient(
                "44444444-4444-4444-4444-444444444442",
                "123e4567-e89b-12d3-a456-426614174005",
                "Wind Farm Developers",
                "development@windfarm.com",
                "+1-555-4001",
                "2222 Wind Avenue, Energy Park, EP 40002",
                "ICE222222222",
                "RC88888"
            ),
            
            // Clients for Local Bakery
            createClient(
                "55555555-5555-5555-5555-555555555551",
                "123e4567-e89b-12d3-a456-426614174007", // Local Bakery business
                "Coffee Shop Chain",
                "orders@coffeeshop.com",
                "+1-555-5000",
                "3333 Coffee Lane, Beverage Boulevard, BB 50001",
                "ICE333333333",
                "RC99999"
            ),
            createClient(
                "55555555-5555-5555-5555-555555555552",
                "123e4567-e89b-12d3-a456-426614174007",
                "Wedding Catering Co",
                "catering@wedding.com",
                "+1-555-5001",
                "4444 Wedding Way, Celebration Street, CS 50002",
                "ICE444444444",
                "RC10101"
            ),
            createClient(
                "55555555-5555-5555-5555-555555555553",
                "123e4567-e89b-12d3-a456-426614174007",
                "Corporate Events",
                "corporate@events.com",
                "+1-555-5002",
                "5555 Corporate Court, Business Plaza, BP 50003",
                "ICE555555555",
                "RC20202"
            ),
            
            // Clients for Strategic Consulting Firm
            createClient(
                "66666666-6666-6666-6666-666666666661",
                "123e4567-e89b-12d3-a456-426614174009", // Strategic Consulting Firm business
                "Manufacturing Company",
                "consulting@manufacturing.com",
                "+1-555-6000",
                "6666 Industrial Drive, Manufacturing Zone, MZ 60001",
                "ICE666666666",
                "RC30303"
            ),
            createClient(
                "66666666-6666-6666-6666-666666666662",
                "123e4567-e89b-12d3-a456-426614174009",
                "Healthcare Provider",
                "strategy@healthcare.com",
                "+1-555-6001",
                "7777 Medical Center, Health District, HD 60002",
                "ICE777777777",
                "RC40404"
            ),
            createClient(
                "66666666-6666-6666-6666-666666666663",
                "123e4567-e89b-12d3-a456-426614174009",
                "Financial Services Group",
                "advisory@financial.com",
                "+1-555-6002",
                "8888 Finance Plaza, Banking Boulevard, BB 60003",
                "ICE888888888",
                "RC50505"
            ),
            createClient(
                "66666666-6666-6666-6666-666666666664",
                "123e4567-e89b-12d3-a456-426614174009",
                "Retail Chain",
                "operations@retail.com",
                "+1-555-6003",
                "9999 Retail Row, Shopping Center, SC 60004",
                "ICE999999999",
                "RC60606"
            )
        );
        
        clientJpaRepository.saveAll(clients);
        logger.info("Seeded {} client entities", clients.size());
    }
    
    private ClientEntity createClient(String clientId, String businessId, String name, String email, 
                                    String phone, String address, String ice, String rc) {
        ClientEntity client = new ClientEntity();
        client.setId(UUID.fromString(clientId));
        client.setBusinessId(UUID.fromString(businessId));
        client.setName(name);
        client.setEmail(email);
        client.setPhone(phone);
        client.setAddress(address);
        client.setIce(ice);
        client.setRc(rc);
        client.setCreatedAt(LocalDateTime.now());
        client.setUpdatedAt(LocalDateTime.now());
        return client;
    }
}
