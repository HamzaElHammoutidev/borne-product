package com.bizsecure.portal.common.encryption;

import com.bizsecure.portal.module.client.application.dto.ClientResponse;
import com.bizsecure.portal.module.client.application.dto.CreateClientRequest;
import com.bizsecure.portal.module.client.application.dto.UpdateClientRequest;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;

import java.util.Arrays;
import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@ActiveProfiles("test")
class ClientDataEncryptionIntegrationTest {
    
    @Autowired
    private ClientDataEncryptionService encryptionService;
    
    @Autowired
    private EncryptionService baseEncryptionService;
    
    private ClientResponse testClient;
    private CreateClientRequest testCreateRequest;
    private UpdateClientRequest testUpdateRequest;
    
    @BeforeEach
    void setUp() {
        // Create test client data
        testClient = new ClientResponse();
        testClient.setId(UUID.randomUUID());
        testClient.setBusinessId(UUID.randomUUID());
        testClient.setName("John Doe");
        testClient.setEmail("john.doe@example.com");
        testClient.setPhone("+1234567890");
        testClient.setAddress("123 Main St, City, Country");
        testClient.setIce("ICE123456789");
        testClient.setRc("RC987654321");
        
        // Create test request data
        testCreateRequest = new CreateClientRequest();
        testCreateRequest.setName("Jane Smith");
        testCreateRequest.setEmail("jane.smith@example.com");
        testCreateRequest.setPhone("+0987654321");
        testCreateRequest.setAddress("456 Oak Ave, Town, State");
        testCreateRequest.setIce("ICE987654321");
        testCreateRequest.setRc("RC123456789");
        
        // Create test update request data
        testUpdateRequest = new UpdateClientRequest();
        testUpdateRequest.setName("Jane Smith Updated");
        testUpdateRequest.setEmail("jane.updated@example.com");
        testUpdateRequest.setPhone("+1111111111");
        testUpdateRequest.setAddress("789 Pine St, Village, Province");
        testUpdateRequest.setIce("ICE111111111");
        testUpdateRequest.setRc("RC222222222");
    }
    
    @Test
    void testEncryptDecryptClientResponse() {
        // Encrypt the client response
        ClientResponse encryptedClient = encryptionService.encryptClientResponse(testClient);
        
        // Verify that sensitive fields are encrypted (not equal to original)
        assertNotEquals(testClient.getName(), encryptedClient.getName());
        assertNotEquals(testClient.getEmail(), encryptedClient.getEmail());
        assertNotEquals(testClient.getPhone(), encryptedClient.getPhone());
        assertNotEquals(testClient.getAddress(), encryptedClient.getAddress());
        assertNotEquals(testClient.getIce(), encryptedClient.getIce());
        assertNotEquals(testClient.getRc(), encryptedClient.getRc());
        
        // Verify that non-sensitive fields remain unchanged
        assertEquals(testClient.getId(), encryptedClient.getId());
        assertEquals(testClient.getBusinessId(), encryptedClient.getBusinessId());
        
        // Decrypt the encrypted client
        String decryptedName = baseEncryptionService.decryptClientData(encryptedClient.getName());
        String decryptedEmail = baseEncryptionService.decryptClientData(encryptedClient.getEmail());
        String decryptedPhone = baseEncryptionService.decryptClientData(encryptedClient.getPhone());
        String decryptedAddress = baseEncryptionService.decryptClientData(encryptedClient.getAddress());
        String decryptedIce = baseEncryptionService.decryptClientData(encryptedClient.getIce());
        String decryptedRc = baseEncryptionService.decryptClientData(encryptedClient.getRc());
        
        // Verify decryption works correctly
        assertEquals(testClient.getName(), decryptedName);
        assertEquals(testClient.getEmail(), decryptedEmail);
        assertEquals(testClient.getPhone(), decryptedPhone);
        assertEquals(testClient.getAddress(), decryptedAddress);
        assertEquals(testClient.getIce(), decryptedIce);
        assertEquals(testClient.getRc(), decryptedRc);
    }
    
