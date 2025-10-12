package com.bizsecure.portal.common.logging;

import com.bizsecure.portal.common.security.TenantContextHolder;
import com.bizsecure.portal.security.SecurityUtils;
import jakarta.servlet.*;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.util.UUID;

/**
 * Logging Context Filter
 * Populates SLF4J MDC with structured logging metadata for enterprise observability
 * 
 * Enriches all logs with:
 * - traceId: W3C trace context or generated UUID
 * - spanId: Current span for trace hierarchy
 * - businessId: Tenant context
 * - userId: Authenticated user
 * - requestMethod: HTTP method
 * - requestPath: Request URI
 * - clientIp: Client IP address
 */
@Component
@Order(1) // Run before security and tenant filters
@Slf4j
@RequiredArgsConstructor
public class LoggingContextFilter implements Filter {
    
    private final SecurityUtils securityUtils;
    
    private static final String TRACE_PARENT_HEADER = "traceparent";
    private static final String TRACE_ID_HEADER = "X-Trace-Id";
    private static final String SPAN_ID_HEADER = "X-Span-Id";
    
    @Override
    public void doFilter(ServletRequest request, ServletResponse response, FilterChain chain)
            throws IOException, ServletException {
        
        HttpServletRequest httpRequest = (HttpServletRequest) request;
        HttpServletResponse httpResponse = (HttpServletResponse) response;
        
        try {
            // Extract or generate trace ID
            String traceId = extractTraceId(httpRequest);
            LoggingContextHolder.setTraceId(traceId);
            
            // Extract or generate span ID
            String spanId = extractSpanId(httpRequest);
            LoggingContextHolder.setSpanId(spanId);
            
            // Add trace headers to response for client correlation
            httpResponse.setHeader(TRACE_ID_HEADER, traceId);
            httpResponse.setHeader(SPAN_ID_HEADER, spanId);
            
            // Set request metadata
            LoggingContextHolder.setRequestMethod(httpRequest.getMethod());
            LoggingContextHolder.setRequestPath(httpRequest.getRequestURI());
            LoggingContextHolder.setClientIp(getClientIp(httpRequest));
            
            // Extract user and business context (will be set after authentication)
            // We do this in a try-catch because authentication might not be available yet
            try {
                UUID userId = securityUtils.getCurrentUserId();
                LoggingContextHolder.setUserId(userId);
            } catch (Exception e) {
                // User not authenticated yet - that's fine
            }
            
            try {
                UUID businessId = TenantContextHolder.getTenantId();
                if (businessId != null) {
                    LoggingContextHolder.setBusinessId(businessId);
                }
            } catch (Exception e) {
                // Business context not set yet - that's fine
            }
            
            // Log request start
            if (log.isDebugEnabled()) {
                log.debug("Request started: {} {}", 
                        httpRequest.getMethod(), 
                        httpRequest.getRequestURI());
            }
            
            long startTime = System.currentTimeMillis();
            
            try {
                chain.doFilter(request, response);
            } finally {
                // Log request completion with timing
                long duration = System.currentTimeMillis() - startTime;
                
                if (log.isDebugEnabled()) {
                    log.debug("Request completed: {} {} - status={} duration={}ms",
                            httpRequest.getMethod(),
                            httpRequest.getRequestURI(),
                            httpResponse.getStatus(),
                            duration);
                }
                
                // Log slow requests as warnings
                if (duration > 1000) { // > 1 second
                    log.warn("Slow request detected: {} {} took {}ms",
                            httpRequest.getMethod(),
                            httpRequest.getRequestURI(),
                            duration);
                }
            }
            
        } finally {
            // CRITICAL: Clear logging context to prevent thread pool leakage
            LoggingContextHolder.clear();
        }
    }
    
    /**
     * Extract trace ID from W3C traceparent header or X-Trace-Id header
     * W3C traceparent format: version-trace_id-parent_id-flags
     * Example: 00-0af7651916cd43dd8448eb211c80319c-b7ad6b7169203331-01
     */
    private String extractTraceId(HttpServletRequest request) {
        // Try W3C traceparent first
        String traceParent = request.getHeader(TRACE_PARENT_HEADER);
        if (traceParent != null && !traceParent.isEmpty()) {
            String[] parts = traceParent.split("-");
            if (parts.length >= 2) {
                return parts[1]; // Extract trace-id
            }
        }
        
        // Try custom X-Trace-Id header
        String traceId = request.getHeader(TRACE_ID_HEADER);
        if (traceId != null && !traceId.isEmpty()) {
            return traceId;
        }
        
        // Generate new trace ID
        return UUID.randomUUID().toString();
    }
    
    /**
     * Extract span ID from W3C traceparent header or X-Span-Id header
     */
    private String extractSpanId(HttpServletRequest request) {
        // Try W3C traceparent first
        String traceParent = request.getHeader(TRACE_PARENT_HEADER);
        if (traceParent != null && !traceParent.isEmpty()) {
            String[] parts = traceParent.split("-");
            if (parts.length >= 3) {
                return parts[2]; // Extract parent-id (span-id)
            }
        }
        
        // Try custom X-Span-Id header
        String spanId = request.getHeader(SPAN_ID_HEADER);
        if (spanId != null && !spanId.isEmpty()) {
            return spanId;
        }
        
        // Generate new span ID
        return UUID.randomUUID().toString().substring(0, 16); // 16 chars for span
    }
    
    /**
     * Extract client IP address, handling proxy headers
     */
    private String getClientIp(HttpServletRequest request) {
        String[] headerNames = {
                "X-Forwarded-For",
                "X-Real-IP",
                "Proxy-Client-IP",
                "WL-Proxy-Client-IP",
                "HTTP_X_FORWARDED_FOR",
                "HTTP_X_FORWARDED",
                "HTTP_X_CLUSTER_CLIENT_IP",
                "HTTP_CLIENT_IP",
                "HTTP_FORWARDED_FOR",
                "HTTP_FORWARDED"
        };
        
        for (String header : headerNames) {
            String ip = request.getHeader(header);
            if (ip != null && !ip.isEmpty() && !"unknown".equalsIgnoreCase(ip)) {
                // X-Forwarded-For can contain multiple IPs, take the first one
                if (ip.contains(",")) {
                    ip = ip.split(",")[0].trim();
                }
                return ip;
            }
        }
        
        return request.getRemoteAddr();
    }
}

