package com.bizsecure.portal.module.business.application.service;

import com.bizsecure.portal.module.business.application.dto.BusinessSettingsRequest;
import com.bizsecure.portal.module.business.application.port.primary.BusinessUseCase;
import com.bizsecure.portal.module.business.application.port.secondary.BusinessRepositoryPort;
import com.bizsecure.portal.module.business.domain.entity.Business;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Service
@Transactional
public class BusinessApplicationService implements BusinessUseCase {
    
    private static final Logger logger = LoggerFactory.getLogger(BusinessApplicationService.class);
    
    private final BusinessRepositoryPort businessRepository;
    
    @Autowired
    public BusinessApplicationService(BusinessRepositoryPort businessRepository) {
        this.businessRepository = businessRepository;
    }
    
    @Override
    @Transactional(readOnly = true)
    public Business getBusinessSettings(UUID ownerId) {
        logger.info("Getting business settings for owner: {}", ownerId);
        
        return businessRepository.findByOwnerId(ownerId)
                .orElseThrow(() -> new IllegalArgumentException("Business not found for this user"));
    }
    
    @Override
    public Business updateBusinessSettings(UUID ownerId, BusinessSettingsRequest request) {
        logger.info("Updating business settings for owner: {}", ownerId);
        
        Business business = businessRepository.findByOwnerId(ownerId)
                .orElseThrow(() -> new IllegalArgumentException("Business not found for this user"));
        
        business.updateBusinessInfo(
            request.getBusinessName(),
            request.getAddress(),
            request.getTaxId(),
            request.getPhone(),
            request.getEmail(),
            request.getWebsite(),
            request.getLogo()
        );
        
        Business savedBusiness = businessRepository.save(business);
        logger.info("Business settings updated successfully for owner: {}", ownerId);
        
        return savedBusiness;
    }
}
