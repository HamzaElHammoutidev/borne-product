package com.bizsecure.portal.module.business.application.service;

import com.bizsecure.portal.module.business.application.dto.*;
import com.bizsecure.portal.module.business.application.port.primary.BusinessUseCase;
import com.bizsecure.portal.module.business.application.port.secondary.BusinessRepositoryPort;
import com.bizsecure.portal.module.business.domain.entity.Business;
import com.bizsecure.portal.module.business.infrastructure.persistence.entity.BusinessEntity;
import com.bizsecure.portal.module.business.infrastructure.persistence.repository.BusinessJpaRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

/**
 * Enterprise-grade Business Application Service
 * Implements all business operations with comprehensive error handling and validation
 */
@Service
@Transactional
@RequiredArgsConstructor
@Slf4j
public class BusinessApplicationService implements BusinessUseCase {
    
    private final BusinessRepositoryPort businessRepository;
    private final BusinessJpaRepository businessJpaRepository;
    private final BusinessValidationService validationService;
    private final BusinessMapperService mapperService;
    
    @Override
    public BusinessResponse createBusiness(CreateBusinessRequest request) {
        log.info("Creating business: {}", request.getBusinessName());
        
        // Validate request
        List<String> validationErrors = validationService.validateCreateRequest(request);
        if (!validationErrors.isEmpty()) {
            String errorMsg = String.join(", ", validationErrors);
            log.error("Validation failed for create business: {}", errorMsg);
            throw new IllegalArgumentException("Validation failed: " + errorMsg);
        }
        
        // Create business domain entity
        Business business = new Business(
            request.getBusinessName(),
            request.getAddress(),
            request.getOwnerId()
        );
        
        // Update complete profile
        business.updateCompleteProfile(
            request.getBusinessName(),
            request.getAddress(),
            request.getCity(),
            request.getPostalCode(),
            request.getCountry(),
            request.getTaxId(),
            request.getPhone(),
            request.getEmail(),
            request.getWebsite(),
            request.getLogo(),
            request.getIce(),
            request.getRc(),
            request.getCnss(),
            request.getIfField(),
            request.getPatent(),
            request.getIndustry(),
            request.getCompanySize(),
            request.getFiscalYearEnd()
        );
        
        // Set additional fields
        if (request.getTimezone() != null) {
            business.setTimezone(request.getTimezone());
        }
        if (request.getLocale() != null) {
            business.setLocale(request.getLocale());
        }
        
        // Save business
        Business savedBusiness = businessRepository.save(business);
        log.info("Business created successfully with ID: {}", savedBusiness.getId());
        
        return mapperService.toBusinessResponse(savedBusiness);
    }
    
    @Override
    @Transactional(readOnly = true)
    public BusinessResponse getBusinessById(UUID id) {
        log.info("Getting business by ID: {}", id);
        
        Business business = businessRepository.findById(id)
            .orElseThrow(() -> new IllegalArgumentException("Business not found with ID: " + id));
        
        return mapperService.toBusinessResponse(business);
    }
    
    @Override
    @Transactional(readOnly = true)
    public Business getBusinessSettings(UUID ownerId) {
        log.info("Getting business settings for owner: {}", ownerId);
        
        return businessRepository.findByOwnerId(ownerId)
            .orElseThrow(() -> new IllegalArgumentException("Business not found for this user"));
    }
    
    @Override
    @Transactional(readOnly = true)
    public BusinessResponse getBusinessByOwnerId(UUID ownerId) {
        log.info("Getting business by owner ID: {}", ownerId);
        
        Business business = businessRepository.findByOwnerId(ownerId)
            .orElseThrow(() -> new IllegalArgumentException("Business not found for this user"));
        
        return mapperService.toBusinessResponse(business);
    }
    
    @Override
    public BusinessResponse updateBusiness(UUID id, UpdateBusinessRequest request) {
        log.info("Updating business with ID: {}", id);
        
        // Validate request
        List<String> validationErrors = validationService.validateUpdateRequest(id, request);
        if (!validationErrors.isEmpty()) {
            String errorMsg = String.join(", ", validationErrors);
            log.error("Validation failed for update business: {}", errorMsg);
            throw new IllegalArgumentException("Validation failed: " + errorMsg);
        }
        
        // Find existing business
        Business business = businessRepository.findById(id)
            .orElseThrow(() -> new IllegalArgumentException("Business not found with ID: " + id));
        
        // Update business
        business.updateCompleteProfile(
            request.getBusinessName(),
            request.getAddress(),
            request.getCity(),
            request.getPostalCode(),
            request.getCountry(),
            request.getTaxId(),
            request.getPhone(),
            request.getEmail(),
            request.getWebsite(),
            request.getLogo(),
            request.getIce(),
            request.getRc(),
            request.getCnss(),
            request.getIfField(),
            request.getPatent(),
            request.getIndustry(),
            request.getCompanySize(),
            request.getFiscalYearEnd()
        );
        
        // Update additional fields
        if (request.getTimezone() != null) {
            business.setTimezone(request.getTimezone());
        }
        if (request.getLocale() != null) {
            business.setLocale(request.getLocale());
        }
        
        // Save business
        Business updatedBusiness = businessRepository.save(business);
        log.info("Business updated successfully with ID: {}", id);
        
        return mapperService.toBusinessResponse(updatedBusiness);
    }
    
    @Override
    public Business updateBusinessSettings(UUID ownerId, BusinessSettingsRequest request) {
        log.info("Updating business settings for owner: {}", ownerId);
        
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
        log.info("Business settings updated successfully for owner: {}", ownerId);
        
        return savedBusiness;
    }
    
