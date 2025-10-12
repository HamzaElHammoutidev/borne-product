package com.bizsecure.portal.module.catalog.domain.event;

import com.bizsecure.portal.common.events.DomainEvent;
import lombok.Getter;

import java.util.UUID;

/**
 * Domain event emitted when a category is created
 */
@Getter
public class CategoryCreatedEvent extends DomainEvent {
    
    public CategoryCreatedEvent(UUID categoryId, UUID businessId, UUID parentId, String name, String code, UUID createdBy) {
        super();
        this.setEventType("catalog.category.created");
        this.setSource("catalog-module");
        this.setAggregateId(categoryId.toString());
        this.setAggregateType("Category");
        this.setBusinessId(businessId.toString());
        this.setUserId(createdBy != null ? createdBy.toString() : null);
        
        this.addPayload("categoryId", categoryId.toString());
        this.addPayload("businessId", businessId.toString());
        if (parentId != null) {
            this.addPayload("parentId", parentId.toString());
        }
        this.addPayload("name", name);
        if (code != null) {
            this.addPayload("code", code);
        }
    }
}
