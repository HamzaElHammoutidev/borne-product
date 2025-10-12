package com.bizsecure.portal.service;

import com.bizsecure.portal.dto.GenerateNumberRequest;
import com.bizsecure.portal.dto.GenerateNumberResponse;
import com.bizsecure.portal.dto.NumberingSequenceDto;
import com.bizsecure.portal.entity.NumberingSequence;
import com.bizsecure.portal.security.NumberingSecurityService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

/**
 * Secure wrapper for NumberingService that enforces role-based access control.
 * All numbering operations go through this service to ensure proper authorization.
 * 
 * @author BizSecure Portal Team
 * @version 1.0
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class SecureNumberingService {

    private final NumberingService numberingService;
    private final NumberingSecurityService securityService;

    /**
     * Generate the next number with security validation
     */
    @Transactional
    public String generateNextNumber(UUID businessId, NumberingSequence.SequenceType sequenceType, 
                                   String prefix, UUID userId) {
        // Validate permissions
        securityService.validatePermission(NumberingSecurityService.NumberingPermission.GENERATE_NUMBERS);
        securityService.validateBusinessAccess(businessId);
        
        log.info("User {} generating number for business {} sequence {}", userId, businessId, sequenceType);
        
        return numberingService.generateNextNumber(businessId, sequenceType, prefix, userId);
    }

    /**
     * Reserve a number with security validation
     */
    @Transactional
    public String reserveNumber(UUID businessId, NumberingSequence.SequenceType sequenceType, 
                              String prefix, UUID userId) {
        // Validate permissions
        securityService.validatePermission(NumberingSecurityService.NumberingPermission.RESERVE_NUMBERS);
        securityService.validateBusinessAccess(businessId);
        
        log.info("User {} reserving number for business {} sequence {}", userId, businessId, sequenceType);
        
        return numberingService.reserveNumber(businessId, sequenceType, prefix, userId);
    }

    /**
     * Confirm a reserved number with security validation
     */
    @Transactional
    public void confirmReservedNumber(UUID businessId, String reservedNumber, UUID userId) {
        // Validate permissions
        securityService.validatePermission(NumberingSecurityService.NumberingPermission.CONFIRM_NUMBERS);
        securityService.validateBusinessAccess(businessId);
        
        log.info("User {} confirming reserved number {} for business {}", userId, reservedNumber, businessId);
        
        numberingService.confirmReservedNumber(businessId, reservedNumber, userId);
    }

    /**
     * Cancel a reserved number with security validation
     */
    @Transactional
    public void cancelReservedNumber(UUID businessId, String reservedNumber, UUID userId, String reason) {
        // Validate permissions
        securityService.validatePermission(NumberingSecurityService.NumberingPermission.CANCEL_NUMBERS);
        securityService.validateBusinessAccess(businessId);
        
        log.info("User {} cancelling reserved number {} for business {} reason: {}", 
                userId, reservedNumber, businessId, reason);
        
        numberingService.cancelReservedNumber(businessId, reservedNumber, userId, reason);
    }

    /**
     * Preview next number with security validation
     */
    @Transactional(readOnly = true)
    public String previewNextNumber(UUID businessId, NumberingSequence.SequenceType sequenceType, String prefix) {
        // Validate permissions
        securityService.validatePermission(NumberingSecurityService.NumberingPermission.VIEW_SEQUENCES);
        securityService.validateBusinessAccess(businessId);
        
        log.debug("User previewing next number for business {} sequence {}", businessId, sequenceType);
        
        return numberingService.previewNextNumber(businessId, sequenceType, prefix);
    }

    /**
     * Get sequence statistics with security validation
     */
    @Transactional(readOnly = true)
    public NumberingService.NumberingStats getSequenceStats(UUID businessId, NumberingSequence.SequenceType sequenceType, String prefix) {
        // Validate permissions
        securityService.validatePermission(NumberingSecurityService.NumberingPermission.VIEW_SEQUENCES);
        securityService.validateBusinessAccess(businessId);
        
        log.debug("User getting sequence stats for business {} sequence {}", businessId, sequenceType);
        
        return numberingService.getSequenceStats(businessId, sequenceType, prefix);
    }

    /**
     * Get all numbering sequences with security validation
     */
    @Transactional(readOnly = true)
    public List<NumberingSequenceDto> getNumberingSequences(UUID businessId) {
        // Validate permissions
        securityService.validatePermission(NumberingSecurityService.NumberingPermission.VIEW_SEQUENCES);
        securityService.validateBusinessAccess(businessId);
        
        log.debug("User getting numbering sequences for business {}", businessId);
        
        return numberingService.getNumberingSequences(businessId);
    }

    /**
     * Get a specific numbering sequence with security validation
     */
    @Transactional(readOnly = true)
    public Optional<NumberingSequenceDto> getNumberingSequence(UUID businessId, NumberingSequence.SequenceType sequenceType) {
        // Validate permissions
        securityService.validatePermission(NumberingSecurityService.NumberingPermission.VIEW_SEQUENCES);
        securityService.validateBusinessAccess(businessId);
        
        log.debug("User getting numbering sequence for business {} type {}", businessId, sequenceType);
        
        return numberingService.getNumberingSequence(businessId, sequenceType);
    }

    /**
     * Save a numbering sequence with security validation
     */
    @Transactional
    public NumberingSequenceDto saveNumberingSequence(NumberingSequenceDto dto) {
        // Validate permissions
        if (dto.getId() == null) {
            securityService.validatePermission(NumberingSecurityService.NumberingPermission.CREATE_SEQUENCES);
        } else {
            securityService.validatePermission(NumberingSecurityService.NumberingPermission.UPDATE_SEQUENCES);
        }
        
        securityService.validateBusinessAccess(dto.getBusinessId());
        
        log.info("User saving numbering sequence for business {} type {}", 
                dto.getBusinessId(), dto.getSequenceType());
        
        return numberingService.saveNumberingSequence(dto);
    }

    /**
     * Generate next number using request DTO with security validation
     */
    @Transactional
    public GenerateNumberResponse generateNextNumber(GenerateNumberRequest request) {
        // Validate permissions
        securityService.validatePermission(NumberingSecurityService.NumberingPermission.GENERATE_NUMBERS);
        securityService.validateBusinessAccess(request.getBusinessId());
        
        log.info("User generating number via request for business {} type {}", 
                request.getBusinessId(), request.getSequenceType());
        
        return numberingService.generateNextNumber(request);
    }

    /**
     * Reset a numbering sequence with security validation
     */
    @Transactional
    public NumberingSequenceDto resetNumberingSequence(UUID businessId, NumberingSequence.SequenceType sequenceType) {
        // Validate permissions
        securityService.validatePermission(NumberingSecurityService.NumberingPermission.RESET_SEQUENCES);
        securityService.validateBusinessAccess(businessId);
        
        log.info("User resetting numbering sequence for business {} type {}", businessId, sequenceType);
        
        return numberingService.resetNumberingSequence(businessId, sequenceType);
    }

    /**
     * Delete a numbering sequence with security validation
     */
    @Transactional
    public void deleteNumberingSequence(UUID businessId, NumberingSequence.SequenceType sequenceType) {
        // Validate permissions
        securityService.validatePermission(NumberingSecurityService.NumberingPermission.DELETE_SEQUENCES);
        securityService.validateBusinessAccess(businessId);
        
        log.info("User deleting numbering sequence for business {} type {}", businessId, sequenceType);
        
        numberingService.deleteNumberingSequence(businessId, sequenceType);
    }

    /**
     * Get current user's business ID with security validation
     */
    public UUID getCurrentUserBusinessId() {
        return securityService.getCurrentUserBusinessId();
    }

    /**
     * Check if current user has a specific permission
     */
    public boolean hasPermission(NumberingSecurityService.NumberingPermission permission) {
        return securityService.hasPermission(permission);
    }

    /**
     * Get current user's numbering role
     */
    public NumberingSecurityService.NumberingRole getCurrentUserRole() {
        return securityService.getCurrentUserRole();
    }

    /**
     * Check if current user is super admin
     */
    public boolean isCurrentUserSuperAdmin() {
        return securityService.isCurrentUserSuperAdmin();
    }
}

