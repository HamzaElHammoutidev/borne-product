package com.bizsecure.portal.module.client.application.service;

import com.bizsecure.portal.module.client.application.dto.CreateClientRequest;
import com.bizsecure.portal.module.client.application.dto.UpdateClientRequest;
import com.bizsecure.portal.module.client.application.dto.ClientResponse;
import com.bizsecure.portal.module.client.application.dto.ClientStatsResponse;
import com.bizsecure.portal.module.client.application.dto.ClientFilterRequest;
import com.bizsecure.portal.module.client.application.dto.PagedClientResponse;
import com.bizsecure.portal.module.client.application.port.primary.ClientUseCase;
import com.bizsecure.portal.module.client.application.port.secondary.ClientRepositoryPort;
import com.bizsecure.portal.module.client.domain.entity.Client;
import com.bizsecure.portal.module.client.domain.event.ClientCreatedEvent;
import com.bizsecure.portal.module.client.domain.event.ClientUpdatedEvent;
import com.bizsecure.portal.module.client.domain.event.ClientDeletedEvent;
import com.bizsecure.portal.module.client.domain.exception.ClientNotFoundException;
import com.bizsecure.portal.module.client.domain.exception.ClientValidationException;
import com.bizsecure.portal.common.validation.ValidationService;
import com.bizsecure.portal.common.encryption.ClientDataEncryptionService;
import com.bizsecure.portal.common.events.DomainEvent;
import com.bizsecure.portal.common.events.DomainEventPublisher;
import com.bizsecure.portal.common.logging.LoggingContextHolder;
import com.bizsecure.portal.websocket.service.WebSocketService;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@Transactional
@Slf4j
public class ClientApplicationService implements ClientUseCase {
    
    private final ClientRepositoryPort clientRepository;
    private final ValidationService validationService;
    private final ClientDataEncryptionService encryptionService;
    private final WebSocketService webSocketService;
    private final DomainEventPublisher eventPublisher;
    
