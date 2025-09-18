package com.bizsecure.portal.dto;

import com.bizsecure.portal.entity.NumberingSequence;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.time.LocalDateTime;
import java.util.UUID;

public class NumberingSequenceDto {
    
    private UUID id;
    
    private UUID businessId;
    
    @NotNull(message = "Sequence type is required")
    private NumberingSequence.SequenceType sequenceType;
    
    @Size(max = 10, message = "Prefix must not exceed 10 characters")
    private String prefix = "";
    
    @NotNull(message = "Current number is required")
    private Integer currentNumber = 1;
    
    @Size(max = 10, message = "Suffix must not exceed 10 characters")
    private String suffix = "";
    
    @Pattern(regexp = ".*\\{prefix\\}.*\\{number:05d\\}.*\\{suffix\\}.*", 
             message = "Format pattern must contain {prefix}, {number:05d}, and {suffix} placeholders")
    @Size(max = 50, message = "Format pattern must not exceed 50 characters")
    private String formatPattern = "{prefix}{number:05d}{suffix}";
    
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    
    // Constructors
    public NumberingSequenceDto() {}
    
    public NumberingSequenceDto(UUID businessId, NumberingSequence.SequenceType sequenceType) {
        this.businessId = businessId;
        this.sequenceType = sequenceType;
    }
    
    // Getters and Setters
    public UUID getId() {
        return id;
    }
    
    public void setId(UUID id) {
        this.id = id;
    }
    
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
    
    public String getPrefix() {
        return prefix;
    }
    
    public void setPrefix(String prefix) {
        this.prefix = prefix;
    }
    
    public Integer getCurrentNumber() {
        return currentNumber;
    }
    
    public void setCurrentNumber(Integer currentNumber) {
        this.currentNumber = currentNumber;
    }
    
    public String getSuffix() {
        return suffix;
    }
    
    public void setSuffix(String suffix) {
        this.suffix = suffix;
    }
    
    public String getFormatPattern() {
        return formatPattern;
    }
    
    public void setFormatPattern(String formatPattern) {
        this.formatPattern = formatPattern;
    }
    
    public LocalDateTime getCreatedAt() {
        return createdAt;
    }
    
    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }
    
    public LocalDateTime getUpdatedAt() {
        return updatedAt;
    }
    
    public void setUpdatedAt(LocalDateTime updatedAt) {
        this.updatedAt = updatedAt;
    }
    
    // Conversion methods
    public static NumberingSequenceDto fromEntity(NumberingSequence entity) {
        NumberingSequenceDto dto = new NumberingSequenceDto();
        dto.setId(entity.getId());
        dto.setBusinessId(entity.getBusinessId());
        dto.setSequenceType(entity.getSequenceType());
        dto.setPrefix(entity.getPrefix());
        dto.setCurrentNumber(entity.getCurrentNumber());
        dto.setSuffix(entity.getSuffix());
        dto.setFormatPattern(entity.getFormatPattern());
        dto.setCreatedAt(entity.getCreatedAt());
        dto.setUpdatedAt(entity.getUpdatedAt());
        return dto;
    }
    
    public NumberingSequence toEntity() {
        NumberingSequence entity = new NumberingSequence();
        entity.setId(this.id);
        entity.setBusinessId(this.businessId);
        entity.setSequenceType(this.sequenceType);
        entity.setPrefix(this.prefix);
        entity.setCurrentNumber(this.currentNumber);
        entity.setSuffix(this.suffix);
        entity.setFormatPattern(this.formatPattern);
        return entity;
    }
}
