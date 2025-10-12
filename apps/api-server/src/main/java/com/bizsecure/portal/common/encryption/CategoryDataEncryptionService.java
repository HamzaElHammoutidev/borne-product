package com.bizsecure.portal.common.encryption;

import com.bizsecure.portal.module.category.application.dto.CreateCategoryRequest;
import com.bizsecure.portal.module.category.application.dto.UpdateCategoryRequest;
import com.bizsecure.portal.module.category.application.dto.CategoryResponse;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.stream.Collectors;

/**
 * Service for encrypting and decrypting category data
 * Secures sensitive category information during API transmission
 * 
 * Enterprise-grade encryption for:
 * - Category names
 * - Descriptions
 * - Category codes
 */
@Service
public class CategoryDataEncryptionService {
    
    private final EncryptionService encryptionSvc;
    
    @Autowired
    public CategoryDataEncryptionService(EncryptionService encryptionService) {
        this.encryptionSvc = encryptionService;
    }
    
    /**
     * Encrypts sensitive fields in a CategoryResponse for API transmission
     */
    public CategoryResponse encryptCategoryResponse(CategoryResponse category) {
        if (category == null) {
            return null;
        }
        
        return CategoryResponse.builder()
                .id(category.getId())
                .businessId(category.getBusinessId())
                .parentId(category.getParentId())
                .sortOrder(category.getSortOrder())
                .isActive(category.getIsActive())
                .icon(category.getIcon())
                .color(category.getColor())
                .productCount(category.getProductCount())
                .serviceCount(category.getServiceCount())
                .createdAt(category.getCreatedAt())
                .updatedAt(category.getUpdatedAt())
                // Encrypt sensitive string fields
                .name(encryptField(category.getName()))
                .description(encryptField(category.getDescription()))
                .code(encryptField(category.getCode()))
                .build();
    }
    
    /**
     * Encrypts a list of CategoryResponse objects
     */
    public List<CategoryResponse> encryptCategoryResponseList(List<CategoryResponse> categories) {
        if (categories == null || categories.isEmpty()) {
            return categories;
        }
        
        return categories.stream()
                .map(this::encryptCategoryResponse)
                .collect(Collectors.toList());
    }
    
    /**
     * Decrypts sensitive fields in a CategoryResponse received from API
     */
    public CategoryResponse decryptCategoryResponse(CategoryResponse category) {
        if (category == null) {
            return null;
        }
        
        return CategoryResponse.builder()
                .id(category.getId())
                .businessId(category.getBusinessId())
                .parentId(category.getParentId())
                .sortOrder(category.getSortOrder())
                .isActive(category.getIsActive())
                .icon(category.getIcon())
                .color(category.getColor())
                .productCount(category.getProductCount())
                .serviceCount(category.getServiceCount())
                .createdAt(category.getCreatedAt())
                .updatedAt(category.getUpdatedAt())
                // Decrypt sensitive string fields
                .name(decryptField(category.getName()))
                .description(decryptField(category.getDescription()))
                .code(decryptField(category.getCode()))
                .build();
    }
    
    /**
     * Decrypts sensitive fields in a CreateCategoryRequest
     */
    public CreateCategoryRequest decryptCreateCategoryRequest(CreateCategoryRequest req) {
        if (req == null) {
            return null;
        }
        
        return CreateCategoryRequest.builder()
                .parentId(req.getParentId())
                .sortOrder(req.getSortOrder())
                .isActive(req.getIsActive())
                .icon(req.getIcon())
                .color(req.getColor())
                // Decrypt sensitive fields
                .name(decryptField(req.getName()))
                .description(decryptField(req.getDescription()))
                .code(decryptField(req.getCode()))
                .build();
    }
    
    /**
     * Decrypts sensitive fields in an UpdateCategoryRequest
     */
    public UpdateCategoryRequest decryptUpdateCategoryRequest(UpdateCategoryRequest req) {
        if (req == null) {
            return null;
        }
        
        return UpdateCategoryRequest.builder()
                .parentId(req.getParentId())
                .sortOrder(req.getSortOrder())
                .isActive(req.getIsActive())
                .icon(req.getIcon())
                .color(req.getColor())
                // Decrypt sensitive fields
                .name(decryptField(req.getName()))
                .description(decryptField(req.getDescription()))
                .code(decryptField(req.getCode()))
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

