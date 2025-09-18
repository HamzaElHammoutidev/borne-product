package com.bizsecure.portal.module.client.infrastructure.adapter.secondary;

import com.bizsecure.portal.module.client.application.port.secondary.ClientRepositoryPort;
import com.bizsecure.portal.module.client.domain.entity.Client;
import com.bizsecure.portal.module.client.infrastructure.persistence.entity.ClientEntity;
import com.bizsecure.portal.module.client.infrastructure.persistence.repository.ClientJpaRepository;
import org.springframework.stereotype.Component;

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
        entity.setCreatedAt(client.getCreatedAt());
        entity.setUpdatedAt(client.getUpdatedAt());
        return entity;
    }
    
    private Client mapToDomain(ClientEntity entity) {
        return new Client(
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
    }
}

