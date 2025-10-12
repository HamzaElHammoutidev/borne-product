package com.bizsecure.portal.common.encryption;

import com.bizsecure.portal.module.product.application.dto.CreateProductRequest;
import com.bizsecure.portal.module.product.application.dto.ProductResponse;
import com.bizsecure.portal.module.product.application.dto.UpdateProductRequest;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.stream.Collectors;

/**
 * Service for encrypting and decrypting product data
 * Mirrors the ClientDataEncryptionService implementation
 */
@Service
public class ProductDataEncryptionService {
    
    private final EncryptionService encryptionService;
    
    @Autowired
    public ProductDataEncryptionService(EncryptionService encryptionService) {
        this.encryptionService = encryptionService;
    }
    
    /**
     * Encrypts sensitive fields in a ProductResponse for API transmission
     */
    public ProductResponse encryptProductResponse(ProductResponse product) {
        if (product == null) {
            return null;
        }
        
        ProductResponse encryptedProduct = ProductResponse.builder()
                .id(product.getId())
                .businessId(product.getBusinessId())
                .createdAt(product.getCreatedAt())
                .updatedAt(product.getUpdatedAt())
                .type(product.getType())
                .isActive(product.getIsActive())
                .categoryId(product.getCategoryId())
                // Numeric fields - no encryption needed
                .unitPrice(product.getUnitPrice())
                .vatRate(product.getVatRate())
                .costPrice(product.getCostPrice())
                .stockQuantity(product.getStockQuantity())
                .stockAlertThreshold(product.getStockAlertThreshold())
                .profitMargin(product.getProfitMargin())
                .profitMarginPercentage(product.getProfitMarginPercentage())
                // Encrypt sensitive string fields
                .name(encryptionService.encryptClientData(product.getName()))
                .code(product.getCode() != null ? 
                      encryptionService.encryptClientData(product.getCode()) : null)
                .description(product.getDescription() != null ? 
                      encryptionService.encryptClientData(product.getDescription()) : null)
                .unit(product.getUnit() != null ? 
                      encryptionService.encryptClientData(product.getUnit()) : null)
                .build();
        
        return encryptedProduct;
    }
    
    /**
     * Encrypts a list of ProductResponse objects
     */
    public List<ProductResponse> encryptProductResponseList(List<ProductResponse> products) {
        if (products == null) {
            return null;
        }
        return products.stream()
                .map(this::encryptProductResponse)
                .collect(Collectors.toList());
    }
    
    /**
     * Decrypts sensitive fields in a CreateProductRequest from client
     */
    public CreateProductRequest decryptCreateProductRequest(CreateProductRequest request) {
        if (request == null) {
            return null;
        }
        
        CreateProductRequest decryptedRequest = new CreateProductRequest();
        
        // Decrypt string fields
        decryptedRequest.setName(encryptionService.decryptClientData(request.getName()));
        decryptedRequest.setCode(request.getCode() != null ? 
                encryptionService.decryptClientData(request.getCode()) : null);
        decryptedRequest.setDescription(request.getDescription() != null ? 
                encryptionService.decryptClientData(request.getDescription()) : null);
        decryptedRequest.setUnit(request.getUnit() != null ? 
                encryptionService.decryptClientData(request.getUnit()) : null);
        
        // Copy non-encrypted fields
        decryptedRequest.setType(request.getType());
        decryptedRequest.setUnitPrice(request.getUnitPrice());
        decryptedRequest.setVatRate(request.getVatRate());
        decryptedRequest.setCostPrice(request.getCostPrice());
        decryptedRequest.setStockQuantity(request.getStockQuantity());
        decryptedRequest.setStockAlertThreshold(request.getStockAlertThreshold());
        decryptedRequest.setCategoryId(request.getCategoryId());
        decryptedRequest.setIsActive(request.getIsActive());
        
        return decryptedRequest;
    }
    
    /**
     * Decrypts sensitive fields in an UpdateProductRequest from client
     */
    public UpdateProductRequest decryptUpdateProductRequest(UpdateProductRequest request) {
        if (request == null) {
            return null;
        }
        
        UpdateProductRequest decryptedRequest = new UpdateProductRequest();
        
        // Decrypt string fields (only if not null)
        if (request.getName() != null) {
            decryptedRequest.setName(encryptionService.decryptClientData(request.getName()));
        }
        if (request.getCode() != null) {
            decryptedRequest.setCode(encryptionService.decryptClientData(request.getCode()));
        }
        if (request.getDescription() != null) {
            decryptedRequest.setDescription(encryptionService.decryptClientData(request.getDescription()));
        }
        if (request.getUnit() != null) {
            decryptedRequest.setUnit(encryptionService.decryptClientData(request.getUnit()));
        }
        
        // Copy non-encrypted fields
        decryptedRequest.setType(request.getType());
        decryptedRequest.setUnitPrice(request.getUnitPrice());
        decryptedRequest.setVatRate(request.getVatRate());
        decryptedRequest.setCostPrice(request.getCostPrice());
        decryptedRequest.setStockQuantity(request.getStockQuantity());
        decryptedRequest.setStockAlertThreshold(request.getStockAlertThreshold());
        decryptedRequest.setCategoryId(request.getCategoryId());
        decryptedRequest.setIsActive(request.getIsActive());
        
        return decryptedRequest;
    }
    
    /**
     * Encrypts individual sensitive field
     */
    public String encryptField(String field) {
        if (field == null) {
            return null;
        }
        return encryptionService.encryptClientData(field);
    }
    
    /**
     * Decrypts individual sensitive field
     */
    public String decryptField(String encryptedField) {
        if (encryptedField == null) {
            return null;
        }
        return encryptionService.decryptClientData(encryptedField);
    }
}

