package com.bizsecure.portal.module.client.infrastructure.adapter.secondary;

import com.bizsecure.portal.module.client.application.port.secondary.CRMSyncPort;
import com.bizsecure.portal.module.client.domain.entity.Client;
import com.bizsecure.portal.module.client.domain.entity.ClientGroup;
import com.bizsecure.portal.module.client.domain.entity.Contact;
import lombok.extern.slf4j.Slf4j;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

import java.util.UUID;

/**
 * No-Op CRM Sync Adapter
 * 
 * Default implementation that does nothing.
 * Used when CRM integration is not configured.
 * 
 * To enable real CRM sync:
 * 1. Create a new adapter (e.g., SalesforceCRMSyncAdapter)
 * 2. Implement CRMSyncPort interface
 * 3. Use @Profile annotation to activate based on config
 * 4. Configure CRM credentials in application.yml
 * 
 * Example:
 * {@code
 * @Component
 * @Profile("crm-salesforce")
 * public class SalesforceCRMSyncAdapter implements CRMSyncPort { ... }
 * }
 * 
 * @author BizSecure Engineering Team
 */
@Component
@Profile("!crm-salesforce & !crm-hubspot & !crm-zoho")
@Slf4j
public class NoOpCRMSyncAdapter implements CRMSyncPort {
    
    @Override
    public String syncClient(Client client) {
        log.debug("NoOp CRM: Would sync client {}", client.getId());
        return null; // No external ID
    }
    
    @Override
    public String syncContact(Contact contact, Client client) {
        log.debug("NoOp CRM: Would sync contact {}", contact.getId());
        return null;
    }
    
    @Override
    public String syncGroup(ClientGroup group) {
        log.debug("NoOp CRM: Would sync group {}", group.getId());
        return null;
    }
    
    @Override
    public void removeClient(UUID clientId, String crmRecordId) {
        log.debug("NoOp CRM: Would remove client {}", clientId);
    }
    
    @Override
    public void removeContact(UUID contactId, String crmContactId) {
        log.debug("NoOp CRM: Would remove contact {}", contactId);
    }
    
    @Override
    public void removeGroup(UUID groupId, String crmListId) {
        log.debug("NoOp CRM: Would remove group {}", groupId);
    }
    
    @Override
    public void addClientToList(UUID clientId, UUID groupId, String crmRecordId, String crmListId) {
        log.debug("NoOp CRM: Would add client {} to list {}", clientId, groupId);
    }
    
    @Override
    public void removeClientFromList(UUID clientId, UUID groupId, String crmRecordId, String crmListId) {
        log.debug("NoOp CRM: Would remove client {} from list {}", clientId, groupId);
    }
    
    @Override
    public boolean isSyncEnabled(UUID businessId) {
        return false; // NoOp adapter is never enabled for sync
    }
    
    @Override
    public String getProviderName() {
        return "None (CRM sync disabled)";
    }
}

