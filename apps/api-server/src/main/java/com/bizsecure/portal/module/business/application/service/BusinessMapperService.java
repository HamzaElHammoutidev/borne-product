package com.bizsecure.portal.module.business.application.service;

import com.bizsecure.portal.module.business.application.dto.BusinessListResponse;
import com.bizsecure.portal.module.business.application.dto.BusinessResponse;
import com.bizsecure.portal.module.business.domain.entity.Business;
import com.bizsecure.portal.module.business.infrastructure.persistence.entity.BusinessEntity;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

/**
 * Business Mapper Service
 * Maps between entities, domain objects, and DTOs
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class BusinessMapperService {
    
    /**
     * Map Business domain entity to BusinessResponse DTO
     */
    public BusinessResponse toBusinessResponse(Business business) {
        if (business == null) {
            return null;
        }
        
        return BusinessResponse.builder()
            .id(business.getId())
            .businessName(business.getBusinessName())
            .address(business.getAddress())
            .city(business.getCity())
            .postalCode(business.getPostalCode())
            .country(business.getCountry())
            .taxId(business.getTaxId())
            .phone(business.getPhone())
            .email(business.getEmail())
            .website(business.getWebsite())
            .logo(business.getLogo())
            .ice(business.getIce())
            .rc(business.getRc())
            .cnss(business.getCnss())
            .ifField(business.getIfField())
            .patent(business.getPatent())
            .ownerId(business.getOwnerId())
            .industry(business.getIndustry())
            .companySize(business.getCompanySize())
            .fiscalYearEnd(business.getFiscalYearEnd())
            .timezone(business.getTimezone())
            .locale(business.getLocale())
            .isActive(business.getIsActive())
            .subscriptionStatus(business.getSubscriptionStatus())
            .subscriptionPlan(business.getSubscriptionPlan())
            .subscriptionExpiresAt(business.getSubscriptionExpiresAt())
            .fullAddress(business.getFullAddress())
            .hasValidICE(business.hasValidICE())
            .isSubscriptionExpired(business.isSubscriptionExpired())
            .createdAt(business.getCreatedAt())
            .updatedAt(business.getUpdatedAt())
            .build();
    }
    
    /**
     * Map BusinessEntity (JPA) to BusinessListResponse DTO
     */
    public BusinessListResponse toBusinessListResponse(BusinessEntity entity) {
        if (entity == null) {
            return null;
        }
        
        boolean isExpired = entity.getSubscriptionExpiresAt() != null && 
                           entity.getSubscriptionExpiresAt().isBefore(java.time.LocalDateTime.now());
        
        return BusinessListResponse.builder()
            .id(entity.getId())
            .businessName(entity.getBusinessName())
            .city(entity.getCity())
            .country(entity.getCountry())
            .phone(entity.getPhone())
            .email(entity.getEmail())
            .ice(entity.getIce())
            .industry(entity.getIndustry())
            .companySize(entity.getCompanySize())
            .isActive(entity.getIsActive())
            .subscriptionStatus(entity.getSubscriptionStatus())
            .subscriptionPlan(entity.getSubscriptionPlan())
            .subscriptionExpiresAt(entity.getSubscriptionExpiresAt())
            .createdAt(entity.getCreatedAt())
            .isSubscriptionExpired(isExpired)
            // Summary stats would be populated from separate queries if needed
            .totalInvoices(0L)
            .activeClients(0L)
            .build();
    }
    
    /**
     * Map Business domain entity to BusinessListResponse DTO
     */
    public BusinessListResponse toBusinessListResponse(Business business) {
        if (business == null) {
            return null;
        }
        
        return BusinessListResponse.builder()
            .id(business.getId())
            .businessName(business.getBusinessName())
            .city(business.getCity())
            .country(business.getCountry())
            .phone(business.getPhone())
            .email(business.getEmail())
            .ice(business.getIce())
            .industry(business.getIndustry())
            .companySize(business.getCompanySize())
            .isActive(business.getIsActive())
            .subscriptionStatus(business.getSubscriptionStatus())
            .subscriptionPlan(business.getSubscriptionPlan())
            .subscriptionExpiresAt(business.getSubscriptionExpiresAt())
            .createdAt(business.getCreatedAt())
            .isSubscriptionExpired(business.isSubscriptionExpired())
            .totalInvoices(0L)
            .activeClients(0L)
            .build();
    }
    
    /**
     * Map BusinessEntity to Business domain entity
     */
    public Business toDomainEntity(BusinessEntity entity) {
        if (entity == null) {
            return null;
        }
        
        Business business = new Business();
        business.setId(entity.getId());
        business.setBusinessName(entity.getBusinessName());
        business.setAddress(entity.getAddress());
        business.setCity(entity.getCity());
        business.setPostalCode(entity.getPostalCode());
        business.setCountry(entity.getCountry());
        business.setTaxId(entity.getTaxId());
        business.setPhone(entity.getPhone());
        business.setEmail(entity.getEmail());
        business.setWebsite(entity.getWebsite());
        business.setLogo(entity.getLogo());
        business.setIce(entity.getIce());
        business.setRc(entity.getRc());
        business.setCnss(entity.getCnss());
        business.setIfField(entity.getIfField());
        business.setPatent(entity.getPatent());
        business.setOwnerId(entity.getOwnerId());
        business.setIndustry(entity.getIndustry());
        business.setCompanySize(entity.getCompanySize());
        business.setFiscalYearEnd(entity.getFiscalYearEnd());
        business.setTimezone(entity.getTimezone());
        business.setLocale(entity.getLocale());
        business.setIsActive(entity.getIsActive());
        business.setSubscriptionStatus(entity.getSubscriptionStatus());
        business.setSubscriptionPlan(entity.getSubscriptionPlan());
        business.setSubscriptionExpiresAt(entity.getSubscriptionExpiresAt());
        business.setCreatedAt(entity.getCreatedAt());
        business.setUpdatedAt(entity.getUpdatedAt());
        
        return business;
    }
    
    /**
     * Map Business domain entity to BusinessEntity (JPA)
     */
    public BusinessEntity toJpaEntity(Business business) {
        if (business == null) {
            return null;
        }
        
        BusinessEntity entity = new BusinessEntity();
        entity.setId(business.getId());
        entity.setBusinessName(business.getBusinessName());
        entity.setAddress(business.getAddress());
        entity.setCity(business.getCity());
        entity.setPostalCode(business.getPostalCode());
        entity.setCountry(business.getCountry());
        entity.setTaxId(business.getTaxId());
        entity.setPhone(business.getPhone());
        entity.setEmail(business.getEmail());
        entity.setWebsite(business.getWebsite());
        entity.setLogo(business.getLogo());
        entity.setIce(business.getIce());
        entity.setRc(business.getRc());
        entity.setCnss(business.getCnss());
        entity.setIfField(business.getIfField());
        entity.setPatent(business.getPatent());
        entity.setOwnerId(business.getOwnerId());
        entity.setIndustry(business.getIndustry());
        entity.setCompanySize(business.getCompanySize());
        entity.setFiscalYearEnd(business.getFiscalYearEnd());
        entity.setTimezone(business.getTimezone());
        entity.setLocale(business.getLocale());
        entity.setIsActive(business.getIsActive());
        entity.setSubscriptionStatus(business.getSubscriptionStatus());
        entity.setSubscriptionPlan(business.getSubscriptionPlan());
        entity.setSubscriptionExpiresAt(business.getSubscriptionExpiresAt());
        entity.setCreatedAt(business.getCreatedAt());
        entity.setUpdatedAt(business.getUpdatedAt());
        
        return entity;
    }
}

