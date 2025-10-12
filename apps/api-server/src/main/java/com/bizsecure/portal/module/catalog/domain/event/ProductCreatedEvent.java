package com.bizsecure.portal.module.catalog.domain.event;

import com.bizsecure.portal.common.events.DomainEvent;
import lombok.Getter;

import java.math.BigDecimal;
import java.util.UUID;

/**
 * Domain event emitted when a product is created
 */
@Getter
public class ProductCreatedEvent extends DomainEvent {
    
    public ProductCreatedEvent(UUID productId, UUID businessId, UUID categoryId, 
                               String name, BigDecimal unitPrice, String type, String sku, UUID createdBy) {
        super();
        this.setEventType("catalog.product.created");
        this.setSource("catalog-module");
        this.setAggregateId(productId.toString());
        this.setAggregateType("Product");
        this.setBusinessId(businessId.toString());
        this.setUserId(createdBy != null ? createdBy.toString() : null);
        
        this.addPayload("productId", productId.toString());
        this.addPayload("businessId", businessId.toString());
        if (categoryId != null) {
            this.addPayload("categoryId", categoryId.toString());
        }
        this.addPayload("name", name);
        this.addPayload("unitPrice", unitPrice);
        this.addPayload("type", type);
        if (sku != null) {
            this.addPayload("sku", sku);
        }
    }
}
