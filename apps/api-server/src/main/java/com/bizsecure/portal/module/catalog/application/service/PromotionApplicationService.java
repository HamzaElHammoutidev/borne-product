package com.bizsecure.portal.module.catalog.application.service;

import com.bizsecure.portal.common.events.DomainEventPublisher;
import com.bizsecure.portal.common.error.DuplicateResourceException;
import com.bizsecure.portal.common.error.ResourceNotFoundException;
import com.bizsecure.portal.module.catalog.application.dto.CreatePromotionRequest;
import com.bizsecure.portal.module.catalog.application.dto.PromotionResponse;
import com.bizsecure.portal.module.catalog.application.port.primary.PromotionUseCase;
import com.bizsecure.portal.module.catalog.application.port.secondary.PromotionRepositoryPort;
import com.bizsecure.portal.module.catalog.domain.entity.Promotion;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

/**
 * Promotion Application Service
 * Implements promotion use cases with enterprise patterns
 */
@Service
@Transactional
@RequiredArgsConstructor
@Slf4j
public class PromotionApplicationService implements PromotionUseCase {
    
    private final PromotionRepositoryPort promotionRepository;
    private final PromotionMapper promotionMapper;
    private final DomainEventPublisher eventPublisher;
    
    @Override
    public PromotionResponse createPromotion(CreatePromotionRequest request, UUID userId) {
        log.info("Creating promotion: {} for business: {}", request.getName(), request.getBusinessId());
        
        // Validate code uniqueness if provided
        if (request.getCode() != null && !request.getCode().trim().isEmpty()) {
            if (promotionRepository.existsByCodeAndBusinessId(request.getCode(), request.getBusinessId())) {
                throw new DuplicateResourceException("Promotion", "code", request.getCode());
            }
        }
        
        // Create domain entity
        Promotion promotion = promotionMapper.toDomain(request);
        promotion.setCreatedBy(userId);
        promotion.setUpdatedBy(userId);
        
        // Save promotion
        Promotion savedPromotion = promotionRepository.save(promotion);
        
        log.info("Promotion created successfully: {}", savedPromotion.getId());
        return promotionMapper.toResponse(savedPromotion);
    }
    
    @Override
    @Transactional(readOnly = true)
    public PromotionResponse getPromotionById(UUID promotionId, UUID businessId) {
        log.debug("Fetching promotion: {} for business: {}", promotionId, businessId);
        
        Promotion promotion = promotionRepository.findByIdAndBusinessId(promotionId, businessId)
            .orElseThrow(() -> new ResourceNotFoundException("Promotion", promotionId.toString()));
        
        return promotionMapper.toResponse(promotion);
    }
    
    @Override
    @Transactional(readOnly = true)
    public PromotionResponse getPromotionByCode(String code, UUID businessId) {
        log.debug("Fetching promotion by code: {} for business: {}", code, businessId);
        
        Promotion promotion = promotionRepository.findByCodeAndBusinessId(code, businessId)
            .orElseThrow(() -> new ResourceNotFoundException("Promotion", code));
        
        return promotionMapper.toResponse(promotion);
    }
    
    @Override
    @Transactional(readOnly = true)
    public List<PromotionResponse> listPromotions(UUID businessId) {
        log.debug("Listing promotions for business: {}", businessId);
        
        List<Promotion> promotions = promotionRepository.findByBusinessId(businessId);
        return promotions.stream()
            .map(promotionMapper::toResponse)
            .collect(Collectors.toList());
    }
    
    @Override
    @Transactional(readOnly = true)
    public List<PromotionResponse> listActivePromotions(UUID businessId) {
        log.debug("Listing active promotions for business: {}", businessId);
        
        List<Promotion> promotions = promotionRepository.findActivePromotions(
            businessId, LocalDateTime.now());
        
        return promotions.stream()
            .map(promotionMapper::toResponse)
            .collect(Collectors.toList());
    }
    
    @Override
    @Transactional(readOnly = true)
    public List<PromotionResponse> getApplicablePromotions(UUID productId, UUID businessId) {
        log.debug("Finding applicable promotions for product: {} in business: {}", 
                productId, businessId);
        
        List<Promotion> promotions = promotionRepository.findApplicablePromotions(
            productId, businessId, LocalDateTime.now());
        
        return promotions.stream()
            .map(promotionMapper::toResponse)
            .collect(Collectors.toList());
    }
    
    @Override
    public void activatePromotion(UUID promotionId, UUID businessId) {
        log.info("Activating promotion: {}", promotionId);
        
        Promotion promotion = promotionRepository.findByIdAndBusinessId(promotionId, businessId)
            .orElseThrow(() -> new ResourceNotFoundException("Promotion", promotionId.toString()));
        
        promotion.activate();
        promotionRepository.save(promotion);
    }
    
    @Override
    public void deactivatePromotion(UUID promotionId, UUID businessId) {
        log.info("Deactivating promotion: {}", promotionId);
        
        Promotion promotion = promotionRepository.findByIdAndBusinessId(promotionId, businessId)
            .orElseThrow(() -> new ResourceNotFoundException("Promotion", promotionId.toString()));
        
        promotion.deactivate();
        promotionRepository.save(promotion);
    }
    
    @Override
    public void deletePromotion(UUID promotionId, UUID businessId, UUID userId) {
        log.info("Deleting promotion: {}", promotionId);
        
        Promotion promotion = promotionRepository.findByIdAndBusinessId(promotionId, businessId)
            .orElseThrow(() -> new ResourceNotFoundException("Promotion", promotionId.toString()));
        
        promotion.deactivate();
        promotion.setUpdatedBy(userId);
        promotionRepository.save(promotion);
        
        log.info("Promotion soft-deleted successfully: {}", promotionId);
    }
    
    @Override
    public int deactivateExpiredPromotions(UUID businessId) {
        log.info("Deactivating expired promotions for business: {}", businessId);
        
        List<Promotion> expiredPromotions = promotionRepository.findExpiredPromotions(
            businessId, LocalDateTime.now());
        
        int count = 0;
        for (Promotion promotion : expiredPromotions) {
            promotion.deactivate();
            promotionRepository.save(promotion);
            count++;
        }
        
        log.info("Deactivated {} expired promotions", count);
        return count;
    }
}

