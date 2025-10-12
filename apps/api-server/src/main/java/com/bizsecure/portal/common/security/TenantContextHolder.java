package com.bizsecure.portal.common.security;

import java.util.UUID;

/**
 * Thread-local holder for tenant context
 * Enterprise-level tenant isolation via ThreadLocal pattern
 * 
 * CRITICAL: Must be cleared after each request to prevent leakage across threads in servlet containers
 */
public class TenantContextHolder {
    
    private static final ThreadLocal<UUID> TENANT_CONTEXT = new ThreadLocal<>();
    
    /**
     * Set the current tenant (business) ID for this thread/request
     */
    public static void setTenantId(UUID tenantId) {
        TENANT_CONTEXT.set(tenantId);
    }
    
    /**
     * Get the current tenant ID
     * 
     * @return UUID or null if no tenant context set
     */
    public static UUID getTenantId() {
        return TENANT_CONTEXT.get();
    }
    
    /**
     * Check if tenant context is set
     */
    public static boolean hasTenantContext() {
        return TENANT_CONTEXT.get() != null;
    }
    
    /**
     * Clear tenant context (MUST be called after each request)
     */
    public static void clear() {
        TENANT_CONTEXT.remove();
    }
    
    /**
     * Validate that a given business ID matches the current tenant context
     * 
     * @throws TenantMismatchException if businessId doesn't match current tenant
     */
    public static void validateTenantAccess(UUID businessId) {
        UUID currentTenant = getTenantId();
        
        if (currentTenant == null) {
            throw new TenantMismatchException("No tenant context available");
        }
        
        if (!currentTenant.equals(businessId)) {
            throw new TenantMismatchException(
                    String.format("Access denied: Tenant mismatch (current=%s, requested=%s)",
                            currentTenant, businessId)
            );
        }
    }
}

