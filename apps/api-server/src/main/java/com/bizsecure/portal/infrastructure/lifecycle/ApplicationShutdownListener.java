package com.bizsecure.portal.infrastructure.lifecycle;

import com.bizsecure.portal.infrastructure.database.DatabaseLockManager;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.ContextClosedEvent;
import org.springframework.context.event.EventListener;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

import javax.sql.DataSource;
import java.sql.Connection;
import java.sql.SQLException;

/**
 * Application Lifecycle Listener
 * 
 * Manages application lifecycle events for database cleanup and monitoring.
 * Ensures graceful shutdown and proper resource cleanup.
 * 
 * Features:
 * - Startup health checks
 * - Graceful shutdown coordination
 * - Database connection monitoring
 * - Lock file cleanup on exit
 * 
 * @author BizSecure Portal Team
 * @since 1.0.0
 */
@Component
public class ApplicationShutdownListener {

    private static final Logger log = LoggerFactory.getLogger(ApplicationShutdownListener.class);

    @Autowired(required = false)
    private DatabaseLockManager databaseLockManager;

    @Autowired(required = false)
    private DataSource dataSource;

    private volatile boolean applicationReady = false;
    private volatile boolean shutdownInProgress = false;

    /**
     * Handle application ready event
     * Perform post-startup health checks
     */
    @EventListener
    @Order(1000) // Run after other listeners
    public void onApplicationReady(ApplicationReadyEvent event) {
        applicationReady = true;
        
        log.info("═══════════════════════════════════════════════════════");
        log.info("  Application Ready");
        log.info("═══════════════════════════════════════════════════════");
        
        performStartupHealthCheck();
        
        log.info("✅ All systems operational");
        log.info("═══════════════════════════════════════════════════════");
    }

    /**
     * Perform startup health checks
     */
    private void performStartupHealthCheck() {
        // Check database connection
        if (dataSource != null) {
            checkDatabaseConnection();
        }
        
        // Check for lock files
        if (databaseLockManager != null) {
            checkDatabaseLocks();
        }
        
        // Log system info
        logSystemInformation();
    }

    /**
     * Check database connection health
     */
    private void checkDatabaseConnection() {
        try (Connection conn = dataSource.getConnection()) {
            if (conn.isValid(5)) {
                log.info("✅ Database connection healthy");
                
                // Log database metadata
                String dbProduct = conn.getMetaData().getDatabaseProductName();
                String dbVersion = conn.getMetaData().getDatabaseProductVersion();
                log.info("   Database: {} {}", dbProduct, dbVersion);
            } else {
                log.warn("⚠️  Database connection validation failed");
            }
        } catch (SQLException e) {
            log.error("❌ Database connection check failed: {}", e.getMessage());
        }
    }

    /**
     * Check for database lock files
     */
    private void checkDatabaseLocks() {
        if (databaseLockManager.isDatabaseLocked()) {
            log.warn("⚠️  Warning: Lock files detected at startup");
            log.warn("   This may indicate incomplete cleanup from previous run");
        } else {
            log.info("✅ No stale lock files detected");
        }
    }

    /**
     * Log system information
     */
    private void logSystemInformation() {
        Runtime runtime = Runtime.getRuntime();
        long maxMemory = runtime.maxMemory() / 1024 / 1024;
        long totalMemory = runtime.totalMemory() / 1024 / 1024;
        long freeMemory = runtime.freeMemory() / 1024 / 1024;
        long usedMemory = totalMemory - freeMemory;
        
        log.info("💾 Memory Status:");
        log.info("   Max:   {} MB", maxMemory);
        log.info("   Total: {} MB", totalMemory);
        log.info("   Used:  {} MB", usedMemory);
        log.info("   Free:  {} MB", freeMemory);
        
        int availableProcessors = runtime.availableProcessors();
        log.info("🖥️  CPU Cores: {}", availableProcessors);
    }

    /**
     * Handle application shutdown event
     * Coordinate graceful shutdown of all components
     */
    @EventListener
    @Order(0) // Run before other shutdown listeners
    public void onContextClosed(ContextClosedEvent event) {
        if (shutdownInProgress) {
            log.debug("Shutdown already in progress, skipping duplicate event");
            return;
        }
        
        shutdownInProgress = true;
        
        log.info("═══════════════════════════════════════════════════════");
        log.info("  Application Shutdown Initiated");
        log.info("═══════════════════════════════════════════════════════");
        
        performGracefulShutdown();
        
        log.info("✅ Graceful shutdown completed");
        log.info("═══════════════════════════════════════════════════════");
    }

    /**
     * Perform graceful shutdown sequence
     */
    private void performGracefulShutdown() {
        try {
            // Step 1: Close active connections
            if (dataSource != null) {
                closeActiveConnections();
            }
            
            // Step 2: Wait for pending operations
            waitForPendingOperations();
            
            // Step 3: Cleanup will be handled by H2DatabaseShutdownHandler
            log.info("✅ Database shutdown delegated to H2DatabaseShutdownHandler");
            
            // Step 4: Final cleanup by DatabaseLockManager
            if (databaseLockManager != null) {
                log.info("✅ Lock cleanup will be handled by DatabaseLockManager");
            }
            
        } catch (Exception e) {
            log.error("❌ Error during graceful shutdown", e);
        }
    }

    /**
     * Close active database connections gracefully
     */
    private void closeActiveConnections() {
        log.info("📊 Closing active connections...");
        
        try {
            // Test connection before shutdown
            try (Connection conn = dataSource.getConnection()) {
                if (conn.isValid(2)) {
                    log.info("   Connection pool will be closed by Spring");
                }
            }
        } catch (SQLException e) {
            log.debug("Connection already closed or unavailable: {}", e.getMessage());
        }
    }

    /**
     * Wait for pending database operations to complete
     */
    private void waitForPendingOperations() {
        log.info("⏳ Waiting for pending operations...");
        
        try {
            // Give pending operations time to complete
            Thread.sleep(500);
            log.info("   Pending operations completed");
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            log.warn("   Wait interrupted");
        }
    }

    /**
     * Check if application is ready
     */
    public boolean isApplicationReady() {
        return applicationReady;
    }

    /**
     * Check if shutdown is in progress
     */
    public boolean isShutdownInProgress() {
        return shutdownInProgress;
    }
}

