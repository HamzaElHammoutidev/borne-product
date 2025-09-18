package com.bizsecure.portal.common.encryption;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.context.annotation.Configuration;

@Configuration
@ConfigurationProperties(prefix = "bizsecure.encryption")
public class EncryptionConfig {
    
    private String algorithm = "AES";
    private String transformation = "AES/GCM/NoPadding";
    private int keyLength = 256;
    private int ivLength = 12;
    private int tagLength = 16;
    private String keyDerivationAlgorithm = "PBKDF2WithHmacSHA256";
    private int keyDerivationIterations = 100000;
    private int saltLength = 16;
    
    // Getters and Setters
    public String getAlgorithm() {
        return algorithm;
    }
    
    public void setAlgorithm(String algorithm) {
        this.algorithm = algorithm;
    }
    
    public String getTransformation() {
        return transformation;
    }
    
    public void setTransformation(String transformation) {
        this.transformation = transformation;
    }
    
    public int getKeyLength() {
        return keyLength;
    }
    
    public void setKeyLength(int keyLength) {
        this.keyLength = keyLength;
    }
    
    public int getIvLength() {
        return ivLength;
    }
    
    public void setIvLength(int ivLength) {
        this.ivLength = ivLength;
    }
    
    public int getTagLength() {
        return tagLength;
    }
    
    public void setTagLength(int tagLength) {
        this.tagLength = tagLength;
    }
    
    public String getKeyDerivationAlgorithm() {
        return keyDerivationAlgorithm;
    }
    
    public void setKeyDerivationAlgorithm(String keyDerivationAlgorithm) {
        this.keyDerivationAlgorithm = keyDerivationAlgorithm;
    }
    
    public int getKeyDerivationIterations() {
        return keyDerivationIterations;
    }
    
    public void setKeyDerivationIterations(int keyDerivationIterations) {
        this.keyDerivationIterations = keyDerivationIterations;
    }
    
    public int getSaltLength() {
        return saltLength;
    }
    
    public void setSaltLength(int saltLength) {
        this.saltLength = saltLength;
    }
}
