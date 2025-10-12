package com.bizsecure.portal.module.catalog.domain.event;

import com.bizsecure.portal.common.events.DomainEvent;
import lombok.Getter;

import java.util.Map;
import java.util.UUID;

/**
 * Domain event emitted when a product is updated
 */
@Getter
public class ProductUpdatedEvent extends DomainEvent {
    
    public ProductUpdatedEvent(UUID productId, UUID businessId, Map<String, Object> changedFields, UUID updatedBy) {
        super();
        this.setEventType("catalog.product.updated");
        this.setSource("catalog-module");
        this.setAggregateId(productId.toString());
        this.setAggregateType("Product");
        this.setBusinessId(businessId.toString());
        this.setUserId(updatedBy != null ? updatedBy.toString() : null);
        
        this.addPayload("productId", productId.toString());
        this.addPayload("businessId", businessId.toString());
        this.addPayload("changedFields", changedFields);
    }
}
