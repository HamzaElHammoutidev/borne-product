package com.bizsecure.portal.dto;

import com.bizsecure.portal.entity.NumberingSequence;

public class GenerateNumberResponse {
    
    private String generatedNumber;
    private NumberingSequence.SequenceType sequenceType;
    private Integer nextNumber;
    
    // Constructors
    public GenerateNumberResponse() {}
    
    public GenerateNumberResponse(String generatedNumber, NumberingSequence.SequenceType sequenceType, Integer nextNumber) {
        this.generatedNumber = generatedNumber;
        this.sequenceType = sequenceType;
        this.nextNumber = nextNumber;
    }
    
    // Getters and Setters
    public String getGeneratedNumber() {
        return generatedNumber;
    }
    
    public void setGeneratedNumber(String generatedNumber) {
        this.generatedNumber = generatedNumber;
    }
    
    public NumberingSequence.SequenceType getSequenceType() {
        return sequenceType;
    }
    
    public void setSequenceType(NumberingSequence.SequenceType sequenceType) {
        this.sequenceType = sequenceType;
    }
    
    public Integer getNextNumber() {
        return nextNumber;
    }
    
    public void setNextNumber(Integer nextNumber) {
        this.nextNumber = nextNumber;
    }
}
