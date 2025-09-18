package com.bizsecure.portal.common.encryption;

import com.bizsecure.portal.module.client.application.dto.ClientResponse;
import com.bizsecure.portal.module.client.application.dto.CreateClientRequest;
import com.bizsecure.portal.module.client.application.dto.UpdateClientRequest;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.stream.Collectors;

@Service
public class ClientDataEncryptionService {
    
    private final EncryptionService encryptionService;
    
    @Autowired
    public ClientDataEncryptionService(EncryptionService encryptionService) {
        this.encryptionService = encryptionService;
    }
    
    /**
     * Encrypts sensitive fields in a ClientResponse for API transmission
     */
    public ClientResponse encryptClientResponse(ClientResponse client) {
        if (client == null) {
            return null;
        }
        
        ClientResponse encryptedClient = new ClientResponse();
        encryptedClient.setId(client.getId());
        encryptedClient.setBusinessId(client.getBusinessId());
        encryptedClient.setCreatedAt(client.getCreatedAt());
        encryptedClient.setUpdatedAt(client.getUpdatedAt());
        
        // Encrypt sensitive fields
        encryptedClient.setName(encryptionService.encryptClientData(client.getName()));
        encryptedClient.setEmail(encryptionService.encryptClientData(client.getEmail()));
        encryptedClient.setPhone(encryptionService.encryptClientData(client.getPhone()));
        encryptedClient.setAddress(encryptionService.encryptClientData(client.getAddress()));
        encryptedClient.setIce(encryptionService.encryptClientData(client.getIce()));
        encryptedClient.setRc(encryptionService.encryptClientData(client.getRc()));
        
        return encryptedClient;
    }
    
    /**
     * Encrypts a list of ClientResponse objects
     */
    public List<ClientResponse> encryptClientResponseList(List<ClientResponse> clients) {
        if (clients == null) {
            return null;
        }
        
        return clients.stream()
                .map(this::encryptClientResponse)
                .collect(Collectors.toList());
    }
    
    /**
     * Decrypts sensitive fields in a CreateClientRequest from client
     */
    public CreateClientRequest decryptCreateClientRequest(CreateClientRequest request) {
        if (request == null) {
            return null;
        }
        
        CreateClientRequest decryptedRequest = new CreateClientRequest();
        decryptedRequest.setName(encryptionService.decryptClientData(request.getName()));
        decryptedRequest.setEmail(encryptionService.decryptClientData(request.getEmail()));
        decryptedRequest.setPhone(encryptionService.decryptClientData(request.getPhone()));
        decryptedRequest.setAddress(encryptionService.decryptClientData(request.getAddress()));
        decryptedRequest.setIce(encryptionService.decryptClientData(request.getIce()));
        decryptedRequest.setRc(encryptionService.decryptClientData(request.getRc()));
        
        return decryptedRequest;
    }
    
    /**
     * Decrypts sensitive fields in an UpdateClientRequest from client
     */
    public UpdateClientRequest decryptUpdateClientRequest(UpdateClientRequest request) {
        if (request == null) {
            return null;
        }
        
        UpdateClientRequest decryptedRequest = new UpdateClientRequest();
        decryptedRequest.setName(encryptionService.decryptClientData(request.getName()));
        decryptedRequest.setEmail(encryptionService.decryptClientData(request.getEmail()));
        decryptedRequest.setPhone(encryptionService.decryptClientData(request.getPhone()));
        decryptedRequest.setAddress(encryptionService.decryptClientData(request.getAddress()));
        decryptedRequest.setIce(encryptionService.decryptClientData(request.getIce()));
        decryptedRequest.setRc(encryptionService.decryptClientData(request.getRc()));
        
        return decryptedRequest;
    }
    
    /**
     * Encrypts individual sensitive field
     */
    public String encryptField(String field) {
        return encryptionService.encryptClientData(field);
    }
    
    /**
     * Decrypts individual sensitive field
     */
    public String decryptField(String encryptedField) {
        return encryptionService.decryptClientData(encryptedField);
    }
}
