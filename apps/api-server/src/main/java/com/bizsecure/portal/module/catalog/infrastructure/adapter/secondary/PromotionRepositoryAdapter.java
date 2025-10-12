package com.bizsecure.portal.module.catalog.infrastructure.adapter.secondary;

import com.bizsecure.portal.module.catalog.application.port.secondary.PromotionRepositoryPort;
import com.bizsecure.portal.module.catalog.application.service.PromotionMapper;
import com.bizsecure.portal.module.catalog.domain.entity.Promotion;
import com.bizsecure.portal.module.catalog.infrastructure.persistence.entity.PromotionEntity;
import com.bizsecure.portal.module.catalog.infrastructure.persistence.repository.PromotionJpaRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import java.util.stream.Collectors;

/**
 * Promotion Repository Adapter
 * Bridges domain layer with JPA infrastructure
 */
@Component
@RequiredArgsConstructor
@Slf4j
public class PromotionRepositoryAdapter implements PromotionRepositoryPort {
    
    private final PromotionJpaRepository jpaRepository;
    private final PromotionMapper promotionMapper;
    
    @Override
    public Promotion save(Promotion promotion) {
        log.debug("Saving promotion: {}", promotion.getId());
        PromotionEntity entity = promotionMapper.toEntity(promotion);
        PromotionEntity saved = jpaRepository.save(entity);
        return promotionMapper.toDomain(saved);
    }
    
    @Override
    public Optional<Promotion> findById(UUID id) {
        log.debug("Finding promotion by ID: {}", id);
        return jpaRepository.findById(id)
            .map(promotionMapper::toDomain);
    }
    
    @Override
    public Optional<Promotion> findByIdAndBusinessId(UUID id, UUID businessId) {
        log.debug("Finding promotion by ID: {} and business: {}", id, businessId);
        return jpaRepository.findByIdAndBusinessId(id, businessId)
            .map(promotionMapper::toDomain);
    }
    
    @Override
    public List<Promotion> findByBusinessId(UUID businessId) {
        log.debug("Finding promotions by business: {}", businessId);
        return jpaRepository.findAllByBusinessId(businessId)
            .stream()
            .map(promotionMapper::toDomain)
            .collect(Collectors.toList());
    }
    
    @Override
    public Optional<Promotion> findByCodeAndBusinessId(String code, UUID businessId) {
        log.debug("Finding promotion by code: {} and business: {}", code, businessId);
        return jpaRepository.findByCodeAndBusinessId(code, businessId)
            .map(promotionMapper::toDomain);
    }
    
    @Override
    public boolean existsByCodeAndBusinessId(String code, UUID businessId) {
        log.debug("Checking if promotion code exists: {} for business: {}", code, businessId);
        return jpaRepository.existsByCodeAndBusinessId(code, businessId);
    }
    
    @Override
    public List<Promotion> findActivePromotions(UUID businessId, LocalDateTime now) {
        log.debug("Finding active promotions for business: {} at: {}", businessId, now);
        return jpaRepository.findActivePromotions(businessId, now)
            .stream()
            .map(promotionMapper::toDomain)
            .collect(Collectors.toList());
    }
    
    @Override
    public List<Promotion> findApplicablePromotions(UUID productId, UUID businessId, LocalDateTime now) {
        log.debug("Finding applicable promotions for product: {} in business: {}", productId, businessId);
        return jpaRepository.findApplicablePromotions(productId, businessId, now)
            .stream()
            .map(promotionMapper::toDomain)
            .collect(Collectors.toList());
    }
    
    @Override
    public List<Promotion> findExpiredPromotions(UUID businessId, LocalDateTime now) {
        log.debug("Finding expired promotions for business: {}", businessId);
        return jpaRepository.findExpiredPromotions(businessId, now)
            .stream()
            .map(promotionMapper::toDomain)
            .collect(Collectors.toList());
    }
    
    @Override
    public void delete(Promotion promotion) {
        log.debug("Deleting promotion: {}", promotion.getId());
        PromotionEntity entity = promotionMapper.toEntity(promotion);
        jpaRepository.delete(entity);
    }
}

