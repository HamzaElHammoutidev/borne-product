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
    
    @Column(name = "sequence_year", nullable = false)
    private Integer year = LocalDateTime.now().getYear();
    
    @Column(name = "seq_length", nullable = false)
    private Integer seqLength = 5;
    
    @Enumerated(EnumType.STRING)
    @Column(name = "assignment_mode", nullable = false)
    private AssignmentMode assignmentMode = AssignmentMode.ON_ISSUE;
    
    @Column(name = "annual_reset", nullable = false)
    private Boolean annualReset = true;
    
    @Column(name = "updated_by")
    private UUID updatedBy;
    
    @Column(name = "is_active", nullable = false)
    private Boolean isActive = true;
    
    /**
     * Version field for optimistic locking
     * Prevents concurrent modification conflicts
     * JPA automatically increments this on each update
     */
    @Version
    @Column(name = "version", nullable = false)
    private Long version = 0L;
    
    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;
    
    @UpdateTimestamp
    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;
    
    public enum SequenceType {
        QUOTE("quote"),
        INVOICE("invoice"),
        CREDIT_NOTE("credit_note");
        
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
    
    public enum AssignmentMode {
        ON_ISSUE("ON_ISSUE"),
        ON_RESERVE("ON_RESERVE");
        
        private final String value;
        
        AssignmentMode(String value) {
            this.value = value;
        }
        
        public String getValue() {
            return value;
        }
        
        public static AssignmentMode fromValue(String value) {
            for (AssignmentMode mode : AssignmentMode.values()) {
                if (mode.value.equals(value)) {
                    return mode;
                }
            }
            throw new IllegalArgumentException("Invalid assignment mode: " + value);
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
    
    public Integer getYear() {
        return year;
    }
    
    public void setYear(Integer year) {
        this.year = year;
    }
    
    public Integer getSeqLength() {
        return seqLength;
    }
    
    public void setSeqLength(Integer seqLength) {
        this.seqLength = seqLength;
    }
    
    public AssignmentMode getAssignmentMode() {
        return assignmentMode;
    }
    
    public void setAssignmentMode(AssignmentMode assignmentMode) {
        this.assignmentMode = assignmentMode;
    }
    
    public Boolean getAnnualReset() {
        return annualReset;
    }
    
    public void setAnnualReset(Boolean annualReset) {
        this.annualReset = annualReset;
    }
    
    public UUID getUpdatedBy() {
        return updatedBy;
    }
    
    public void setUpdatedBy(UUID updatedBy) {
        this.updatedBy = updatedBy;
    }
    
    public Boolean getIsActive() {
        return isActive;
    }
    
    public void setIsActive(Boolean isActive) {
        this.isActive = isActive;
    }
    
    public Long getVersion() {
        return version;
    }
    
    public void setVersion(Long version) {
        this.version = version;
    }
    
    // Business methods
    public String generateNextNumber() {
        String number = formatPattern
            .replace("{year}", year != null ? year.toString() : "")
            .replace("{prefix}", prefix != null ? prefix : "")
            .replace("{number:" + String.format("%02d", seqLength) + "d}", String.format("%0" + seqLength + "d", currentNumber))
            .replace("{suffix}", suffix != null ? suffix : "");
        
        currentNumber++;
        return number;
    }
    
    public String getCurrentFormattedNumber() {
        return formatPattern
            .replace("{year}", year != null ? year.toString() : "")
            .replace("{prefix}", prefix != null ? prefix : "")
            .replace("{number:" + String.format("%02d", seqLength) + "d}", String.format("%0" + seqLength + "d", currentNumber))
            .replace("{suffix}", suffix != null ? suffix : "");
    }
    
    public String getNextFormattedNumber() {
        return formatPattern
            .replace("{year}", year != null ? year.toString() : "")
            .replace("{prefix}", prefix != null ? prefix : "")
            .replace("{number:" + String.format("%02d", seqLength) + "d}", String.format("%0" + seqLength + "d", currentNumber))
            .replace("{suffix}", suffix != null ? suffix : "");
    }
    
    public String getStandardFormat() {
        // Standard enterprise format: YYYY-PREFIX-SEQ
        return String.format("%d-%s-%s", 
            year != null ? year : LocalDateTime.now().getYear(),
            prefix != null ? prefix : "",
            String.format("%0" + seqLength + "d", currentNumber));
    }
    
    public boolean shouldResetForNewYear() {
        return annualReset && year != null && year < LocalDateTime.now().getYear();
    }
    
    public void resetForNewYear() {
        if (shouldResetForNewYear()) {
            this.year = LocalDateTime.now().getYear();
            this.currentNumber = 1;
        }
    }
}
