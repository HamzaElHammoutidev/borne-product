package com.bizsecure.portal.module.business.application.service;

import com.bizsecure.portal.module.business.infrastructure.persistence.entity.BusinessSettingsEntity;
import com.bizsecure.portal.module.business.infrastructure.persistence.repository.BusinessSettingsJpaRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

/**
 * Business Settings Lookup Service
 * Provides safe, isolated lookups of business settings that won't affect parent transactions
 * 
 * Uses REQUIRES_NEW propagation to ensure database errors here don't mark
 * the parent transaction as rollback-only
 * 
 * @author BizSecure Engineering Team
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class BusinessSettingsLookupService {
    
    private final BusinessSettingsJpaRepository businessSettingsRepository;
    
    /**
     * Safely fetch business settings without affecting parent transaction
     * Returns null if settings not found or database error occurs
     * 
     * @param businessId The business ID
     * @return BusinessSettingsEntity or null
     */
    @Transactional(propagation = Propagation.REQUIRES_NEW, readOnly = true)
    public BusinessSettingsEntity findByBusinessIdSafely(UUID businessId) {
        try {
            return businessSettingsRepository.findByBusinessId(businessId).orElse(null);
        } catch (Exception e) {
            log.debug("Could not fetch business settings for {}: {}", businessId, e.getMessage());
            return null;
        }
    }
    
    /**
     * Get default VAT rate for a business
     * Returns fallback value if not found
     * 
     * @param businessId The business ID
     * @param fallbackRate Fallback rate if settings not found
     * @return VAT rate percentage
     */
    @Transactional(propagation = Propagation.REQUIRES_NEW, readOnly = true)
    public Integer getDefaultVatRate(UUID businessId, Integer fallbackRate) {
        try {
            return businessSettingsRepository.findByBusinessId(businessId)
                    .map(BusinessSettingsEntity::getDefaultVatRate)
                    .orElse(fallbackRate);
        } catch (Exception e) {
            log.debug("Could not fetch default VAT rate for {}: {}. Using fallback: {}", 
                businessId, e.getMessage(), fallbackRate);
            return fallbackRate;
        }
    }
    
    /**
     * Get quote validity days for a business
     * Returns fallback value if not found
     * 
     * @param businessId The business ID
     * @param fallbackDays Fallback days if settings not found
     * @return Quote validity days
     */
    @Transactional(propagation = Propagation.REQUIRES_NEW, readOnly = true)
    public Integer getQuoteValidityDays(UUID businessId, Integer fallbackDays) {
        try {
            return businessSettingsRepository.findByBusinessId(businessId)
                    .map(BusinessSettingsEntity::getQuoteValidityDays)
                    .orElse(fallbackDays);
        } catch (Exception e) {
            log.debug("Could not fetch quote validity days for {}: {}. Using fallback: {}", 
                businessId, e.getMessage(), fallbackDays);
            return fallbackDays;
        }
    }
    
    /**
     * Get default currency for a business
     * Returns fallback value if not found
     * 
     * @param businessId The business ID
     * @param fallbackCurrency Fallback currency if settings not found
     * @return Currency code
     */
    @Transactional(propagation = Propagation.REQUIRES_NEW, readOnly = true)
    public String getDefaultCurrency(UUID businessId, String fallbackCurrency) {
        try {
            return businessSettingsRepository.findByBusinessId(businessId)
                    .map(BusinessSettingsEntity::getDefaultCurrency)
                    .orElse(fallbackCurrency);
        } catch (Exception e) {
            log.debug("Could not fetch default currency for {}: {}. Using fallback: {}", 
                businessId, e.getMessage(), fallbackCurrency);
            return fallbackCurrency;
        }
    }
}

