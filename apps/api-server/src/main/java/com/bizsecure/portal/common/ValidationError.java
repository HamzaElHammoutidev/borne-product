package com.bizsecure.portal.common;

import com.fasterxml.jackson.annotation.JsonInclude;

/**
 * Represents a single validation error with field, message, and code
 */
@JsonInclude(JsonInclude.Include.NON_NULL)
public class ValidationError {
    private String field;
    private String message;
    private String code;
    
    public ValidationError() {}
    
    public ValidationError(String field, String message, String code) {
        this.field = field;
        this.message = message;
        this.code = code;
    }
    
    public String getField() {
        return field;
    }
    
    public void setField(String field) {
        this.field = field;
    }
    
    public String getMessage() {
        return message;
    }
    
    public void setMessage(String message) {
        this.message = message;
    }
    
    public String getCode() {
        return code;
    }
    
    public void setCode(String code) {
        this.code = code;
    }
}

