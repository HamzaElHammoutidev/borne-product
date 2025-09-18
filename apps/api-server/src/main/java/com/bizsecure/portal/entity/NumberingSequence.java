package com.bizsecure.portal.entity;

import jakarta.persistence.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(name = "numbering_sequences")
public class NumberingSequence {
    
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;
    
    @Column(name = "business_id", nullable = false)
    private UUID businessId;
    
    @Enumerated(EnumType.STRING)
    @Column(name = "sequence_type", nullable = false)
    private SequenceType sequenceType;
    
    @Column(name = "prefix", length = 10)
    private String prefix = "";
    
    @Column(name = "current_number", nullable = false)
    private Integer currentNumber = 1;
    
    @Column(name = "suffix", length = 10)
    private String suffix = "";
    
    @Column(name = "format_pattern", length = 50)
    private String formatPattern = "{prefix}{number:05d}{suffix}";
    
    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;
    
    @UpdateTimestamp
    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;
    
    public enum SequenceType {
        QUOTE("quote"),
        INVOICE("invoice");
        
        private final String value;
        
        SequenceType(String value) {
            this.value = value;
        }
        
        public String getValue() {
            return value;
        }
        
        public static SequenceType fromValue(String value) {
            for (SequenceType type : SequenceType.values()) {
                if (type.value.equals(value)) {
                    return type;
                }
            }
            throw new IllegalArgumentException("Invalid sequence type: " + value);
        }
    }
    
    // Constructors
    public NumberingSequence() {}
    
    public NumberingSequence(UUID businessId, SequenceType sequenceType) {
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
    
    public SequenceType getSequenceType() {
        return sequenceType;
    }
    
    public void setSequenceType(SequenceType sequenceType) {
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
    
    // Business methods
    public String generateNextNumber() {
        String number = formatPattern
            .replace("{prefix}", prefix != null ? prefix : "")
            .replace("{number:05d}", String.format("%05d", currentNumber))
            .replace("{suffix}", suffix != null ? suffix : "");
        
        currentNumber++;
        return number;
    }
    
    public String getCurrentFormattedNumber() {
        return formatPattern
            .replace("{prefix}", prefix != null ? prefix : "")
            .replace("{number:05d}", String.format("%05d", currentNumber))
            .replace("{suffix}", suffix != null ? suffix : "");
    }
}
