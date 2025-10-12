package com.bizsecure.portal.module.client.infrastructure.adapter.secondary;

import com.bizsecure.portal.module.client.application.port.secondary.ContactRepositoryPort;
import com.bizsecure.portal.module.client.domain.entity.Contact;
import com.bizsecure.portal.module.client.infrastructure.persistence.entity.ContactEntity;
import com.bizsecure.portal.module.client.infrastructure.persistence.repository.ContactJpaRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import java.util.stream.Collectors;

/**
 * Contact Repository Adapter
 * 
 * Implements ContactRepositoryPort (secondary port) and adapts JPA repository operations.
 * Converts between Contact (domain) and ContactEntity (JPA).
 * 
 * @author BizSecure Engineering Team
 */
@Component
@RequiredArgsConstructor
public class ContactRepositoryAdapter implements ContactRepositoryPort {
    
    private final ContactJpaRepository jpaRepository;
    
    @Override
    public Contact save(Contact contact) {
        ContactEntity entity = mapToEntity(contact);
        ContactEntity savedEntity = jpaRepository.save(entity);
        return mapToDomain(savedEntity);
    }
    
    @Override
    public Optional<Contact> findByIdAndClientId(UUID contactId, UUID clientId) {
        return jpaRepository.findByIdAndClientId(contactId, clientId)
                .map(this::mapToDomain);
    }
    
    @Override
    public List<Contact> findByClientId(UUID clientId) {
        return jpaRepository.findByClientIdOrderByCreatedAtDesc(clientId)
                .stream()
                .map(this::mapToDomain)
                .collect(Collectors.toList());
    }
    
    @Override
    public List<Contact> findActiveByClientId(UUID clientId) {
        return jpaRepository.findByClientIdAndIsActiveTrueOrderByCreatedAtDesc(clientId)
                .stream()
                .map(this::mapToDomain)
                .collect(Collectors.toList());
    }
    
    @Override
    public Optional<Contact> findPrimaryByClientId(UUID clientId) {
        return jpaRepository.findPrimaryByClientId(clientId)
                .map(this::mapToDomain);
    }
    
    @Override
    public boolean existsByIdAndClientId(UUID contactId, UUID clientId) {
        return jpaRepository.existsByIdAndClientId(contactId, clientId);
    }
    
    @Override
    public void deleteByIdAndClientId(UUID contactId, UUID clientId) {
        jpaRepository.deleteByIdAndClientId(contactId, clientId);
    }
    
    @Override
    public long countByClientId(UUID clientId) {
        return jpaRepository.countByClientId(clientId);
    }
    
    @Override
    public List<Contact> findByBusinessId(UUID businessId) {
        return jpaRepository.findByBusinessId(businessId)
                .stream()
                .map(this::mapToDomain)
                .collect(Collectors.toList());
    }
    
    // Mapping methods
    
    /**
     * Map Contact domain entity to ContactEntity JPA entity
     */
    private ContactEntity mapToEntity(Contact contact) {
        ContactEntity entity = new ContactEntity();
        entity.setId(contact.getId());
        entity.setClientId(contact.getClientId());
        entity.setFullName(contact.getFullName());
        entity.setEmail(contact.getEmail());
        entity.setPhone(contact.getPhone());
        entity.setPosition(contact.getPosition());
        entity.setIsPrimary(contact.getIsPrimary());
        entity.setIsActive(contact.getIsActive());
        entity.setNotes(contact.getNotes());
        entity.setCreatedAt(contact.getCreatedAt());
        entity.setUpdatedAt(contact.getUpdatedAt());
        entity.setCreatedBy(contact.getCreatedBy());
        entity.setUpdatedBy(contact.getUpdatedBy());
        return entity;
    }
    
    /**
     * Map ContactEntity JPA entity to Contact domain entity
     */
    private Contact mapToDomain(ContactEntity entity) {
        return new Contact(
                entity.getId(),
                entity.getClientId(),
                entity.getFullName(),
                entity.getEmail(),
                entity.getPhone(),
                entity.getPosition(),
                entity.getIsPrimary(),
                entity.getIsActive(),
                entity.getNotes(),
                entity.getCreatedAt(),
                entity.getUpdatedAt(),
                entity.getCreatedBy(),
                entity.getUpdatedBy()
        );
    }
}

