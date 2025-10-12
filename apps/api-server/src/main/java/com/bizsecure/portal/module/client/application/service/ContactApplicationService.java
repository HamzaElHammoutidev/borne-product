package com.bizsecure.portal.module.client.application.service;

import com.bizsecure.portal.common.events.DomainEvent;
import com.bizsecure.portal.common.events.DomainEventPublisher;
import com.bizsecure.portal.common.logging.LoggingContextHolder;
import com.bizsecure.portal.common.validation.ValidationService;
import com.bizsecure.portal.module.client.application.dto.ContactResponse;
import com.bizsecure.portal.module.client.application.dto.CreateContactRequest;
import com.bizsecure.portal.module.client.application.dto.UpdateContactRequest;
import com.bizsecure.portal.module.client.application.port.primary.ContactUseCase;
import com.bizsecure.portal.module.client.application.port.secondary.ClientRepositoryPort;
import com.bizsecure.portal.module.client.application.port.secondary.ContactRepositoryPort;
import com.bizsecure.portal.module.client.domain.entity.Contact;
import com.bizsecure.portal.module.client.domain.event.ContactCreatedEvent;
import com.bizsecure.portal.module.client.domain.event.ContactDeletedEvent;
import com.bizsecure.portal.module.client.domain.event.ContactUpdatedEvent;
import com.bizsecure.portal.module.client.domain.exception.ClientNotFoundException;
import com.bizsecure.portal.module.client.domain.exception.ClientValidationException;
import com.bizsecure.portal.module.client.domain.exception.ContactNotFoundException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

/**
 * Contact Application Service
 * 
 * Implements ContactUseCase for contact management operations.
 * 
 * Responsibilities:
 * - Business logic for contact CRUD operations
 * - Validation of contact data
 * - Publishing domain events
 * - Managing primary contact logic
 * - Tenant isolation enforcement
 * 
 * @author BizSecure Engineering Team
 */
@Service
@Transactional
@Slf4j
@RequiredArgsConstructor
public class ContactApplicationService implements ContactUseCase {
    
    private final ContactRepositoryPort contactRepository;
    private final ClientRepositoryPort clientRepository;
    private final ValidationService validationService;
    private final DomainEventPublisher eventPublisher;
    
    @Override
    public ContactResponse createContact(UUID businessId, CreateContactRequest request) {
        log.info("Creating contact for client: {}, business: {}", request.getClientId(), businessId);
        
        // Validate client exists and belongs to business
        if (!clientRepository.existsByIdAndBusinessId(request.getClientId(), businessId)) {
            throw new ClientNotFoundException(request.getClientId());
        }
        
        // Validate contact data
        validateContactRequest(request.getFullName(), request.getEmail(), request.getPhone());
        
        // Ensure at least one contact method (email or phone)
        if ((request.getEmail() == null || request.getEmail().trim().isEmpty()) &&
            (request.getPhone() == null || request.getPhone().trim().isEmpty())) {
            throw new ClientValidationException("Contact must have at least email or phone number");
        }
        
        // Create contact domain entity
        Contact contact = new Contact(request.getClientId(), request.getFullName().trim());
        contact.setEmail(request.getEmail());
        contact.setPhone(request.getPhone());
        contact.setPosition(request.getPosition());
        contact.setIsPrimary(request.getIsPrimary() != null ? request.getIsPrimary() : false);
        contact.setNotes(request.getNotes());
        contact.setCreatedBy(getCurrentUserId());
        
        // If setting as primary, unset other primary contacts
        if (Boolean.TRUE.equals(contact.getIsPrimary())) {
            unsetOtherPrimaryContacts(request.getClientId(), null);
        }
        
        // Save contact
        Contact savedContact = contactRepository.save(contact);
        
        log.info("Contact created: id={}, clientId={}, name={}", 
                savedContact.getId(), request.getClientId(), savedContact.getFullName());
        
        // Publish domain event
        publishContactCreatedEvent(savedContact, businessId);
        
        return mapToResponse(savedContact);
    }
    
    @Override
    @Transactional(readOnly = true)
    public ContactResponse getContactById(UUID businessId, UUID clientId, UUID contactId) {
        log.debug("Fetching contact: id={}, clientId={}, business={}", contactId, clientId, businessId);
        
        // Validate client belongs to business
        if (!clientRepository.existsByIdAndBusinessId(clientId, businessId)) {
            throw new ClientNotFoundException(clientId);
        }
        
        Contact contact = contactRepository.findByIdAndClientId(contactId, clientId)
                .orElseThrow(() -> new ContactNotFoundException(contactId, clientId));
        
        return mapToResponse(contact);
    }
    
    @Override
    @Transactional(readOnly = true)
    public List<ContactResponse> getContactsByClient(UUID businessId, UUID clientId) {
        log.debug("Fetching contacts for client: {}, business: {}", clientId, businessId);
        
        // Validate client belongs to business
        if (!clientRepository.existsByIdAndBusinessId(clientId, businessId)) {
            throw new ClientNotFoundException(clientId);
        }
        
        List<Contact> contacts = contactRepository.findActiveByClientId(clientId);
        
        log.debug("Found {} contacts for client: {}", contacts.size(), clientId);
        
        return contacts.stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }
    
