package com.bizsecure.portal.module.business.infrastructure.adapter.secondary;

import com.bizsecure.portal.module.business.application.port.secondary.BusinessRepositoryPort;
import com.bizsecure.portal.module.business.domain.entity.Business;
import com.bizsecure.portal.module.business.infrastructure.persistence.entity.BusinessEntity;
import com.bizsecure.portal.module.business.infrastructure.persistence.repository.BusinessJpaRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;

import java.util.Optional;
import java.util.UUID;

@Component
public class BusinessRepositoryAdapter implements BusinessRepositoryPort {
    
    private final BusinessJpaRepository businessJpaRepository;
    
    @Autowired
    public BusinessRepositoryAdapter(BusinessJpaRepository businessJpaRepository) {
        this.businessJpaRepository = businessJpaRepository;
    }
    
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
        entity.setTaxId(business.getTaxId());
        entity.setPhone(business.getPhone());
        entity.setEmail(business.getEmail());
        entity.setWebsite(business.getWebsite());
        entity.setLogo(business.getLogo());
        entity.setOwnerId(business.getOwnerId());
        entity.setCreatedAt(business.getCreatedAt());
        entity.setUpdatedAt(business.getUpdatedAt());
        return entity;
    }
    
    private Business toDomain(BusinessEntity entity) {
        Business business = new Business();
        business.setId(entity.getId());
        business.setBusinessName(entity.getBusinessName());
        business.setAddress(entity.getAddress());
        business.setTaxId(entity.getTaxId());
        business.setPhone(entity.getPhone());
        business.setEmail(entity.getEmail());
        business.setWebsite(entity.getWebsite());
        business.setLogo(entity.getLogo());
        business.setOwnerId(entity.getOwnerId());
        business.setCreatedAt(entity.getCreatedAt());
        business.setUpdatedAt(entity.getUpdatedAt());
        return business;
    }
}
