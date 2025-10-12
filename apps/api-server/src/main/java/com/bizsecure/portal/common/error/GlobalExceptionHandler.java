package com.bizsecure.portal.common.error;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.ConstraintViolation;
import jakarta.validation.ConstraintViolationException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.AuthenticationException;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

import java.util.HashMap;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

/**
 * Global Exception Handler using RFC-7807 Problem+JSON format
 * Enterprise-grade error handling with correlation tracking and observability
 */
@RestControllerAdvice
@Slf4j
@RequiredArgsConstructor
public class GlobalExceptionHandler {
    
    /**
     * Generate or extract trace ID from request context
     */
    private String getTraceId() {
        try {
            ServletRequestAttributes attrs = (ServletRequestAttributes) RequestContextHolder.getRequestAttributes();
            if (attrs != null) {
                HttpServletRequest request = attrs.getRequest();
                // Check for existing trace header (W3C traceparent or X-Trace-Id)
                String traceParent = request.getHeader("traceparent");
                if (traceParent != null && !traceParent.isEmpty()) {
                    // Extract trace-id from W3C traceparent format: version-trace_id-parent_id-flags
                    String[] parts = traceParent.split("-");
                    if (parts.length >= 2) {
                        return parts[1];
                    }
                }
                
                String xTraceId = request.getHeader("X-Trace-Id");
                if (xTraceId != null && !xTraceId.isEmpty()) {
                    return xTraceId;
                }
            }
        } catch (Exception e) {
            log.warn("Failed to extract trace ID from request context", e);
        }
        
        // Generate new trace ID
        return UUID.randomUUID().toString();
    }
    
    /**
     * Extract request path and method for context
     */
    private void enrichWithRequestContext(ProblemDetail problem) {
        try {
            ServletRequestAttributes attrs = (ServletRequestAttributes) RequestContextHolder.getRequestAttributes();
            if (attrs != null) {
                HttpServletRequest request = attrs.getRequest();
                problem.setPath(request.getRequestURI());
                problem.setMethod(request.getMethod());
            }
        } catch (Exception e) {
            log.warn("Failed to enrich problem with request context", e);
        }
    }
    
    /**
     * Handle validation errors (Bean Validation)
     */
    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ProblemDetail> handleValidationExceptions(MethodArgumentNotValidException ex) {
        String traceId = getTraceId();
        
        Map<String, String> validationErrors = new HashMap<>();
        ex.getBindingResult().getAllErrors().forEach(error -> {
            String fieldName = ((FieldError) error).getField();
            String errorMsg = error.getDefaultMessage();
            validationErrors.put(fieldName, errorMsg);
        });
        
        String detailMsg = "Validation failed for " + validationErrors.size() + " field(s)";
        ProblemDetail problem = ProblemDetail.validationError(detailMsg, traceId);
        problem.addExtension("validation_errors", validationErrors);
        enrichWithRequestContext(problem);
        
        log.warn("Validation error [traceId={}]: {}", traceId, validationErrors);
        
        return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                .header("X-Trace-Id", traceId)
                .body(problem);
    }
    
    /**
     * Handle constraint violations
     */
    @ExceptionHandler(ConstraintViolationException.class)
    public ResponseEntity<ProblemDetail> handleConstraintViolation(ConstraintViolationException ex) {
        String traceId = getTraceId();
        
        Map<String, String> violations = ex.getConstraintViolations().stream()
                .collect(Collectors.toMap(
                        violation -> violation.getPropertyPath().toString(),
                        ConstraintViolation::getMessage,
                        (existing, replacement) -> existing
                ));
        
        String detailMsg = "Constraint violation: " + violations.values().stream()
                .findFirst().orElse("Invalid request");
        
        ProblemDetail problem = ProblemDetail.validationError(detailMsg, traceId);
        problem.addExtension("violations", violations);
        enrichWithRequestContext(problem);
        
        log.warn("Constraint violation [traceId={}]: {}", traceId, violations);
        
        return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                .header("X-Trace-Id", traceId)
                .body(problem);
    }
    
    /**
     * Handle IllegalArgumentException (business validation)
     */
    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<ProblemDetail> handleIllegalArgument(IllegalArgumentException ex) {
        String traceId = getTraceId();
        
        ProblemDetail problem = ProblemDetail.validationError(ex.getMessage(), traceId);
        enrichWithRequestContext(problem);
        
        log.warn("Business validation error [traceId={}]: {}", traceId, ex.getMessage());
        
        return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                .header("X-Trace-Id", traceId)
                .body(problem);
    }
    