    @Test
    void testEncryptDecryptClientResponseList() {
        // Create a list of test clients
        List<ClientResponse> testClients = Arrays.asList(testClient, createAnotherTestClient());
        
        // Encrypt the list
        List<ClientResponse> encryptedClients = encryptionService.encryptClientResponseList(testClients);
        
        // Verify encryption
        assertEquals(testClients.size(), encryptedClients.size());
        for (int i = 0; i < testClients.size(); i++) {
            assertNotEquals(testClients.get(i).getName(), encryptedClients.get(i).getName());
            assertNotEquals(testClients.get(i).getEmail(), encryptedClients.get(i).getEmail());
        }
        
        // Verify decryption
        for (int i = 0; i < encryptedClients.size(); i++) {
            String decryptedName = baseEncryptionService.decryptClientData(encryptedClients.get(i).getName());
            String decryptedEmail = baseEncryptionService.decryptClientData(encryptedClients.get(i).getEmail());
            
            assertEquals(testClients.get(i).getName(), decryptedName);
            assertEquals(testClients.get(i).getEmail(), decryptedEmail);
        }
    }
    
    @Test
    void testDecryptCreateClientRequest() {
        // First encrypt the request (simulating client-side encryption)
        CreateClientRequest encryptedRequest = new CreateClientRequest();
        encryptedRequest.setName(baseEncryptionService.encryptClientData(testCreateRequest.getName()));
        encryptedRequest.setEmail(baseEncryptionService.encryptClientData(testCreateRequest.getEmail()));
        encryptedRequest.setPhone(baseEncryptionService.encryptClientData(testCreateRequest.getPhone()));
        encryptedRequest.setAddress(baseEncryptionService.encryptClientData(testCreateRequest.getAddress()));
        encryptedRequest.setIce(baseEncryptionService.encryptClientData(testCreateRequest.getIce()));
        encryptedRequest.setRc(baseEncryptionService.encryptClientData(testCreateRequest.getRc()));
        
        // Decrypt the request
        CreateClientRequest decryptedRequest = encryptionService.decryptCreateClientRequest(encryptedRequest);
        
        // Verify decryption
        assertEquals(testCreateRequest.getName(), decryptedRequest.getName());
        assertEquals(testCreateRequest.getEmail(), decryptedRequest.getEmail());
        assertEquals(testCreateRequest.getPhone(), decryptedRequest.getPhone());
        assertEquals(testCreateRequest.getAddress(), decryptedRequest.getAddress());
        assertEquals(testCreateRequest.getIce(), decryptedRequest.getIce());
        assertEquals(testCreateRequest.getRc(), decryptedRequest.getRc());
    }
    
    @Test
    void testDecryptUpdateClientRequest() {
        // First encrypt the request (simulating client-side encryption)
        UpdateClientRequest encryptedRequest = new UpdateClientRequest();
        encryptedRequest.setName(baseEncryptionService.encryptClientData(testUpdateRequest.getName()));
        encryptedRequest.setEmail(baseEncryptionService.encryptClientData(testUpdateRequest.getEmail()));
        encryptedRequest.setPhone(baseEncryptionService.encryptClientData(testUpdateRequest.getPhone()));
        encryptedRequest.setAddress(baseEncryptionService.encryptClientData(testUpdateRequest.getAddress()));
        encryptedRequest.setIce(baseEncryptionService.encryptClientData(testUpdateRequest.getIce()));
        encryptedRequest.setRc(baseEncryptionService.encryptClientData(testUpdateRequest.getRc()));
        
        // Decrypt the request
        UpdateClientRequest decryptedRequest = encryptionService.decryptUpdateClientRequest(encryptedRequest);
        
        // Verify decryption
        assertEquals(testUpdateRequest.getName(), decryptedRequest.getName());
        assertEquals(testUpdateRequest.getEmail(), decryptedRequest.getEmail());
        assertEquals(testUpdateRequest.getPhone(), decryptedRequest.getPhone());
        assertEquals(testUpdateRequest.getAddress(), decryptedRequest.getAddress());
        assertEquals(testUpdateRequest.getIce(), decryptedRequest.getIce());
        assertEquals(testUpdateRequest.getRc(), decryptedRequest.getRc());
    }
    
