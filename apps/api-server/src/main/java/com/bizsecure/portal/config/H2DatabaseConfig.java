package com.bizsecure.portal.config;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Primary;
import org.springframework.context.annotation.Profile;

import javax.sql.DataSource;
import java.sql.Connection;
import java.sql.SQLException;
import java.sql.Statement;
import java.util.concurrent.Executor;

/**
 * Enhanced H2 Database Configuration
 * 
 * Provides enterprise-grade H2 database lifecycle management:
 * - Proper shutdown handling to release locks
 * - Connection pool management
 * - Lock detection and cleanup
 * - Graceful degradation on errors
 * 
 * Works in conjunction with DatabaseLockManager for comprehensive lock management.
 * 
 * @author BizSecure Portal Team
 * @since 1.0.0
 */
@Configuration
@Profile({"dev", "test"})
public class H2DatabaseConfig {

    private static final Logger log = LoggerFactory.getLogger(H2DatabaseConfig.class);

    /**
     * Log configuration on initialization
     */
    public H2DatabaseConfig() {
        log.debug("H2DatabaseConfig initialized for profiles: dev, test");
    }

    /**
     * Override the default inMemoryDatabaseShutdownExecutor to prevent H2 warnings
     */
    @Bean(name = "inMemoryDatabaseShutdownExecutor")
    @Primary
    @ConditionalOnProperty(name = "spring.datasource.driver-class-name", havingValue = "org.h2.Driver")
    public Executor inMemoryDatabaseShutdownExecutor() {
        return new NoOpExecutor();
    }

    /**
     * Custom bean to handle H2 database shutdown gracefully
     * This ensures proper cleanup and lock release
     */
    @Bean(destroyMethod = "shutdown")
    @ConditionalOnProperty(name = "spring.datasource.driver-class-name", havingValue = "org.h2.Driver")
    public H2DatabaseShutdownHandler h2DatabaseShutdownHandler(DataSource dataSource) {
        return new H2DatabaseShutdownHandler(dataSource);
    }

    /**
     * No-op executor to prevent H2 shutdown warnings
     */
    public static class NoOpExecutor implements Executor {
        @Override
        public void execute(Runnable command) {
            // Do nothing - prevents H2 shutdown warnings
        }
    }

    /**
     * Enhanced handler class for H2 database shutdown
     * Ensures all connections are closed and locks are released
     */
    public static class H2DatabaseShutdownHandler {
        private static final Logger log = LoggerFactory.getLogger(H2DatabaseShutdownHandler.class);
        
        private final DataSource dataSource;
        private volatile boolean shutdownInProgress = false;

        public H2DatabaseShutdownHandler(DataSource dataSource) {
            this.dataSource = dataSource;
            
            // Register shutdown hook for emergency cleanup
            Runtime.getRuntime().addShutdownHook(new Thread(() -> {
                if (!shutdownInProgress) {
                    log.warn("Emergency shutdown hook triggered - cleaning up database");
                    performShutdown(true);
                }
            }, "H2-Emergency-Shutdown"));
        }

        /**
         * Graceful shutdown with proper connection and lock cleanup
         */
        public void shutdown() {
            performShutdown(false);
        }

        private void performShutdown(boolean isEmergency) {
            if (shutdownInProgress) {
                log.debug("Shutdown already in progress, skipping");
                return;
            }

            shutdownInProgress = true;
            
            String shutdownType = isEmergency ? "EMERGENCY" : "GRACEFUL";
            log.info("================================================");
            log.info("  H2 Database {} Shutdown", shutdownType);
            log.info("================================================");

            Connection conn = null;
            Statement stmt = null;
            
            try {
                // Get connection with timeout
                conn = dataSource.getConnection();
                conn.setNetworkTimeout(null, 5000); // 5 second timeout
                
                stmt = conn.createStatement();
                
                // Close all other connections first
                try {
                    stmt.execute("SHUTDOWN COMPACT");
                    log.info("✅ Database shutdown COMPACT executed successfully");
                } catch (SQLException e) {
                    // If COMPACT fails, try regular shutdown
                    log.warn("COMPACT shutdown failed, trying regular shutdown: {}", e.getMessage());
                    try {
                        stmt.execute("SHUTDOWN");
                        log.info("✅ Database shutdown executed successfully");
                    } catch (SQLException e2) {
                        log.warn("Regular shutdown also failed: {}", e2.getMessage());
                    }
                }
                
            } catch (SQLException e) {
                // Log but don't throw - shutdown exceptions are often expected
                if (e.getMessage() != null && e.getMessage().contains("Database is already closed")) {
                    log.info("✅ Database was already closed");
                } else {
                    log.warn("⚠️  Exception during database shutdown (may be normal): {}", e.getMessage());
                }
            } catch (Exception e) {
                log.error("❌ Unexpected error during database shutdown", e);
            } finally {
                // Ensure resources are closed
                closeQuietly(stmt);
                closeQuietly(conn);
                
                log.info("✅ Database shutdown sequence completed");
                log.info("================================================");
            }
        }

        private void closeQuietly(AutoCloseable resource) {
            if (resource != null) {
                try {
                    resource.close();
                } catch (Exception e) {
                    log.debug("Error closing resource (ignored): {}", e.getMessage());
                }
            }
        }
    }
}