    @Override
    @Transactional(readOnly = true)
    public ContactResponse getPrimaryContact(UUID businessId, UUID clientId) {
        log.debug("Fetching primary contact for client: {}, business: {}", clientId, businessId);
        
        // Validate client belongs to business
        if (!clientRepository.existsByIdAndBusinessId(clientId, businessId)) {
            throw new ClientNotFoundException(clientId);
        }
        
        return contactRepository.findPrimaryByClientId(clientId)
                .map(this::mapToResponse)
                .orElse(null);
    }
    
    @Override
    public ContactResponse updateContact(UUID businessId, UUID clientId, UUID contactId, UpdateContactRequest request) {
        log.info("Updating contact: id={}, clientId={}, business={}", contactId, clientId, businessId);
        
        // Validate client belongs to business
        if (!clientRepository.existsByIdAndBusinessId(clientId, businessId)) {
            throw new ClientNotFoundException(clientId);
        }
        
        // Find existing contact
        Contact contact = contactRepository.findByIdAndClientId(contactId, clientId)
                .orElseThrow(() -> new ContactNotFoundException(contactId, clientId));
        
        // Track changed fields for event
        Map<String, Object> changedFields = new HashMap<>();
        
        if (request.getFullName() != null && !request.getFullName().equals(contact.getFullName())) {
            changedFields.put("fullName", request.getFullName());
        }
        if (request.getEmail() != null && !request.getEmail().equals(contact.getEmail())) {
            changedFields.put("email", request.getEmail());
        }
        if (request.getPhone() != null && !request.getPhone().equals(contact.getPhone())) {
            changedFields.put("phone", request.getPhone());
        }
        if (request.getPosition() != null && !request.getPosition().equals(contact.getPosition())) {
            changedFields.put("position", request.getPosition());
        }
        if (request.getNotes() != null && !request.getNotes().equals(contact.getNotes())) {
            changedFields.put("notes", request.getNotes());
        }
        if (request.getIsPrimary() != null && !request.getIsPrimary().equals(contact.getIsPrimary())) {
            changedFields.put("isPrimary", request.getIsPrimary());
        }
        
        // Validate if name/email/phone are being updated
        String newName = request.getFullName() != null ? request.getFullName() : contact.getFullName();
        String newEmail = request.getEmail() != null ? request.getEmail() : contact.getEmail();
        String newPhone = request.getPhone() != null ? request.getPhone() : contact.getPhone();
        
        validateContactRequest(newName, newEmail, newPhone);
        
        // Update contact information
        contact.updateInfo(
                request.getFullName(),
                request.getEmail(),
                request.getPhone(),
                request.getPosition(),
                request.getNotes()
        );
        
        // Handle primary contact change
        if (request.getIsPrimary() != null && !request.getIsPrimary().equals(contact.getIsPrimary())) {
            if (Boolean.TRUE.equals(request.getIsPrimary())) {
                unsetOtherPrimaryContacts(clientId, contactId);
                contact.markAsPrimary();
            } else {
                contact.markAsNonPrimary();
            }
        }
        
        contact.setUpdatedBy(getCurrentUserId());
        
        // Save updated contact
        Contact updatedContact = contactRepository.save(contact);
        
        log.info("Contact updated: id={}, fieldsChanged={}", contactId, changedFields.size());
        
        // Publish domain event if there were changes
        if (!changedFields.isEmpty()) {
            publishContactUpdatedEvent(updatedContact, businessId, changedFields);
        }
        
        return mapToResponse(updatedContact);
    }
    
    @Override
    public ContactResponse setPrimaryContact(UUID businessId, UUID clientId, UUID contactId) {
        log.info("Setting primary contact: id={}, clientId={}, business={}", contactId, clientId, businessId);
        
        // Validate client belongs to business
        if (!clientRepository.existsByIdAndBusinessId(clientId, businessId)) {
            throw new ClientNotFoundException(clientId);
        }
        
        // Find contact
        Contact contact = contactRepository.findByIdAndClientId(contactId, clientId)
                .orElseThrow(() -> new ContactNotFoundException(contactId, clientId));
        
        // Unset other primary contacts first
        unsetOtherPrimaryContacts(clientId, contactId);
        
        // Mark this contact as primary
        contact.markAsPrimary();
        contact.setUpdatedBy(getCurrentUserId());
        
        Contact updatedContact = contactRepository.save(contact);
        
        log.info("Contact set as primary: id={}", contactId);
        
        // Publish update event
        Map<String, Object> changedFields = Map.of("isPrimary", true);
        publishContactUpdatedEvent(updatedContact, businessId, changedFields);
        
        return mapToResponse(updatedContact);
    }
    
