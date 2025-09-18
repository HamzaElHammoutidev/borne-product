package com.bizsecure.portal.module.business.application.port.primary;

import com.bizsecure.portal.module.business.application.dto.BusinessSettingsRequest;
import com.bizsecure.portal.module.business.domain.entity.Business;

import java.util.UUID;

public interface BusinessUseCase {
    
    /**
     * Get business settings by owner ID
     * @param ownerId the owner user ID
     * @return the business settings
     */
    Business getBusinessSettings(UUID ownerId);
    
    /**
     * Update business settings
     * @param ownerId the owner user ID
     * @param request the business settings request
     * @return the updated business
     */
    Business updateBusinessSettings(UUID ownerId, BusinessSettingsRequest request);
}