    @Test
    void testEncryptDecryptIndividualFields() {
        // Test individual field encryption/decryption
        String originalName = "Test Client Name";
        String encryptedName = encryptionService.encryptField(originalName);
        String decryptedName = encryptionService.decryptField(encryptedName);
        
        assertNotEquals(originalName, encryptedName);
        assertEquals(originalName, decryptedName);
    }
    
    @Test
    void testNullAndEmptyValues() {
        // Test with null values
        ClientResponse nullClient = new ClientResponse();
        nullClient.setId(UUID.randomUUID());
        nullClient.setBusinessId(UUID.randomUUID());
        nullClient.setName(null);
        nullClient.setEmail(null);
        nullClient.setPhone(null);
        nullClient.setAddress(null);
        nullClient.setIce(null);
        nullClient.setRc(null);
        
        ClientResponse encryptedNullClient = encryptionService.encryptClientResponse(nullClient);
        
        // Null values should remain null
        assertNull(encryptedNullClient.getName());
        assertNull(encryptedNullClient.getEmail());
        assertNull(encryptedNullClient.getPhone());
        assertNull(encryptedNullClient.getAddress());
        assertNull(encryptedNullClient.getIce());
        assertNull(encryptedNullClient.getRc());
        
        // Test with empty strings
        ClientResponse emptyClient = new ClientResponse();
        emptyClient.setId(UUID.randomUUID());
        emptyClient.setBusinessId(UUID.randomUUID());
        emptyClient.setName("");
        emptyClient.setEmail("");
        emptyClient.setPhone("");
        emptyClient.setAddress("");
        emptyClient.setIce("");
        emptyClient.setRc("");
        
        ClientResponse encryptedEmptyClient = encryptionService.encryptClientResponse(emptyClient);
        
        // Empty strings should remain empty
        assertEquals("", encryptedEmptyClient.getName());
        assertEquals("", encryptedEmptyClient.getEmail());
        assertEquals("", encryptedEmptyClient.getPhone());
        assertEquals("", encryptedEmptyClient.getAddress());
        assertEquals("", encryptedEmptyClient.getIce());
        assertEquals("", encryptedEmptyClient.getRc());
    }
    
    @Test
    void testEncryptionConsistency() {
        // Test that the same input always produces different encrypted output (due to random IV)
        String originalText = "Test Data";
        String encrypted1 = baseEncryptionService.encryptClientData(originalText);
        String encrypted2 = baseEncryptionService.encryptClientData(originalText);
        
        // Encrypted outputs should be different due to random IV
        assertNotEquals(encrypted1, encrypted2);
        
        // But both should decrypt to the same original text
        String decrypted1 = baseEncryptionService.decryptClientData(encrypted1);
        String decrypted2 = baseEncryptionService.decryptClientData(encrypted2);
        
        assertEquals(originalText, decrypted1);
        assertEquals(originalText, decrypted2);
    }
    
    private ClientResponse createAnotherTestClient() {
        ClientResponse anotherClient = new ClientResponse();
        anotherClient.setId(UUID.randomUUID());
        anotherClient.setBusinessId(UUID.randomUUID());
        anotherClient.setName("Alice Johnson");
        anotherClient.setEmail("alice.johnson@example.com");
        anotherClient.setPhone("+5555555555");
        anotherClient.setAddress("321 Elm St, City, Country");
        anotherClient.setIce("ICE555555555");
        anotherClient.setRc("RC666666666");
        return anotherClient;
    }
}
