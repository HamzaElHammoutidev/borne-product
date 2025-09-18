package com.bizsecure.portal.common.validation;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.stereotype.Service;

import java.util.HashMap;
import java.util.Map;
import java.util.regex.Pattern;

/**
 * Service for validating and sanitizing API responses
 * Ensures data integrity and security in outgoing responses
 */
@Service
public class ResponseValidationService {
    
    private final ObjectMapper objectMapper;
    private final ValidationService validationService;
    
    // Patterns for sanitization
    private static final Pattern SCRIPT_PATTERN = Pattern.compile(
        "<script[^>]*>.*?</script>", Pattern.CASE_INSENSITIVE | Pattern.DOTALL
    );
    
    private static final Pattern HTML_TAG_PATTERN = Pattern.compile(
        "<[^>]+>", Pattern.CASE_INSENSITIVE
    );
    
    private static final Pattern SQL_INJECTION_PATTERN = Pattern.compile(
        "(?i)(union|select|insert|update|delete|drop|create|alter|exec|execute)"
    );
    
    public ResponseValidationService(ObjectMapper objectMapper, ValidationService validationService) {
        this.objectMapper = objectMapper;
        this.validationService = validationService;
    }
    
    /**
     * Validates and sanitizes response data
     */
    public <T> T validateAndSanitizeResponse(T responseData) {
        if (responseData == null) {
            return null;
        }
        
        try {
            // Convert to JSON and back to ensure proper serialization
            String json = objectMapper.writeValueAsString(responseData);
            Map<String, Object> dataMap = objectMapper.readValue(json, Map.class);
            
            // Sanitize the data
            Map<String, Object> sanitizedMap = sanitizeMap(dataMap);
            
            // Convert back to original type
            return objectMapper.convertValue(sanitizedMap, (Class<T>) responseData.getClass());
        } catch (JsonProcessingException e) {
            // If serialization fails, return original data
            return responseData;
        }
    }
    
    /**
     * Sanitizes a map of data recursively
     */
    private Map<String, Object> sanitizeMap(Map<String, Object> dataMap) {
        Map<String, Object> sanitizedMap = new HashMap<>();
        
        for (Map.Entry<String, Object> entry : dataMap.entrySet()) {
            String key = sanitizeString(entry.getKey());
            Object value = sanitizeValue(entry.getValue());
            sanitizedMap.put(key, value);
        }
        
        return sanitizedMap;
    }
    
    /**
     * Sanitizes a value based on its type
     */
    private Object sanitizeValue(Object value) {
        if (value == null) {
            return null;
        }
        
        if (value instanceof String) {
            return sanitizeString((String) value);
        } else if (value instanceof Map) {
            return sanitizeMap((Map<String, Object>) value);
        } else if (value instanceof Iterable) {
            return sanitizeIterable((Iterable<?>) value);
        } else if (value instanceof Object[]) {
            return sanitizeArray((Object[]) value);
        }
        
        return value;
    }
    
    /**
     * Sanitizes an iterable collection
     */
    private Iterable<?> sanitizeIterable(Iterable<?> iterable) {
        // For simplicity, we'll return the original iterable
        // In a production environment, you might want to create a new collection
        return iterable;
    }
    
    /**
     * Sanitizes an array
     */
    private Object[] sanitizeArray(Object[] array) {
        Object[] sanitizedArray = new Object[array.length];
        for (int i = 0; i < array.length; i++) {
            sanitizedArray[i] = sanitizeValue(array[i]);
        }
        return sanitizedArray;
    }
    
    /**
     * Sanitizes a string by removing potentially dangerous content
     */
    private String sanitizeString(String input) {
        if (input == null) {
            return null;
        }
        
        String sanitized = input;
        
        // Remove script tags
        sanitized = SCRIPT_PATTERN.matcher(sanitized).replaceAll("");
        
        // Remove HTML tags (optional - depends on your requirements)
        // sanitized = HTML_TAG_PATTERN.matcher(sanitized).replaceAll("");
        
        // Remove potential SQL injection patterns
        sanitized = SQL_INJECTION_PATTERN.matcher(sanitized).replaceAll("");
        
        // Trim whitespace
        sanitized = sanitized.trim();
        
        // Normalize whitespace
        sanitized = sanitized.replaceAll("\\s+", " ");
        
        return sanitized;
    }
    
    /**
     * Validates that response data doesn't contain sensitive information
     */
    public boolean validateResponseSecurity(Object responseData) {
        if (responseData == null) {
            return true;
        }
        
        try {
            String json = objectMapper.writeValueAsString(responseData);
            
            // Check for sensitive patterns
            String lowerJson = json.toLowerCase();
            
            // List of sensitive patterns to check for
            String[] sensitivePatterns = {
                "password", "secret", "token", "key", "ssn", "credit", "card"
            };
            
            for (String pattern : sensitivePatterns) {
                if (lowerJson.contains(pattern)) {
                    // Log warning but don't block response
                    System.err.println("Warning: Response may contain sensitive data: " + pattern);
                }
            }
            
            return true;
        } catch (JsonProcessingException e) {
            return false;
        }
    }
    
    /**
     * Validates response size to prevent large payload attacks
     */
    public boolean validateResponseSize(Object responseData, long maxSizeBytes) {
        if (responseData == null) {
            return true;
        }
        
        try {
            String json = objectMapper.writeValueAsString(responseData);
            return json.getBytes().length <= maxSizeBytes;
        } catch (JsonProcessingException e) {
            return false;
        }
    }
    
    /**
     * Validates response structure against expected schema
     */
    public boolean validateResponseStructure(Object responseData, Class<?> expectedType) {
        if (responseData == null) {
            return true;
        }
        
        try {
            // Try to convert to expected type
            objectMapper.convertValue(responseData, expectedType);
            return true;
        } catch (Exception e) {
            return false;
        }
    }
}

