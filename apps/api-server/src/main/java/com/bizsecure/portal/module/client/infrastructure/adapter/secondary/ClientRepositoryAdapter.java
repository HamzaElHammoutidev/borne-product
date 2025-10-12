package com.bizsecure.portal.module.client.infrastructure.adapter.secondary;

import com.bizsecure.portal.module.client.application.port.secondary.ClientRepositoryPort;
import com.bizsecure.portal.module.client.domain.entity.Client;
import com.bizsecure.portal.module.client.infrastructure.persistence.entity.ClientEntity;
import com.bizsecure.portal.module.client.infrastructure.persistence.repository.ClientJpaRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import java.util.stream.Collectors;

@Component
public class ClientRepositoryAdapter implements ClientRepositoryPort {
    
    private final ClientJpaRepository clientJpaRepository;
    
    public ClientRepositoryAdapter(ClientJpaRepository clientJpaRepository) {
        this.clientJpaRepository = clientJpaRepository;
    }
    
    @Override
    public Client save(Client client) {
        ClientEntity entity = mapToEntity(client);
        ClientEntity savedEntity = clientJpaRepository.save(entity);
        return mapToDomain(savedEntity);
    }
    
    @Override
    public Optional<Client> findByIdAndBusinessId(UUID id, UUID businessId) {
        return clientJpaRepository.findByIdAndBusinessId(id, businessId)
                .map(this::mapToDomain);
    }
    
    @Override
    public List<Client> findByBusinessId(UUID businessId) {
        return clientJpaRepository.findByBusinessIdOrderByCreatedAtDesc(businessId)
                .stream()
                .map(this::mapToDomain)
                .collect(Collectors.toList());
    }
    
    @Override
    public List<Client> searchByBusinessIdAndQuery(UUID businessId, String query) {
        return clientJpaRepository.searchByBusinessIdAndQuery(businessId, query)
                .stream()
                .map(this::mapToDomain)
                .collect(Collectors.toList());
    }
    
    @Override
    public void deleteByIdAndBusinessId(UUID id, UUID businessId) {
        clientJpaRepository.deleteByIdAndBusinessId(id, businessId);
    }
    
    @Override
    public boolean existsByIdAndBusinessId(UUID id, UUID businessId) {
        return clientJpaRepository.existsByIdAndBusinessId(id, businessId);
    }
    
    @Override
    public long countByBusinessId(UUID businessId) {
        return clientJpaRepository.countByBusinessId(businessId);
    }
    
    @Override
    public Page<Client> findWithFilters(UUID businessId, String clientType, String industry,
                                         List<String> tags, BigDecimal minBalance, BigDecimal maxBalance,
                                         String searchQuery, Boolean isActive, Pageable pageable) {
        Page<ClientEntity> entityPage;
        
        // Use appropriate repository method based on filters
        // Note: Tag filtering temporarily uses advanced filters for H2 compatibility
        // In production with PostgreSQL, consider using the dedicated tag method
        if (clientType != null || industry != null || minBalance != null || 
                   maxBalance != null || searchQuery != null || (tags != null && !tags.isEmpty())) {
            entityPage = clientJpaRepository.findByAdvancedFilters(
                    businessId, clientType, industry, minBalance, maxBalance, 
                    searchQuery, isActive, pageable);
        } else {
            entityPage = clientJpaRepository.findByBusinessIdAndIsActive(businessId, isActive, pageable);
        }
        
        return entityPage.map(this::mapToDomain);
    }
    
    private ClientEntity mapToEntity(Client client) {
        ClientEntity entity = new ClientEntity();
        entity.setId(client.getId());
        entity.setBusinessId(client.getBusinessId());
        entity.setName(client.getName());
        entity.setIce(client.getIce());
        entity.setRc(client.getRc());
        entity.setAddress(client.getAddress());
        entity.setEmail(client.getEmail());
        entity.setPhone(client.getPhone());
        
        // Advanced fields
        entity.setCity(client.getCity());
        entity.setPostalCode(client.getPostalCode());
        entity.setCountry(client.getCountry());
        entity.setContactPerson(client.getContactPerson());
        entity.setWebsite(client.getWebsite());
        
        // Categorization
        entity.setClientType(client.getClientType());
        entity.setIndustry(client.getIndustry());
        entity.setTagsFromSet(client.getTags());
        entity.setNotes(client.getNotes());
        
        // Payment terms
        entity.setPaymentTerms(client.getPaymentTerms());
        entity.setCreditLimit(client.getCreditLimit());
        entity.setTaxExempt(client.getTaxExempt());
        
        // Financial tracking
        entity.setLastInvoiceDate(client.getLastInvoiceDate());
        entity.setTotalInvoiced(client.getTotalInvoiced());
        entity.setTotalPaid(client.getTotalPaid());
        entity.setOutstandingBalance(client.getOutstandingBalance());
        
        // Status and audit
        entity.setIsActive(client.getIsActive());
        entity.setCreatedAt(client.getCreatedAt());
        entity.setUpdatedAt(client.getUpdatedAt());
        entity.setCreatedBy(client.getCreatedBy());
        entity.setUpdatedBy(client.getUpdatedBy());
        
        return entity;
    }
    
    private Client mapToDomain(ClientEntity entity) {
        Client client = new Client(
            entity.getId(),
            entity.getBusinessId(),
            entity.getName(),
            entity.getIce(),
            entity.getRc(),
            entity.getAddress(),
            entity.getEmail(),
            entity.getPhone(),
            entity.getCreatedAt(),
            entity.getUpdatedAt()
        );
        
        // Map advanced fields
        client.setCity(entity.getCity());
        client.setPostalCode(entity.getPostalCode());
        client.setCountry(entity.getCountry());
        client.setContactPerson(entity.getContactPerson());
        client.setWebsite(entity.getWebsite());
        
        // Categorization
        client.setClientType(entity.getClientType());
        client.setIndustry(entity.getIndustry());
        client.setTags(entity.getTagsAsSet());
        client.setNotes(entity.getNotes());
        
        // Payment terms
        client.setPaymentTerms(entity.getPaymentTerms());
        client.setCreditLimit(entity.getCreditLimit());
        client.setTaxExempt(entity.getTaxExempt());
        
        // Financial tracking
        client.setLastInvoiceDate(entity.getLastInvoiceDate());
        client.setTotalInvoiced(entity.getTotalInvoiced());
        client.setTotalPaid(entity.getTotalPaid());
        client.setOutstandingBalance(entity.getOutstandingBalance());
        
        // Status and audit
        client.setIsActive(entity.getIsActive());
        client.setCreatedBy(entity.getCreatedBy());
        client.setUpdatedBy(entity.getUpdatedBy());
        
        return client;
    }
}

