package com.bizsecure.portal.common.idempotency;

import com.bizsecure.portal.common.error.ProblemDetail;
import com.bizsecure.portal.security.SecurityUtils;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.aspectj.lang.ProceedingJoinPoint;
import org.aspectj.lang.annotation.Around;
import org.aspectj.lang.annotation.Aspect;
import org.aspectj.lang.reflect.MethodSignature;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Component;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

import java.lang.reflect.Method;
import java.util.HashMap;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

/**
 * AOP Interceptor for Idempotency enforcement
 * Automatically handles idempotency for methods annotated with @Idempotent
 */
@Aspect
@Component
@Slf4j
@RequiredArgsConstructor
public class IdempotencyInterceptor {
    
    private final IdempotencyService idempotencyService;
    private final SecurityUtils securityUtils;
    private final ObjectMapper objectMapper;
    
    private static final String IDEMPOTENCY_KEY_HEADER = "Idempotency-Key";
    private static final String TRACE_ID_HEADER = "X-Trace-Id";
    
    @Around("@annotation(com.bizsecure.portal.common.idempotency.Idempotent)")
    public Object handleIdempotency(ProceedingJoinPoint joinPoint) throws Throwable {
        MethodSignature signature = (MethodSignature) joinPoint.getSignature();
        Method method = signature.getMethod();
        Idempotent idempotentAnnotation = method.getAnnotation(Idempotent.class);
        
        // Get request context
        ServletRequestAttributes attributes = (ServletRequestAttributes) RequestContextHolder.getRequestAttributes();
        if (attributes == null) {
            log.warn("No request context available for idempotency check");
            return joinPoint.proceed();
        }
        
        HttpServletRequest request = attributes.getRequest();
        HttpServletResponse response = attributes.getResponse();
        String idempotencyKey = request.getHeader(IDEMPOTENCY_KEY_HEADER);
        
        // Check if idempotency key is required
        if (idempotentAnnotation.required() && (idempotencyKey == null || idempotencyKey.trim().isEmpty())) {
            return buildErrorResponse(
                    HttpStatus.BAD_REQUEST,
                    "Idempotency-Key header is required for this operation",
                    request,
                    response
            );
        }
        
        // If no key provided and not required, proceed normally
        if (idempotencyKey == null || idempotencyKey.trim().isEmpty()) {
            return joinPoint.proceed();
        }
        
        // Validate idempotency key format (should be UUID)
        try {
            UUID.fromString(idempotencyKey);
        } catch (IllegalArgumentException e) {
            return buildErrorResponse(
                    HttpStatus.BAD_REQUEST,
                    "Idempotency-Key must be a valid UUID",
                    request,
                    response
            );
        }
        
        String requestPath = request.getRequestURI();
        String requestMethod = request.getMethod();
        String traceId = request.getHeader(TRACE_ID_HEADER);
        if (traceId == null || traceId.trim().isEmpty()) {
            traceId = UUID.randomUUID().toString();
        }
        
        // Check if idempotency key already exists
        Optional<IdempotencyKey> existingKey = idempotencyService.checkIdempotencyKey(
                idempotencyKey, requestPath, requestMethod
        );
        
        if (existingKey.isPresent()) {
            IdempotencyKey key = existingKey.get();
            
            // If still processing, return 409 Conflict with retry-after
            if (key.isProcessing()) {
                if (response != null) {
                    response.setHeader("Retry-After", "5"); // Retry after 5 seconds
                }
                return buildErrorResponse(
                        HttpStatus.CONFLICT,
                        "Request is already being processed. Please retry after a few seconds.",
                        request,
                        response
                );
            }
            
            // If completed, return cached response
            if (key.isCompleted()) {
                log.debug("Returning cached response for idempotency key: {}", idempotencyKey);
                return buildCachedResponse(key, response);
            }
        }
        
        // Get current user context
        UUID userId = null;
        UUID businessId = null;
        try {
            userId = securityUtils.getCurrentUserId();
            businessId = securityUtils.getCurrentBusinessId();
        } catch (Exception e) {
            log.debug("Could not extract user/business context: {}", e.getMessage());
        }
        
        // Extract request body for fingerprinting
        Object requestBody = extractRequestBody(joinPoint.getArgs());
        
        // Create new idempotency key record
        IdempotencyKey newKey;
        try {
            newKey = idempotencyService.createIdempotencyKey(
                    idempotencyKey, requestPath, requestMethod,
                    requestBody, businessId, userId, traceId
            );
        } catch (IdempotencyConflictException e) {
            // Race condition: another thread created the key
            return buildErrorResponse(
                    HttpStatus.CONFLICT,
                    "Duplicate request detected. Please check the status of your previous request.",
                    request,
                    response
            );
        }
        
        // Proceed with the actual operation
        try {
            Object result = joinPoint.proceed();
            
            // Record success
            if (result instanceof ResponseEntity) {
                ResponseEntity<?> responseEntity = (ResponseEntity<?>) result;
                Map<String, String> headers = new HashMap<>();
                responseEntity.getHeaders().forEach((name, values) -> {
                    if (!values.isEmpty()) {
                        headers.put(name, values.get(0));
                    }
                });
                
                idempotencyService.recordSuccess(
                        newKey.getId(),
                        responseEntity.getStatusCode().value(),
                        responseEntity.getBody(),
                        headers
                );
            }
            
            return result;
        } catch (Exception e) {
            // Record failure
            idempotencyService.recordFailure(
                    newKey.getId(),
                    e.getClass().getSimpleName(),
                    e.getMessage()
            );
            throw e;
        }
    }
    