    @Override
    public void deleteContact(UUID businessId, UUID clientId, UUID contactId) {
        log.info("Deleting contact: id={}, clientId={}, business={}", contactId, clientId, businessId);
        
        // Validate client belongs to business
        if (!clientRepository.existsByIdAndBusinessId(clientId, businessId)) {
            throw new ClientNotFoundException(clientId);
        }
        
        // Find contact
        Contact contact = contactRepository.findByIdAndClientId(contactId, clientId)
                .orElseThrow(() -> new ContactNotFoundException(contactId, clientId));
        
        String contactName = contact.getFullName();
        Boolean wasPrimary = contact.getIsPrimary();
        
        // Delete contact
        contactRepository.deleteByIdAndClientId(contactId, clientId);
        
        log.info("Contact deleted: id={}, wasPrimary={}", contactId, wasPrimary);
        
        // Publish domain event
        publishContactDeletedEvent(contactId, clientId, businessId, contactName, wasPrimary);
    }
    
    // Private helper methods
    
    /**
     * Unset primary flag on other contacts for the same client
     */
    private void unsetOtherPrimaryContacts(UUID clientId, UUID excludeContactId) {
        List<Contact> contacts = contactRepository.findByClientId(clientId);
        
        for (Contact contact : contacts) {
            if (Boolean.TRUE.equals(contact.getIsPrimary()) && 
                (excludeContactId == null || !contact.getId().equals(excludeContactId))) {
                contact.markAsNonPrimary();
                contactRepository.save(contact);
                log.debug("Unmarked contact {} as primary", contact.getId());
            }
        }
    }
    
    /**
     * Validate contact request data
     */
    private void validateContactRequest(String fullName, String email, String phone) {
        if (fullName != null && !fullName.trim().isEmpty()) {
            ValidationService.ValidationResult nameValidation = validationService.validateName(fullName, "fullName");
            if (!nameValidation.isValid()) {
                throw new ClientValidationException("Invalid contact name: " + 
                        nameValidation.getErrors().get(0).getMessage());
            }
        }
        
        if (email != null && !email.trim().isEmpty()) {
            ValidationService.ValidationResult emailValidation = validationService.validateEmail(email, "email");
            if (!emailValidation.isValid()) {
                throw new ClientValidationException("Invalid email format: " + 
                        emailValidation.getErrors().get(0).getMessage());
            }
        }
        
        if (phone != null && !phone.trim().isEmpty()) {
            ValidationService.ValidationResult phoneValidation = validationService.validatePhone(phone, "phone");
            if (!phoneValidation.isValid()) {
                throw new ClientValidationException("Invalid phone format: " + 
                        phoneValidation.getErrors().get(0).getMessage());
            }
        }
    }
    
    /**
     * Publish ContactCreatedEvent
     */
    private void publishContactCreatedEvent(Contact contact, UUID businessId) {
        try {
            DomainEvent event = ContactCreatedEvent.create(
                    contact.getId(),
                    contact.getClientId(),
                    businessId,
                    contact.getFullName(),
                    contact.getEmail(),
                    contact.getPhone(),
                    contact.getPosition(),
                    contact.getIsPrimary(),
                    contact.getCreatedBy()
            );
            eventPublisher.publish(event);
            log.debug("ContactCreatedEvent published for contact: {}", contact.getId());
        } catch (Exception e) {
            log.error("Failed to publish ContactCreatedEvent", e);
        }
    }
    
    /**
     * Publish ContactUpdatedEvent
     */
    private void publishContactUpdatedEvent(Contact contact, UUID businessId, Map<String, Object> changedFields) {
        try {
            DomainEvent event = ContactUpdatedEvent.create(
                    contact.getId(),
                    contact.getClientId(),
                    businessId,
                    contact.getFullName(),
                    changedFields,
                    contact.getUpdatedBy()
            );
            eventPublisher.publish(event);
            log.debug("ContactUpdatedEvent published for contact: {}", contact.getId());
        } catch (Exception e) {
            log.error("Failed to publish ContactUpdatedEvent", e);
        }
    }
    
    /**
     * Publish ContactDeletedEvent
     */
    private void publishContactDeletedEvent(UUID contactId, UUID clientId, UUID businessId, 
                                           String fullName, Boolean wasPrimary) {
        try {
            UUID currentUserId = getCurrentUserId();
            DomainEvent event = ContactDeletedEvent.create(
                    contactId,
                    clientId,
                    businessId,
                    fullName,
                    wasPrimary,
                    currentUserId
            );
            eventPublisher.publish(event);
            log.debug("ContactDeletedEvent published for contact: {}", contactId);
        } catch (Exception e) {
            log.error("Failed to publish ContactDeletedEvent", e);
        }
    }
    
    /**
     * Map Contact domain entity to ContactResponse DTO
     */
    private ContactResponse mapToResponse(Contact contact) {
        return ContactResponse.builder()
                .id(contact.getId())
                .clientId(contact.getClientId())
                .fullName(contact.getFullName())
                .email(contact.getEmail())
                .phone(contact.getPhone())
                .position(contact.getPosition())
                .isPrimary(contact.getIsPrimary())
                .isActive(contact.getIsActive())
                .notes(contact.getNotes())
                .createdAt(contact.getCreatedAt())
                .updatedAt(contact.getUpdatedAt())
                .createdBy(contact.getCreatedBy())
                .updatedBy(contact.getUpdatedBy())
                .build();
    }
    
    /**
     * Get current user ID from logging context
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

