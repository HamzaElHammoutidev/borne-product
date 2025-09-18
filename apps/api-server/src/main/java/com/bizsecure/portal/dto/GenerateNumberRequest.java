package com.bizsecure.portal.dto;

import com.bizsecure.portal.entity.NumberingSequence;
import jakarta.validation.constraints.NotNull;

import java.util.UUID;

public class GenerateNumberRequest {
    
    private UUID businessId;
    
    @NotNull(message = "Sequence type is required")
    private NumberingSequence.SequenceType sequenceType;
    
    // Constructors
    public GenerateNumberRequest() {}
    
    public GenerateNumberRequest(UUID businessId, NumberingSequence.SequenceType sequenceType) {
        this.businessId = businessId;
        this.sequenceType = sequenceType;
    }
    
    // Getters and Setters
    public UUID getBusinessId() {
        return businessId;
    }
    
    public void setBusinessId(UUID businessId) {
        this.businessId = businessId;
    }
    
    public NumberingSequence.SequenceType getSequenceType() {
        return sequenceType;
    }
    
    public void setSequenceType(NumberingSequence.SequenceType sequenceType) {
        this.sequenceType = sequenceType;
    }
}
