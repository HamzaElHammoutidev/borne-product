package com.bizsecure.portal.module.client.application.service;

import com.bizsecure.portal.module.client.application.dto.CreateClientRequest;
import com.bizsecure.portal.module.client.application.dto.UpdateClientRequest;
import com.bizsecure.portal.module.client.application.dto.ClientResponse;
import com.bizsecure.portal.module.client.application.dto.ClientStatsResponse;
import com.bizsecure.portal.module.client.application.port.primary.ClientUseCase;
import com.bizsecure.portal.module.client.application.port.secondary.ClientRepositoryPort;
import com.bizsecure.portal.module.client.domain.entity.Client;
import com.bizsecure.portal.module.client.domain.exception.ClientNotFoundException;
import com.bizsecure.portal.module.client.domain.exception.ClientValidationException;
import com.bizsecure.portal.common.validation.ValidationService;
import com.bizsecure.portal.common.encryption.ClientDataEncryptionService;
import com.bizsecure.portal.websocket.service.WebSocketService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@Transactional
public class ClientApplicationService implements ClientUseCase {
    
    private final ClientRepositoryPort clientRepository;
    private final ValidationService validationService;
    private final ClientDataEncryptionService encryptionService;
    private final WebSocketService webSocketService;
    
    public ClientApplicationService(ClientRepositoryPort clientRepository, 
                                  ValidationService validationService,
                                  ClientDataEncryptionService encryptionService,
                                  WebSocketService webSocketService) {
        this.clientRepository = clientRepository;
        this.validationService = validationService;
        this.encryptionService = encryptionService;
        this.webSocketService = webSocketService;
    }
    
    @Override
    public ClientResponse createClient(UUID businessId, CreateClientRequest request) {
        // Validate business ID
        if (businessId == null) {
            throw new ClientValidationException("Business ID is required");
        }
        
        // Decrypt incoming request data
        CreateClientRequest decryptedRequest = encryptionService.decryptCreateClientRequest(request);
        
        // Validate request data using ValidationService
        ValidationService.ValidationResult nameValidation = validationService.validateName(decryptedRequest.getName(), "name");
        if (!nameValidation.isValid()) {
            throw new ClientValidationException("Invalid client name: " + nameValidation.getErrors().get(0).getMessage());
        }
        
        if (decryptedRequest.getEmail() != null && !decryptedRequest.getEmail().trim().isEmpty()) {
            ValidationService.ValidationResult emailValidation = validationService.validateEmail(decryptedRequest.getEmail(), "email");
            if (!emailValidation.isValid()) {
                throw new ClientValidationException("Invalid email format: " + emailValidation.getErrors().get(0).getMessage());
            }
        }
        
        if (decryptedRequest.getPhone() != null && !decryptedRequest.getPhone().trim().isEmpty()) {
            ValidationService.ValidationResult phoneValidation = validationService.validatePhone(decryptedRequest.getPhone(), "phone");
            if (!phoneValidation.isValid()) {
                throw new ClientValidationException("Invalid phone format: " + phoneValidation.getErrors().get(0).getMessage());
            }
        }
        
        if (decryptedRequest.getIce() != null && !decryptedRequest.getIce().trim().isEmpty()) {
            ValidationService.ValidationResult iceValidation = validationService.validateBusinessIdentifier(decryptedRequest.getIce(), "ice");
            if (!iceValidation.isValid()) {
                throw new ClientValidationException("Invalid ICE format: " + iceValidation.getErrors().get(0).getMessage());
            }
        }
        
        if (decryptedRequest.getRc() != null && !decryptedRequest.getRc().trim().isEmpty()) {
            ValidationService.ValidationResult rcValidation = validationService.validateBusinessIdentifier(decryptedRequest.getRc(), "rc");
            if (!rcValidation.isValid()) {
                throw new ClientValidationException("Invalid RC format: " + rcValidation.getErrors().get(0).getMessage());
            }
        }
        
        // Create domain entity with decrypted data
        Client client = new Client(businessId, decryptedRequest.getName().trim());
        client.setIce(decryptedRequest.getIce());
        client.setRc(decryptedRequest.getRc());
        client.setAddress(decryptedRequest.getAddress());
        client.setEmail(decryptedRequest.getEmail());
        client.setPhone(decryptedRequest.getPhone());
        
        // Save client
        Client savedClient = clientRepository.save(client);
        
        // Send WebSocket notification
        try {
            ClientResponse response = mapToResponse(savedClient);
            webSocketService.notifyClientCreated(businessId.toString(), response);
        } catch (Exception e) {
            // Log error but don't fail the operation
            System.err.println("Failed to send WebSocket notification for client creation: " + e.getMessage());
        }
        
        // Return encrypted response
        return encryptionService.encryptClientResponse(mapToResponse(savedClient));
    }
    
