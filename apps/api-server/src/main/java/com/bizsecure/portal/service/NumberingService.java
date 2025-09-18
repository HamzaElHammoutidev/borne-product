package com.bizsecure.portal.service;

import com.bizsecure.portal.dto.GenerateNumberRequest;
import com.bizsecure.portal.dto.GenerateNumberResponse;
import com.bizsecure.portal.dto.NumberingSequenceDto;
import com.bizsecure.portal.entity.NumberingSequence;
import com.bizsecure.portal.repository.NumberingSequenceRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@Transactional
public class NumberingService {
    
    private static final Logger logger = LoggerFactory.getLogger(NumberingService.class);
    
    @Autowired
    private NumberingSequenceRepository numberingSequenceRepository;
    
    /**
     * Get all numbering sequences for a business
     */
    public List<NumberingSequenceDto> getNumberingSequences(UUID businessId) {
        logger.info("Getting numbering sequences for business: {}", businessId);
        
        List<NumberingSequence> sequences = numberingSequenceRepository.findByBusinessId(businessId);
        return sequences.stream()
                .map(NumberingSequenceDto::fromEntity)
                .collect(Collectors.toList());
    }
    
    /**
     * Get a specific numbering sequence
     */
    public Optional<NumberingSequenceDto> getNumberingSequence(UUID businessId, NumberingSequence.SequenceType sequenceType) {
        logger.info("Getting numbering sequence for business: {} and type: {}", businessId, sequenceType);
        
        return numberingSequenceRepository.findByBusinessIdAndSequenceType(businessId, sequenceType)
                .map(NumberingSequenceDto::fromEntity);
    }
    
    /**
     * Create or update a numbering sequence
     */
    public NumberingSequenceDto saveNumberingSequence(NumberingSequenceDto dto) {
        logger.info("Saving numbering sequence for business: {} and type: {}", dto.getBusinessId(), dto.getSequenceType());
        
        NumberingSequence entity = dto.toEntity();
        NumberingSequence saved = numberingSequenceRepository.save(entity);
        
        logger.info("Saved numbering sequence with ID: {}", saved.getId());
        return NumberingSequenceDto.fromEntity(saved);
    }
    
    /**
     * Generate the next number for a sequence
     */
    public GenerateNumberResponse generateNextNumber(GenerateNumberRequest request) {
        logger.info("Generating next number for business: {} and type: {}", request.getBusinessId(), request.getSequenceType());
        
        // Find or create the sequence
        NumberingSequence sequence = numberingSequenceRepository
                .findByBusinessIdAndSequenceType(request.getBusinessId(), request.getSequenceType())
                .orElseGet(() -> {
                    logger.info("Creating new numbering sequence for business: {} and type: {}", 
                               request.getBusinessId(), request.getSequenceType());
                    NumberingSequence newSequence = new NumberingSequence(request.getBusinessId(), request.getSequenceType());
                    return numberingSequenceRepository.save(newSequence);
                });
        
        // Generate the number and increment
        String generatedNumber = sequence.generateNextNumber();
        Integer nextNumber = sequence.getCurrentNumber();
        
        // Save the updated sequence
        numberingSequenceRepository.save(sequence);
        
        logger.info("Generated number: {} for business: {} and type: {}", 
                   generatedNumber, request.getBusinessId(), request.getSequenceType());
        
        return new GenerateNumberResponse(generatedNumber, request.getSequenceType(), nextNumber);
    }
    
    /**
     * Delete a numbering sequence
     */
    public void deleteNumberingSequence(UUID businessId, NumberingSequence.SequenceType sequenceType) {
        logger.info("Deleting numbering sequence for business: {} and type: {}", businessId, sequenceType);
        
        Optional<NumberingSequence> sequence = numberingSequenceRepository
                .findByBusinessIdAndSequenceType(businessId, sequenceType);
        
        if (sequence.isPresent()) {
            numberingSequenceRepository.delete(sequence.get());
            logger.info("Deleted numbering sequence for business: {} and type: {}", businessId, sequenceType);
        } else {
            logger.warn("Numbering sequence not found for business: {} and type: {}", businessId, sequenceType);
        }
    }
    
    /**
     * Reset a numbering sequence to start from 1
     */
    public NumberingSequenceDto resetNumberingSequence(UUID businessId, NumberingSequence.SequenceType sequenceType) {
        logger.info("Resetting numbering sequence for business: {} and type: {}", businessId, sequenceType);
        
        Optional<NumberingSequence> sequenceOpt = numberingSequenceRepository
                .findByBusinessIdAndSequenceType(businessId, sequenceType);
        
        if (sequenceOpt.isPresent()) {
            NumberingSequence sequence = sequenceOpt.get();
            sequence.setCurrentNumber(1);
            NumberingSequence saved = numberingSequenceRepository.save(sequence);
            
            logger.info("Reset numbering sequence for business: {} and type: {}", businessId, sequenceType);
            return NumberingSequenceDto.fromEntity(saved);
        } else {
            logger.warn("Numbering sequence not found for business: {} and type: {}", businessId, sequenceType);
            throw new IllegalArgumentException("Numbering sequence not found");
        }
    }
}