    /**
     * Extract request body from method arguments
     */
    private Object extractRequestBody(Object[] args) {
        // Find the first non-primitive argument (likely the request body)
        for (Object arg : args) {
            if (arg != null && !isPrimitiveOrWrapper(arg.getClass())) {
                return arg;
            }
        }
        return null;
    }
    
    /**
     * Check if class is primitive or wrapper
     */
    private boolean isPrimitiveOrWrapper(Class<?> clazz) {
        return clazz.isPrimitive() ||
               clazz == String.class ||
               clazz == Integer.class ||
               clazz == Long.class ||
               clazz == Double.class ||
               clazz == Float.class ||
               clazz == Boolean.class ||
               clazz == UUID.class;
    }
    
    /**
     * Build cached response from stored idempotency key
     */
    private ResponseEntity<?> buildCachedResponse(IdempotencyKey key, HttpServletResponse response) {
        try {
            Object body = key.getResponseBody() != null 
                    ? objectMapper.readValue(key.getResponseBody(), Object.class)
                    : null;
            
            HttpStatus status = HttpStatus.valueOf(key.getResponseStatus());
            
            // Add header to indicate this is a cached response
            if (response != null) {
                response.setHeader("X-Idempotency-Cached", "true");
                response.setHeader(TRACE_ID_HEADER, key.getTraceId());
            }
            
            return ResponseEntity.status(status).body(body);
        } catch (Exception e) {
            log.error("Failed to deserialize cached response", e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
        }
    }
    
    /**
     * Build error response using Problem+JSON format
     */
    private ResponseEntity<ProblemDetail> buildErrorResponse(
            HttpStatus status,
            String message,
            HttpServletRequest request,
            HttpServletResponse response
    ) {
        String traceId = request.getHeader(TRACE_ID_HEADER);
        if (traceId == null || traceId.trim().isEmpty()) {
            traceId = UUID.randomUUID().toString();
        }
        
        ProblemDetail problem = ProblemDetail.clientError(
                status.getReasonPhrase(),
                message,
                status.value(),
                traceId
        );
        problem.setPath(request.getRequestURI());
        problem.setMethod(request.getMethod());
        
        if (response != null) {
            response.setHeader(TRACE_ID_HEADER, traceId);
        }
        
        return ResponseEntity.status(status).body(problem);
    }
}

