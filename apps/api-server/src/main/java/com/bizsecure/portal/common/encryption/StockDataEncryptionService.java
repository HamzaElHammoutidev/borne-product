package com.bizsecure.portal.common.encryption;

import com.bizsecure.portal.module.stock.application.dto.CreateStockMovementRequest;
import com.bizsecure.portal.module.stock.application.dto.UpdateStockRequest;
import com.bizsecure.portal.module.stock.application.dto.StockMovementResponse;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.stream.Collectors;

/**
 * Service for encrypting and decrypting stock movement data
 * 
 * @deprecated Legacy encryption service for old stock module DTOs.
 * Use inventory module encryption instead.
 * This service is kept for backward compatibility but should not be used in new code.
 */
@Deprecated
@Service
public class StockDataEncryptionService {
    
    private final EncryptionService encryptionSvc;
    
    @Autowired
    public StockDataEncryptionService(EncryptionService encryptionService) {
        this.encryptionSvc = encryptionService;
    }
    
    /**
     * Encrypts sensitive fields in a StockMovementResponse for API transmission
     */
    public StockMovementResponse encryptStockMovementResponse(StockMovementResponse movement) {
        if (movement == null) {
            return null;
        }
        
        return StockMovementResponse.builder()
                .id(movement.getId())
                .businessId(movement.getBusinessId())
                .productId(movement.getProductId())
                .productName(movement.getProductName())
                .productCode(movement.getProductCode())
                .movementType(movement.getMovementType())
                .movementTypeDisplay(movement.getMovementTypeDisplay())
                .quantity(movement.getQuantity())
                .previousQuantity(movement.getPreviousQuantity())
                .newQuantity(movement.getNewQuantity())
                .unitCost(movement.getUnitCost())
                .movementDate(movement.getMovementDate())
                .userId(movement.getUserId())
                .userName(movement.getUserName())
                .createdAt(movement.getCreatedAt())
                .updatedAt(movement.getUpdatedAt())
                // Encrypt sensitive string fields
                .reference(encryptField(movement.getReference()))
                .notes(encryptField(movement.getNotes()))
                .build();
    }
    
    /**
     * Encrypts a list of StockMovementResponse objects
     */
    public List<StockMovementResponse> encryptStockMovementResponseList(List<StockMovementResponse> movements) {
        if (movements == null || movements.isEmpty()) {
            return movements;
        }
        
        return movements.stream()
                .map(this::encryptStockMovementResponse)
                .collect(Collectors.toList());
    }
    
    /**
     * Decrypts sensitive fields in a StockMovementResponse received from API
     */
    public StockMovementResponse decryptStockMovementResponse(StockMovementResponse movement) {
        if (movement == null) {
            return null;
        }
        
        return StockMovementResponse.builder()
                .id(movement.getId())
                .businessId(movement.getBusinessId())
                .productId(movement.getProductId())
                .productName(movement.getProductName())
                .productCode(movement.getProductCode())
                .movementType(movement.getMovementType())
                .movementTypeDisplay(movement.getMovementTypeDisplay())
                .quantity(movement.getQuantity())
                .previousQuantity(movement.getPreviousQuantity())
                .newQuantity(movement.getNewQuantity())
                .unitCost(movement.getUnitCost())
                .movementDate(movement.getMovementDate())
                .userId(movement.getUserId())
                .userName(movement.getUserName())
                .createdAt(movement.getCreatedAt())
                .updatedAt(movement.getUpdatedAt())
                // Decrypt sensitive string fields
                .reference(decryptField(movement.getReference()))
                .notes(decryptField(movement.getNotes()))
                .build();
    }
    
    /**
     * Decrypts sensitive fields in a CreateStockMovementRequest
     */
    public CreateStockMovementRequest decryptCreateStockMovementRequest(CreateStockMovementRequest req) {
        if (req == null) {
            return null;
        }
        
        return CreateStockMovementRequest.builder()
                .productId(req.getProductId())
                .movementType(req.getMovementType())
                .quantity(req.getQuantity())
                .unitCost(req.getUnitCost())
                .movementDate(req.getMovementDate())
                // Decrypt sensitive fields
                .reference(decryptField(req.getReference()))
                .notes(decryptField(req.getNotes()))
                .build();
    }
    
    /**
     * Decrypts sensitive fields in an UpdateStockRequest
     */
    public UpdateStockRequest decryptUpdateStockRequest(UpdateStockRequest req) {
        if (req == null) {
            return null;
        }
        
        return UpdateStockRequest.builder()
                .productId(req.getProductId())
                .newQuantity(req.getNewQuantity())
                // Decrypt sensitive fields
                .reason(decryptField(req.getReason()))
                .reference(decryptField(req.getReference()))
                .build();
    }
    
    /**
     * Helper method to encrypt a field safely
     */
    private String encryptField(String value) {
        if (value == null || value.trim().isEmpty()) {
            return value;
        }
        return encryptionSvc.encryptClientData(value);
    }
    
    /**
     * Helper method to decrypt a field safely
     */
    private String decryptField(String value) {
        if (value == null || value.trim().isEmpty()) {
            return value;
        }
        return encryptionSvc.decryptClientData(value);
    }
}

