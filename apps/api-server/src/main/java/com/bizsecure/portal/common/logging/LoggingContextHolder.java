package com.bizsecure.portal.common.logging;

import org.slf4j.MDC;

import java.util.UUID;

/**
 * Logging Context Holder
 * Manages structured logging context via SLF4J MDC (Mapped Diagnostic Context)
 * 
 * Enterprise observability pattern: All logs include correlation metadata
 * for distributed tracing and debugging
 */
public class LoggingContextHolder {
    
    // MDC Keys
    public static final String TRACE_ID = "traceId";
    public static final String SPAN_ID = "spanId";
    public static final String BUSINESS_ID = "businessId";
    public static final String USER_ID = "userId";
    public static final String REQUEST_METHOD = "requestMethod";
    public static final String REQUEST_PATH = "requestPath";
    public static final String CLIENT_IP = "clientIp";
    
    /**
     * Set trace ID for distributed tracing
     */
    public static void setTraceId(String traceId) {
        MDC.put(TRACE_ID, traceId);
    }
    
    /**
     * Get current trace ID
     */
    public static String getTraceId() {
        return MDC.get(TRACE_ID);
    }
    
    /**
     * Set span ID for trace hierarchy
     */
    public static void setSpanId(String spanId) {
        MDC.put(SPAN_ID, spanId);
    }
    
    /**
     * Get current span ID
     */
    public static String getSpanId() {
        return MDC.get(SPAN_ID);
    }
    
    /**
     * Set business (tenant) ID
     */
    public static void setBusinessId(UUID businessId) {
        if (businessId != null) {
            MDC.put(BUSINESS_ID, businessId.toString());
        }
    }
    
    /**
     * Get current business ID
     */
    public static String getBusinessId() {
        return MDC.get(BUSINESS_ID);
    }
    
    /**
     * Set user ID
     */
    public static void setUserId(UUID userId) {
        if (userId != null) {
            MDC.put(USER_ID, userId.toString());
        }
    }
    
    /**
     * Get current user ID
     */
    public static String getUserId() {
        return MDC.get(USER_ID);
    }
    
    /**
     * Set request method
     */
    public static void setRequestMethod(String method) {
        if (method != null) {
            MDC.put(REQUEST_METHOD, method);
        }
    }
    
    /**
     * Set request path
     */
    public static void setRequestPath(String path) {
        if (path != null) {
            MDC.put(REQUEST_PATH, path);
        }
    }
    
    /**
     * Get current request path
     */
    public static String getRequestPath() {
        return MDC.get(REQUEST_PATH);
    }
    
    /**
     * Get current request method
     */
    public static String getRequestMethod() {
        return MDC.get(REQUEST_METHOD);
    }
    
    /**
     * Set client IP
     */
    public static void setClientIp(String ip) {
        if (ip != null) {
            MDC.put(CLIENT_IP, ip);
        }
    }
    
    /**
     * Clear all logging context (MUST be called after each request)
     */
    public static void clear() {
        MDC.clear();
    }
    
    /**
     * Clear specific key
     */
    public static void remove(String key) {
        MDC.remove(key);
    }
    
    /**
     * Initialize trace context if not already set
     */
    public static String ensureTraceId() {
        String traceId = getTraceId();
        if (traceId == null || traceId.trim().isEmpty()) {
            traceId = UUID.randomUUID().toString();
            setTraceId(traceId);
        }
        return traceId;
    }
    
    /**
     * Initialize span context if not already set
     */
    public static String ensureSpanId() {
        String spanId = getSpanId();
        if (spanId == null || spanId.trim().isEmpty()) {
            spanId = UUID.randomUUID().toString();
            setSpanId(spanId);
        }
        return spanId;
    }
}

