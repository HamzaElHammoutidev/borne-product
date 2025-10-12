package com.bizsecure.portal.module.business.application.port.primary;

import com.bizsecure.portal.module.business.application.dto.*;
import com.bizsecure.portal.module.business.domain.entity.Business;
import org.springframework.data.domain.Page;

import java.util.List;
import java.util.UUID;

/**
 * Business Use Case Interface
 * Defines all business operations
 */
public interface BusinessUseCase {
    
    /**
     * Create a new business
     */
    BusinessResponse createBusiness(CreateBusinessRequest request);
    
    /**
     * Get business by ID
     */
    BusinessResponse getBusinessById(UUID id);
    
    /**
     * Get business settings by owner ID
     */
    Business getBusinessSettings(UUID ownerId);
    
    /**
     * Get business response by owner ID
     */
    BusinessResponse getBusinessByOwnerId(UUID ownerId);
    
    /**
     * Update business
     */
    BusinessResponse updateBusiness(UUID id, UpdateBusinessRequest request);
    
    /**
     * Update business settings
     */
    Business updateBusinessSettings(UUID ownerId, BusinessSettingsRequest request);
    
    /**
     * Update subscription
     */
    BusinessResponse updateSubscription(UUID id, UpdateSubscriptionRequest request);
    
    /**
     * Activate business
     */
    BusinessResponse activateBusiness(UUID id);
    
    /**
     * Deactivate business
     */
    BusinessResponse deactivateBusiness(UUID id);
    
    /**
     * Delete business
     */
    void deleteBusiness(UUID id);
    
    /**
     * Get all businesses
     */
    Page<BusinessListResponse> getAllBusinesses(int page, int size, String sortBy, String sortDirection);
    
    /**
     * Search businesses
     */
    Page<BusinessListResponse> searchBusinesses(BusinessSearchRequest searchRequest);
    
    /**
     * Get business statistics
     */
    BusinessStatsResponse getBusinessStatistics(UUID businessId);
    
    /**
     * Get all active businesses
     */
    List<BusinessListResponse> getActiveBusinesses();
}