    @Override
    public BusinessResponse updateSubscription(UUID id, UpdateSubscriptionRequest request) {
        log.info("Updating subscription for business ID: {}", id);
        
        Business business = businessRepository.findById(id)
            .orElseThrow(() -> new IllegalArgumentException("Business not found with ID: " + id));
        
        business.updateSubscription(
            request.getSubscriptionStatus(),
            request.getSubscriptionPlan(),
            request.getExpiresAt()
        );
        
        Business updatedBusiness = businessRepository.save(business);
        log.info("Subscription updated successfully for business ID: {}", id);
        
        return mapperService.toBusinessResponse(updatedBusiness);
    }
    
    @Override
    public BusinessResponse activateBusiness(UUID id) {
        log.info("Activating business with ID: {}", id);
        
        Business business = businessRepository.findById(id)
            .orElseThrow(() -> new IllegalArgumentException("Business not found with ID: " + id));
        
        business.activate();
        Business activatedBusiness = businessRepository.save(business);
        
        log.info("Business activated successfully: {}", id);
        return mapperService.toBusinessResponse(activatedBusiness);
    }
    
    @Override
    public BusinessResponse deactivateBusiness(UUID id) {
        log.info("Deactivating business with ID: {}", id);
        
        Business business = businessRepository.findById(id)
            .orElseThrow(() -> new IllegalArgumentException("Business not found with ID: " + id));
        
        business.deactivate();
        Business deactivatedBusiness = businessRepository.save(business);
        
        log.info("Business deactivated successfully: {}", id);
        return mapperService.toBusinessResponse(deactivatedBusiness);
    }
    
    @Override
    public void deleteBusiness(UUID id) {
        log.info("Deleting business with ID: {}", id);
        
        if (!businessRepository.existsById(id)) {
            throw new IllegalArgumentException("Business not found with ID: " + id);
        }
        
        businessRepository.deleteById(id);
        log.info("Business deleted successfully: {}", id);
    }
    
    @Override
    @Transactional(readOnly = true)
    public Page<BusinessListResponse> getAllBusinesses(int page, int size, String sortBy, String sortDirection) {
        log.info("Getting all businesses - page: {}, size: {}, sortBy: {}", page, size, sortBy);
        
        Sort.Direction direction = sortDirection.equalsIgnoreCase("DESC") ? Sort.Direction.DESC : Sort.Direction.ASC;
        Pageable pageable = PageRequest.of(page, size, Sort.by(direction, sortBy));
        
        Page<BusinessEntity> businessPage = businessJpaRepository.findAll(pageable);
        
        return businessPage.map(mapperService::toBusinessListResponse);
    }
    
    @Override
    @Transactional(readOnly = true)
    public Page<BusinessListResponse> searchBusinesses(BusinessSearchRequest searchRequest) {
        log.info("Searching businesses with criteria: {}", searchRequest);
        
        Sort.Direction direction = searchRequest.getSortDirection().equalsIgnoreCase("DESC") 
            ? Sort.Direction.DESC : Sort.Direction.ASC;
        Pageable pageable = PageRequest.of(
            searchRequest.getPage(), 
            searchRequest.getSize(), 
            Sort.by(direction, searchRequest.getSortBy())
        );
        
        Page<BusinessEntity> businessPage = businessJpaRepository.advancedSearch(
            searchRequest.getSearchTerm(),
            searchRequest.getIndustry(),
            searchRequest.getCountry(),
            searchRequest.getIsActive(),
            searchRequest.getSubscriptionStatus(),
            pageable
        );
        
        return businessPage.map(mapperService::toBusinessListResponse);
    }
    
    @Override
    @Transactional(readOnly = true)
    public BusinessStatsResponse getBusinessStatistics(UUID businessId) {
        log.info("Getting statistics for business ID: {}", businessId);
        
        Business business = businessRepository.findById(businessId)
            .orElseThrow(() -> new IllegalArgumentException("Business not found with ID: " + businessId));
        
        // Build statistics (this would normally query invoices, clients, etc.)
        BusinessStatsResponse stats = BusinessStatsResponse.builder()
            .businessId(businessId)
            .businessName(business.getBusinessName())
            .totalInvoices(0L)
            .draftInvoices(0L)
            .sentInvoices(0L)
            .paidInvoices(0L)
            .overdueInvoices(0L)
            .totalInvoiced(java.math.BigDecimal.ZERO)
            .totalPaid(java.math.BigDecimal.ZERO)
            .outstandingAmount(java.math.BigDecimal.ZERO)
            .overdueAmount(java.math.BigDecimal.ZERO)
            .activeClients(0L)
            .activeProducts(0L)
            .lowStockProducts(0L)
            .totalQuotes(0L)
            .currentMonthRevenue(java.math.BigDecimal.ZERO)
            .previousMonthRevenue(java.math.BigDecimal.ZERO)
            .revenueGrowthPercentage(0.0)
            .averageInvoiceValue(0.0)
            .averagePaymentDays(0)
            .clientRetentionRate(0.0)
            .build();
        
        log.info("Business statistics retrieved for: {}", businessId);
        return stats;
    }
    
    @Override
    @Transactional(readOnly = true)
    public List<BusinessListResponse> getActiveBusinesses() {
        log.info("Getting all active businesses");
        
        List<BusinessEntity> activeBusinesses = businessJpaRepository.findByIsActiveTrue();
        
        return activeBusinesses.stream()
            .map(mapperService::toBusinessListResponse)
            .collect(Collectors.toList());
    }
}