    public ClientApplicationService(ClientRepositoryPort clientRepository, 
                                  ValidationService validationService,
                                  ClientDataEncryptionService encryptionService,
                                  WebSocketService webSocketService,
                                  DomainEventPublisher eventPublisher) {
        this.clientRepository = clientRepository;
        this.validationService = validationService;
        this.encryptionService = encryptionService;
        this.webSocketService = webSocketService;
        this.eventPublisher = eventPublisher;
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
        
        log.info("Client created: id={}, businessId={}, name={}", 
                savedClient.getId(), businessId, savedClient.getName());
        
        // Publish domain event
        try {
            UUID currentUserId = getCurrentUserId();
            DomainEvent event = ClientCreatedEvent.create(
                    savedClient.getId(),
                    businessId,
                    savedClient.getName(),
                    savedClient.getEmail(),
                    "INDIVIDUAL", // Default client type - will be enhanced in Phase 3
                    new String[]{}, // Tags - will be enhanced in Phase 3
                    currentUserId
            );
            eventPublisher.publish(event);
            log.debug("ClientCreatedEvent published for client: {}", savedClient.getId());
        } catch (Exception e) {
            log.error("Failed to publish ClientCreatedEvent", e);
            // Don't fail the operation, just log the error
        }
        
        // Send WebSocket notification
        try {
            ClientResponse response = mapToResponse(savedClient);
            webSocketService.notifyClientCreated(businessId.toString(), response);
        } catch (Exception e) {
            log.warn("Failed to send WebSocket notification for client creation", e);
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
        
        // Track changed fields for event
        Map<String, Object> changedFields = new HashMap<>();
        if (decryptedRequest.getName() != null && !decryptedRequest.getName().equals(client.getName())) {
            changedFields.put("name", decryptedRequest.getName());
        }
        if (decryptedRequest.getEmail() != null && !decryptedRequest.getEmail().equals(client.getEmail())) {
            changedFields.put("email", decryptedRequest.getEmail());
        }
        if (decryptedRequest.getPhone() != null && !decryptedRequest.getPhone().equals(client.getPhone())) {
            changedFields.put("phone", decryptedRequest.getPhone());
        }
        if (decryptedRequest.getIce() != null && !decryptedRequest.getIce().equals(client.getIce())) {
            changedFields.put("ice", decryptedRequest.getIce());
        }
        if (decryptedRequest.getRc() != null && !decryptedRequest.getRc().equals(client.getRc())) {
            changedFields.put("rc", decryptedRequest.getRc());
        }
        if (decryptedRequest.getAddress() != null && !decryptedRequest.getAddress().equals(client.getAddress())) {
            changedFields.put("address", decryptedRequest.getAddress());
        }
        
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
        
        log.info("Client updated: id={}, businessId={}, fieldsChanged={}", 
                clientId, businessId, changedFields.size());
        
        // Publish domain event if there were changes
        if (!changedFields.isEmpty()) {
            try {
                UUID currentUserId = getCurrentUserId();
                DomainEvent event = ClientUpdatedEvent.create(
                        updatedClient.getId(),
                        businessId,
                        updatedClient.getName(),
                        changedFields,
                        currentUserId
                );
                eventPublisher.publish(event);
                log.debug("ClientUpdatedEvent published for client: {}", updatedClient.getId());
            } catch (Exception e) {
                log.error("Failed to publish ClientUpdatedEvent", e);
                // Don't fail the operation, just log the error
            }
        }
        
        // Send WebSocket notification
        try {
            ClientResponse response = mapToResponse(updatedClient);
            webSocketService.notifyClientUpdated(businessId.toString(), response);
        } catch (Exception e) {
            log.warn("Failed to send WebSocket notification for client update", e);
        }
        
        return encryptionService.encryptClientResponse(mapToResponse(updatedClient));
    }
    
    @Override
    public void deleteClient(UUID businessId, UUID clientId) {
        Client client = clientRepository.findByIdAndBusinessId(clientId, businessId)
                .orElseThrow(() -> new ClientNotFoundException(clientId));
        
        String clientName = client.getName();
        
        // Delete the client
        clientRepository.deleteByIdAndBusinessId(clientId, businessId);
        
        log.info("Client deleted: id={}, businessId={}, name={}", clientId, businessId, clientName);
        
        // Publish domain event
        try {
            UUID currentUserId = getCurrentUserId();
            DomainEvent event = ClientDeletedEvent.create(
                    clientId,
                    businessId,
                    clientName,
                    currentUserId
            );
            eventPublisher.publish(event);
            log.debug("ClientDeletedEvent published for client: {}", clientId);
        } catch (Exception e) {
            log.error("Failed to publish ClientDeletedEvent", e);
            // Don't fail the operation, just log the error
        }
        
        // Send WebSocket notification
        try {
            webSocketService.notifyClientDeleted(businessId.toString(), clientId.toString());
        } catch (Exception e) {
            log.warn("Failed to send WebSocket notification for client deletion", e);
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
    
    @Override
    @Transactional(readOnly = true)
    public PagedClientResponse getClientsWithFilters(UUID businessId, ClientFilterRequest filterRequest) {
        if (businessId == null) {
            throw new ClientValidationException("Business ID is required");
        }
        
        // Build sort order
        Sort.Direction direction = "asc".equalsIgnoreCase(filterRequest.getSortDirection()) 
                ? Sort.Direction.ASC : Sort.Direction.DESC;
        Sort sort = Sort.by(direction, filterRequest.getSortBy());
        
        // Build pageable
        Pageable pageable = PageRequest.of(
                filterRequest.getPage(), 
                filterRequest.getSize(), 
                sort);
        
        // Call repository with filters
        Boolean isActive = !filterRequest.getIncludeInactive();
        Page<Client> clientPage = clientRepository.findWithFilters(
                businessId,
                filterRequest.getClientType(),
                filterRequest.getIndustry(),
                filterRequest.getTags(),
                filterRequest.getMinBalance(),
                filterRequest.getMaxBalance(),
                filterRequest.getSearchQuery(),
                isActive,
                pageable
        );
        
        // Map to response DTOs
        List<ClientResponse> responses = clientPage.getContent().stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
        
        // Encrypt responses
        List<ClientResponse> encryptedResponses = encryptionService.encryptClientResponseList(responses);
        
        // Build paginated response
        return PagedClientResponse.builder()
                .content(encryptedResponses)
                .pageNumber(clientPage.getNumber())
                .pageSize(clientPage.getSize())
                .totalElements(clientPage.getTotalElements())
                .totalPages(clientPage.getTotalPages())
                .first(clientPage.isFirst())
                .last(clientPage.isLast())
                .hasNext(clientPage.hasNext())
                .hasPrevious(clientPage.hasPrevious())
                .build();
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
    
    /**
     * Get current user ID from logging context
     * Returns null if not available (e.g., system operations)
     */
    private UUID getCurrentUserId() {
        String userIdStr = LoggingContextHolder.getUserId();
        if (userIdStr != null) {
            try {
                return UUID.fromString(userIdStr);
            } catch (IllegalArgumentException e) {
                log.warn("Invalid user ID format in logging context: {}", userIdStr);
            }
        }
        return null;
    }
}