    @Override
    @Transactional(readOnly = true)
    public ClientResponse getClientById(UUID businessId, UUID clientId) {
        Client client = clientRepository.findByIdAndBusinessId(clientId, businessId)
                .orElseThrow(() -> new ClientNotFoundException(clientId));
        
        return encryptionService.encryptClientResponse(mapToResponse(client));
    }
    
    @Override
    @Transactional(readOnly = true)
    public List<ClientResponse> getAllClients(UUID businessId) {
        List<Client> clients = clientRepository.findByBusinessId(businessId);
        List<ClientResponse> responses = clients.stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
        
        return encryptionService.encryptClientResponseList(responses);
    }
    
    @Override
    public ClientResponse updateClient(UUID businessId, UUID clientId, UpdateClientRequest request) {
        Client client = clientRepository.findByIdAndBusinessId(clientId, businessId)
                .orElseThrow(() -> new ClientNotFoundException(clientId));
        
        // Decrypt incoming request data
        UpdateClientRequest decryptedRequest = encryptionService.decryptUpdateClientRequest(request);
        
        // Update client information with decrypted data
        client.updateInfo(
            decryptedRequest.getName(),
            decryptedRequest.getIce(),
            decryptedRequest.getRc(),
            decryptedRequest.getAddress(),
            decryptedRequest.getEmail(),
            decryptedRequest.getPhone()
        );
        
        // Save updated client
        Client updatedClient = clientRepository.save(client);
        
        // Send WebSocket notification
        try {
            ClientResponse response = mapToResponse(updatedClient);
            webSocketService.notifyClientUpdated(businessId.toString(), response);
        } catch (Exception e) {
            // Log error but don't fail the operation
            System.err.println("Failed to send WebSocket notification for client update: " + e.getMessage());
        }
        
        return encryptionService.encryptClientResponse(mapToResponse(updatedClient));
    }
    
    @Override
    public void deleteClient(UUID businessId, UUID clientId) {
        if (!clientRepository.existsByIdAndBusinessId(clientId, businessId)) {
            throw new ClientNotFoundException(clientId);
        }
        
        clientRepository.deleteByIdAndBusinessId(clientId, businessId);
        
        // Send WebSocket notification
        try {
            webSocketService.notifyClientDeleted(businessId.toString(), clientId.toString());
        } catch (Exception e) {
            // Log error but don't fail the operation
            System.err.println("Failed to send WebSocket notification for client deletion: " + e.getMessage());
        }
    }
    
    @Override
    @Transactional(readOnly = true)
    public List<ClientResponse> searchClients(UUID businessId, String query) {
        if (query == null || query.trim().isEmpty()) {
            return getAllClients(businessId);
        }
        
        // Decrypt search query
        String decryptedQuery = encryptionService.decryptField(query.trim());
        
        List<Client> clients = clientRepository.searchByBusinessIdAndQuery(businessId, decryptedQuery);
        List<ClientResponse> responses = clients.stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
        
        return encryptionService.encryptClientResponseList(responses);
    }
    
    @Override
    @Transactional(readOnly = true)
    public ClientStatsResponse getClientStats(UUID businessId) {
        long total = clientRepository.countByBusinessId(businessId);
        // For now, we'll consider all clients as active
        // In the future, we might add an active/inactive status field
        return new ClientStatsResponse(total, total, 0);
    }
    
    private ClientResponse mapToResponse(Client client) {
        return new ClientResponse(
            client.getId(),
            client.getBusinessId(),
            client.getName(),
            client.getIce(),
            client.getRc(),
            client.getAddress(),
            client.getEmail(),
            client.getPhone(),
            client.getCreatedAt(),
            client.getUpdatedAt()
        );
    }
}

