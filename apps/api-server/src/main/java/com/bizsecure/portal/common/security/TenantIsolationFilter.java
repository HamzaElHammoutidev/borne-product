package com.bizsecure.portal.common.security;

import com.bizsecure.portal.common.error.ProblemDetail;
import com.bizsecure.portal.security.SecurityUtils;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.*;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.core.annotation.Order;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.util.UUID;

/**
 * Tenant Isolation Filter
 * Enforces X-Business-Id header validation at the service boundary
 * 
 * Enterprise tenant isolation rules:
 * 1. Header must be present for all authenticated requests (except superadmin)
 * 2. Header must be valid UUID
 * 3. Header must match user's assigned business (from JWT)
 * 4. Sets tenant context in ThreadLocal for downstream validation
 */
@Component
@Order(2) // Run after security filter
@Slf4j
@RequiredArgsConstructor
public class TenantIsolationFilter implements Filter {
    
    private final SecurityUtils securityUtils;
    private final ObjectMapper objectMapper;
    
    private static final String BUSINESS_ID_HEADER = "X-Business-Id";
    private static final String TRACE_ID_HEADER = "X-Trace-Id";
    
    // Paths that don't require tenant context
    private static final String[] EXCLUDED_PATHS = {
            "/auth/login",
            "/auth/register",
            "/auth/forgot-password",
            "/auth/reset-password",
            "/health",
            "/actuator",
            "/swagger-ui",
            "/v3/api-docs",
            "/error"
    };
    
    @Override
    public void doFilter(ServletRequest request, ServletResponse response, FilterChain chain)
            throws IOException, ServletException {
        
        HttpServletRequest httpRequest = (HttpServletRequest) request;
        HttpServletResponse httpResponse = (HttpServletResponse) response;
        
        try {
            // Skip excluded paths
            if (isExcludedPath(httpRequest.getRequestURI())) {
                chain.doFilter(request, response);
                return;
            }
            
            // Skip OPTIONS requests (CORS preflight)
            if ("OPTIONS".equalsIgnoreCase(httpRequest.getMethod())) {
                chain.doFilter(request, response);
                return;
            }
            
            // Extract business ID from header
            String businessIdHeader = httpRequest.getHeader(BUSINESS_ID_HEADER);
            
            // Check if user is authenticated (has JWT)
            boolean isAuthenticated = isUserAuthenticated();
            
            // If authenticated, validate tenant context
            if (isAuthenticated) {
                // Check if user is superadmin (superadmins can operate without business context)
                boolean isSuperAdmin = isSuperAdmin();
                
                if (!isSuperAdmin) {
                    // Regular users must provide X-Business-Id
                    if (businessIdHeader == null || businessIdHeader.trim().isEmpty()) {
                        sendTenantError(
                                httpResponse,
                                httpRequest,
                                HttpStatus.BAD_REQUEST,
                                "X-Business-Id header is required"
                        );
                        return;
                    }
                    
                    // Parse business ID
                    UUID businessId;
                    try {
                        businessId = UUID.fromString(businessIdHeader);
                    } catch (IllegalArgumentException e) {
                        sendTenantError(
                                httpResponse,
                                httpRequest,
                                HttpStatus.BAD_REQUEST,
                                "X-Business-Id must be a valid UUID"
                        );
                        return;
                    }
                    
                    // Validate that business ID matches user's assigned business
                    UUID userBusinessId = getUserBusinessId();
                    if (userBusinessId != null && !userBusinessId.equals(businessId)) {
                        log.warn("Tenant isolation breach attempt: user business={}, requested={}",
                                userBusinessId, businessId);
                        sendTenantError(
                                httpResponse,
                                httpRequest,
                                HttpStatus.FORBIDDEN,
                                "Access denied: You do not have permission to access this business"
                        );
                        return;
                    }
                    
                    // Set tenant context
                    TenantContextHolder.setTenantId(businessId);
                    log.debug("Tenant context set: businessId={}", businessId);
                } else {
                    // Superadmin: optional business ID
                    if (businessIdHeader != null && !businessIdHeader.trim().isEmpty()) {
                        try {
                            UUID businessId = UUID.fromString(businessIdHeader);
                            TenantContextHolder.setTenantId(businessId);
                            log.debug("Superadmin tenant context set: businessId={}", businessId);
                        } catch (IllegalArgumentException e) {
                            // Invalid UUID - skip setting context
                            log.warn("Invalid X-Business-Id format for superadmin: {}", businessIdHeader);
                        }
                    }
                }
            }
            
            // Continue filter chain
            chain.doFilter(request, response);
            
        } finally {
            // CRITICAL: Always clear tenant context to prevent thread pool leakage
            TenantContextHolder.clear();
        }
    }
    
    /**
     * Check if path is excluded from tenant validation
     */
    private boolean isExcludedPath(String path) {
        for (String excluded : EXCLUDED_PATHS) {
            if (path.startsWith(excluded)) {
                return true;
            }
        }
        return false;
    }
    
    /**
     * Check if user is authenticated
     */
    private boolean isUserAuthenticated() {
        try {
            securityUtils.getCurrentUserId();
            return true;
        } catch (Exception e) {
            return false;
        }
    }
    
    /**
     * Check if current user is superadmin
     */
    private boolean isSuperAdmin() {
        try {
            String role = securityUtils.getCurrentUserRole();
            return role != null && role.contains("SUPERADMIN");
        } catch (Exception e) {
            return false;
        }
    }
    
    /**
     * Get user's assigned business ID from JWT
     */
    private UUID getUserBusinessId() {
        try {
            return securityUtils.getCurrentUserBusinessId();
        } catch (Exception e) {
            return null;
        }
    }
    
    /**
     * Send tenant isolation error response using Problem+JSON
     */
    private void sendTenantError(
            HttpServletResponse response,
            HttpServletRequest request,
            HttpStatus status,
            String message
    ) throws IOException {
        
        String traceId = request.getHeader(TRACE_ID_HEADER);
        if (traceId == null || traceId.trim().isEmpty()) {
            traceId = UUID.randomUUID().toString();
        }
        
        ProblemDetail problem;
        if (status == HttpStatus.FORBIDDEN) {
            problem = ProblemDetail.forbidden(message, traceId);
        } else {
            problem = ProblemDetail.clientError(
                    status.getReasonPhrase(),
                    message,
                    status.value(),
                    traceId
            );
        }
        
        problem.setPath(request.getRequestURI());
        problem.setMethod(request.getMethod());
        
        response.setStatus(status.value());
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        response.setHeader(TRACE_ID_HEADER, traceId);
        response.getWriter().write(objectMapper.writeValueAsString(problem));
    }
}

