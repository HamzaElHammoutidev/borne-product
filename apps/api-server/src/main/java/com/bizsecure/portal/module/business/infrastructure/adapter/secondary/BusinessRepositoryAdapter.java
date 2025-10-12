package com.bizsecure.portal.module.business.infrastructure.adapter.secondary;

import com.bizsecure.portal.module.business.application.port.secondary.BusinessRepositoryPort;
import com.bizsecure.portal.module.business.domain.entity.Business;
import com.bizsecure.portal.module.business.infrastructure.persistence.entity.BusinessEntity;
import com.bizsecure.portal.module.business.infrastructure.persistence.repository.BusinessJpaRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.util.Optional;
import java.util.UUID;

@Component
@RequiredArgsConstructor
public class BusinessRepositoryAdapter implements BusinessRepositoryPort {
    
    private final BusinessJpaRepository businessJpaRepository;
    
    @Override
    public Business save(Business business) {
        BusinessEntity entity = toEntity(business);
        BusinessEntity savedEntity = businessJpaRepository.save(entity);
        return toDomain(savedEntity);
    }
    
    @Override
    public Optional<Business> findById(UUID id) {
        return businessJpaRepository.findById(id)
                .map(this::toDomain);
    }
    
    @Override
    public Optional<Business> findByOwnerId(UUID ownerId) {
        return businessJpaRepository.findByOwnerId(ownerId)
                .map(this::toDomain);
    }
    
    @Override
    public boolean existsById(UUID id) {
        return businessJpaRepository.existsById(id);
    }
    
    @Override
    public void deleteById(UUID id) {
        businessJpaRepository.deleteById(id);
    }
    
    @Override
    public void deleteAll() {
        businessJpaRepository.deleteAll();
    }
    
    private BusinessEntity toEntity(Business business) {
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
    
    private Business toDomain(BusinessEntity entity) {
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
}