    /**
     * Handle IllegalStateException (conflict/precondition failed)
     */
    @ExceptionHandler(IllegalStateException.class)
    public ResponseEntity<ProblemDetail> handleIllegalState(IllegalStateException ex) {
        String traceId = getTraceId();
        
        ProblemDetail problem = ProblemDetail.conflict(ex.getMessage(), traceId);
        enrichWithRequestContext(problem);
        
        log.warn("State conflict [traceId={}]: {}", traceId, ex.getMessage());
        
        return ResponseEntity.status(HttpStatus.CONFLICT)
                .header("X-Trace-Id", traceId)
                .body(problem);
    }
    
    /**
     * Handle ResourceNotFoundException
     */
    @ExceptionHandler(ResourceNotFoundException.class)
    public ResponseEntity<ProblemDetail> handleResourceNotFound(ResourceNotFoundException ex) {
        String traceId = getTraceId();
        
        ProblemDetail problem = ProblemDetail.notFound(
                ex.getResourceType(), 
                ex.getResourceId(), 
                traceId
        );
        enrichWithRequestContext(problem);
        
        log.warn("Resource not found [traceId={}]: {} with ID {}", 
                traceId, ex.getResourceType(), ex.getResourceId());
        
        return ResponseEntity.status(HttpStatus.NOT_FOUND)
                .header("X-Trace-Id", traceId)
                .body(problem);
    }
    
    /**
     * Handle DuplicateResourceException (unique constraint violations)
     */
    @ExceptionHandler(DuplicateResourceException.class)
    public ResponseEntity<ProblemDetail> handleDuplicateResource(DuplicateResourceException ex) {
        String traceId = getTraceId();
        
        ProblemDetail problem = ProblemDetail.conflict(ex.getMessage(), traceId);
        problem.addExtension("duplicate_field", ex.getFieldName());
        problem.addExtension("duplicate_value", ex.getFieldValue());
        enrichWithRequestContext(problem);
        
        log.warn("Duplicate resource [traceId={}]: {} = {}", 
                traceId, ex.getFieldName(), ex.getFieldValue());
        
        return ResponseEntity.status(HttpStatus.CONFLICT)
                .header("X-Trace-Id", traceId)
                .body(problem);
    }
    
    /**
     * Handle authentication errors
     */
    @ExceptionHandler(AuthenticationException.class)
    public ResponseEntity<ProblemDetail> handleAuthenticationException(AuthenticationException ex) {
        String traceId = getTraceId();
        
        ProblemDetail problem = ProblemDetail.unauthorized(
                "Authentication required. Please provide valid credentials.", 
                traceId
        );
        enrichWithRequestContext(problem);
        
        log.warn("Authentication failure [traceId={}]: {}", traceId, ex.getMessage());
        
        return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                .header("X-Trace-Id", traceId)
                .header("WWW-Authenticate", "Bearer realm=\"BizSecure Portal\"")
                .body(problem);
    }
    
    /**
     * Handle authorization errors
     */
    @ExceptionHandler(AccessDeniedException.class)
    public ResponseEntity<ProblemDetail> handleAccessDenied(AccessDeniedException ex) {
        String traceId = getTraceId();
        
        ProblemDetail problem = ProblemDetail.forbidden(
                "You do not have permission to access this resource.", 
                traceId
        );
        enrichWithRequestContext(problem);
        
        log.warn("Access denied [traceId={}]: {}", traceId, ex.getMessage());
        
        return ResponseEntity.status(HttpStatus.FORBIDDEN)
                .header("X-Trace-Id", traceId)
                .body(problem);
    }
    
    /**
     * Handle tenant isolation violations
     */
    @ExceptionHandler(com.bizsecure.portal.common.security.TenantMismatchException.class)
    public ResponseEntity<ProblemDetail> handleTenantMismatch(
            com.bizsecure.portal.common.security.TenantMismatchException ex) {
        String traceId = getTraceId();
        
        ProblemDetail problem = ProblemDetail.forbidden(
                ex.getMessage(), 
                traceId
        );
        problem.addExtension("violation_type", "tenant_isolation");
        enrichWithRequestContext(problem);
        
        // Log as SECURITY WARNING
        log.warn("SECURITY: Tenant isolation violation [traceId={}]: {}", traceId, ex.getMessage());
        
        return ResponseEntity.status(HttpStatus.FORBIDDEN)
                .header("X-Trace-Id", traceId)
                .body(problem);
    }
    
    /**
     * Handle all other exceptions (catch-all)
     */
    @ExceptionHandler(Exception.class)
    public ResponseEntity<ProblemDetail> handleGenericException(Exception ex) {
        String traceId = getTraceId();
        
        ProblemDetail problem = ProblemDetail.serverError(
                "Internal Server Error",
                "An unexpected error occurred. Please contact support if the problem persists.",
                traceId
        );
        enrichWithRequestContext(problem);
        
        // Log full stack trace for server errors
        log.error("Unexpected error [traceId={}]", traceId, ex);
        
        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                .header("X-Trace-Id", traceId)
                .body(problem);
    }
}

