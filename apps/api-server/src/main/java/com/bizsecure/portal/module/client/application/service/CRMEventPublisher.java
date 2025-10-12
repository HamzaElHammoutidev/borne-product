package com.bizsecure.portal.module.client.application.service;

import com.bizsecure.portal.common.events.DomainEvent;
import com.bizsecure.portal.module.client.application.port.secondary.CRMSyncPort;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.context.event.EventListener;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;

import java.util.UUID;

/**
 * CRM Event Publisher
 * 
 * Listens to domain events and publishes to CRM systems asynchronously.
 * Decouples CRM sync from main business operations.
 * 
 * Pattern: Event-driven integration
 * - Non-blocking: CRM failures don't break core operations
 * - Asynchronous: Sync happens in background
 * - Resilient: Errors logged but don't propagate
 * 
 * @author BizSecure Engineering Team
 */
@Component
@RequiredArgsConstructor
@Slf4j
public class CRMEventPublisher {
    
    private final CRMSyncPort crmSyncPort;
    
    /**
     * Handle client created events
     * Sync new client to CRM
     */
    @EventListener
    @Async
    public void onClientCreated(DomainEvent event) {
        if (!"client.created".equals(event.getEventType())) {
            return;
        }
        
        try {
            UUID businessId = UUID.fromString(event.getBusinessId());
            
            if (!crmSyncPort.isSyncEnabled(businessId)) {
                log.debug("CRM sync disabled for business: {}", businessId);
                return;
            }
            
            // Extract client data from event payload
            // In production, would load full Client object from repository
            // For now, log the sync intent
            
            log.info("CRM Sync: Client created - businessId={}, clientId={}, correlationId={}", 
                    businessId, event.getAggregateId(), event.getCorrelationId());
            
            // TODO: Actual CRM sync implementation
            // Client client = clientRepository.findById(clientId);
            // String crmRecordId = crmSyncPort.syncClient(client);
            // Store crmRecordId for future reference
            
        } catch (Exception e) {
            log.error("Failed to sync client to CRM: eventId={}", event.getEventId(), e);
            // Don't rethrow - CRM failures should not break core operations
        }
    }
    
    /**
     * Handle client updated events
     * Sync changes to CRM
     */
    @EventListener
    @Async
    public void onClientUpdated(DomainEvent event) {
        if (!"client.updated".equals(event.getEventType())) {
            return;
        }
        
        try {
            UUID businessId = UUID.fromString(event.getBusinessId());
            
            if (!crmSyncPort.isSyncEnabled(businessId)) {
                return;
            }
            
            log.info("CRM Sync: Client updated - clientId={}, changedFields={}", 
                    event.getAggregateId(), 
                    event.getPayload().get("change_count"));
            
            // TODO: Actual CRM sync implementation
            
        } catch (Exception e) {
            log.error("Failed to sync client update to CRM: eventId={}", event.getEventId(), e);
        }
    }
    
    /**
     * Handle client deleted events
     * Remove from CRM or mark as inactive
     */
    @EventListener
    @Async
    public void onClientDeleted(DomainEvent event) {
        if (!"client.deleted".equals(event.getEventType())) {
            return;
        }
        
        try {
            UUID businessId = UUID.fromString(event.getBusinessId());
            
            if (!crmSyncPort.isSyncEnabled(businessId)) {
                return;
            }
            
            log.info("CRM Sync: Client deleted - clientId={}", event.getAggregateId());
            
            // TODO: Actual CRM deletion/deactivation
            // crmSyncPort.removeClient(clientId, crmRecordId);
            
        } catch (Exception e) {
            log.error("Failed to sync client deletion to CRM: eventId={}", event.getEventId(), e);
        }
    }
    
    /**
     * Handle contact created events
     */
    @EventListener
    @Async
    public void onContactCreated(DomainEvent event) {
        if (!"contact.created".equals(event.getEventType())) {
            return;
        }
        
        try {
            UUID businessId = UUID.fromString(event.getBusinessId());
            
            if (!crmSyncPort.isSyncEnabled(businessId)) {
                return;
            }
            
            log.info("CRM Sync: Contact created - contactId={}, clientId={}", 
                    event.getAggregateId(), 
                    event.getPayload().get("client_id"));
            
        } catch (Exception e) {
            log.error("Failed to sync contact to CRM: eventId={}", event.getEventId(), e);
        }
    }
    
    /**
     * Handle group created events
     */
    @EventListener
    @Async
    public void onGroupCreated(DomainEvent event) {
        if (!"clientgroup.created".equals(event.getEventType())) {
            return;
        }
        
        try {
            UUID businessId = UUID.fromString(event.getBusinessId());
            
            if (!crmSyncPort.isSyncEnabled(businessId)) {
                return;
            }
            
            log.info("CRM Sync: Group created - groupId={}, name={}", 
                    event.getAggregateId(), 
                    event.getPayload().get("group_name"));
            
        } catch (Exception e) {
            log.error("Failed to sync group to CRM: eventId={}", event.getEventId(), e);
        }
    }
    
    /**
     * Handle member added to group events
     */
    @EventListener
    @Async
    public void onMemberAddedToGroup(DomainEvent event) {
        if (!"clientgroup.member.added".equals(event.getEventType())) {
            return;
        }
        
        try {
            UUID businessId = UUID.fromString(event.getBusinessId());
            
            if (!crmSyncPort.isSyncEnabled(businessId)) {
                return;
            }
            
            log.info("CRM Sync: Members added to group - groupId={}, count={}", 
                    event.getAggregateId(), 
                    event.getPayload().get("client_count"));
            
        } catch (Exception e) {
            log.error("Failed to sync group membership to CRM: eventId={}", event.getEventId(), e);
        }
    }
}

