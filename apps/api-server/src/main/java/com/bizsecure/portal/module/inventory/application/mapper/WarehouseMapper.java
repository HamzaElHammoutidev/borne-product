package com.bizsecure.portal.module.inventory.application.mapper;

import com.bizsecure.portal.module.inventory.domain.entity.WarehouseLocation;
import com.bizsecure.portal.module.inventory.application.dto.*;
import org.springframework.stereotype.Component;

import java.util.UUID;

/**
 * Mapper for WarehouseLocation domain entity and DTOs
 */
@Component
public class WarehouseMapper {
    
    /**
     * Map CreateWarehouseRequest to WarehouseLocation domain entity
     */
    public WarehouseLocation toDomain(CreateWarehouseRequest request, UUID businessId) {
        WarehouseLocation warehouse = new WarehouseLocation(
            request.getName(),
            request.getCode().toUpperCase(),
            businessId
        );
        
        if (request.getAddress() != null) {
            warehouse.setAddress(request.getAddress());
        }
        
        if (request.getCity() != null) {
            warehouse.setCity(request.getCity());
        }
        
        if (request.getPostalCode() != null) {
            warehouse.setPostalCode(request.getPostalCode());
        }
        
        if (request.getCountry() != null) {
            warehouse.setCountry(request.getCountry());
        }
        
        if (request.getCapacity() != null) {
            warehouse.setCapacity(request.getCapacity());
        }
        
        if (request.getManagerId() != null) {
            warehouse.assignManager(request.getManagerId());
        }
        
        if (Boolean.TRUE.equals(request.getIsPrimary())) {
            warehouse.markAsPrimary();
        }
        
        return warehouse;
    }
    
    /**
     * Map WarehouseLocation domain entity to WarehouseResponse
     */
    public WarehouseResponse toResponse(WarehouseLocation warehouse) {
        WarehouseResponse response = new WarehouseResponse();
        response.setId(warehouse.getId());
        response.setBusinessId(warehouse.getBusinessId());
        response.setName(warehouse.getName());
        response.setCode(warehouse.getCode());
        response.setAddress(warehouse.getAddress());
        response.setCity(warehouse.getCity());
        response.setPostalCode(warehouse.getPostalCode());
        response.setCountry(warehouse.getCountry());
        response.setIsPrimary(warehouse.getIsPrimary());
        response.setCapacity(warehouse.getCapacity());
        response.setIsActive(warehouse.getIsActive());
        response.setManagerId(warehouse.getManagerId());
        response.setCreatedAt(warehouse.getCreatedAt());
        response.setUpdatedAt(warehouse.getUpdatedAt());
        return response;
    }
    
    /**
     * Update domain entity from UpdateWarehouseRequest
     */
    public void updateDomain(WarehouseLocation warehouse, UpdateWarehouseRequest request) {
        warehouse.updateLocationInfo(
            request.getName(),
            request.getAddress(),
            request.getCity(),
            request.getPostalCode(),
            request.getCountry()
        );
        
        if (request.getCapacity() != null) {
            warehouse.setCapacity(request.getCapacity());
        }
        
        if (request.getManagerId() != null) {
            warehouse.assignManager(request.getManagerId());
        }
    }
}

