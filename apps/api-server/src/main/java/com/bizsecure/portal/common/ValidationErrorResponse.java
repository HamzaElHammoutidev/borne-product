package com.bizsecure.portal.common;

import com.fasterxml.jackson.annotation.JsonInclude;
import java.util.List;

/**
 * Response wrapper for validation errors
 */
@JsonInclude(JsonInclude.Include.NON_NULL)
public class ValidationErrorResponse {
    private String message;
    private List<ValidationError> errors;
    private int errorCount;
    
    public ValidationErrorResponse() {}
    
    public ValidationErrorResponse(String message, List<ValidationError> errors) {
        this.message = message;
        this.errors = errors;
        this.errorCount = errors != null ? errors.size() : 0;
    }
    
    public String getMessage() {
        return message;
    }
    
    public void setMessage(String message) {
        this.message = message;
    }
    
    public List<ValidationError> getErrors() {
        return errors;
    }
    
    public void setErrors(List<ValidationError> errors) {
        this.errors = errors;
        this.errorCount = errors != null ? errors.size() : 0;
    }
    
    public int getErrorCount() {
        return errorCount;
    }
    
    public void setErrorCount(int errorCount) {
        this.errorCount = errorCount;
    }
}

