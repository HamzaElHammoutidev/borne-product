package com.bizsecure.portal.infrastructure.database;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

import jakarta.annotation.PostConstruct;
import jakarta.annotation.PreDestroy;
import java.io.File;
import java.io.IOException;
import java.nio.file.*;
import java.util.ArrayList;
import java.util.List;

/**
 * Enterprise-grade Database Lock Manager
 * 
 * Automatically detects and cleans up H2 database lock files to prevent
 * "file is locked" errors when the application crashes or doesn't shut down cleanly.
 * 
 * Features:
 * - Automatic lock file detection and cleanup on startup
 * - Graceful cleanup on shutdown
 * - Support for multiple database files
 * - Comprehensive logging for troubleshooting
 * - Configurable via application properties
 * 
 * @author BizSecure Portal Team
 * @since 1.0.0
 */
@Component
@ConditionalOnProperty(name = "spring.datasource.driver-class-name", havingValue = "org.h2.Driver")
public class DatabaseLockManager {

    private static final Logger log = LoggerFactory.getLogger(DatabaseLockManager.class);
    
    @Value("${spring.datasource.url:}")
    private String databaseUrl;
    
    @Value("${app.database.auto-cleanup-locks:true}")
    private boolean autoCleanupLocks;
    
    private Path databaseDirectory;
    private List<String> databaseFileNames;

    /**
     * Initialize the lock manager and perform startup cleanup
     */
    @PostConstruct
    public void initialize() {
        if (!autoCleanupLocks) {
            log.info("Database lock auto-cleanup is disabled");
            return;
        }

        try {
            extractDatabasePath();
            performStartupCleanup();
            logDatabaseConfiguration();
        } catch (Exception e) {
            log.error("Failed to initialize DatabaseLockManager", e);
            // Don't throw - allow application to start
        }
    }

    /**
     * Extract database path from JDBC URL
     */
    private void extractDatabasePath() {
        if (databaseUrl == null || !databaseUrl.startsWith("jdbc:h2:file:")) {
            log.warn("Database URL is not file-based H2, skipping lock management");
            return;
        }

        // Parse: jdbc:h2:file:./data/bizsecure-dev-db;...
        String filePath = databaseUrl.substring("jdbc:h2:file:".length());
        
        // Remove connection parameters
        int paramIndex = filePath.indexOf(';');
        if (paramIndex > 0) {
            filePath = filePath.substring(0, paramIndex);
        }

        File dbFile = new File(filePath);
        databaseDirectory = dbFile.getParentFile().toPath();
        String baseFileName = dbFile.getName();
        
        databaseFileNames = new ArrayList<>();
        databaseFileNames.add(baseFileName);
        
        log.info("Detected database directory: {}", databaseDirectory.toAbsolutePath());
        log.info("Detected database base name: {}", baseFileName);
    }

    /**
     * Perform comprehensive startup cleanup of lock files
     */
    private void performStartupCleanup() {
        if (databaseDirectory == null || !Files.exists(databaseDirectory)) {
            log.warn("Database directory does not exist: {}", databaseDirectory);
            return;
        }

        log.info("=================================================");
        log.info("  Database Lock Cleanup - Startup");
        log.info("=================================================");

        try {
            int lockFilesRemoved = 0;
            int traceFilesRemoved = 0;

            // Scan directory for lock and trace files
            try (DirectoryStream<Path> stream = Files.newDirectoryStream(databaseDirectory)) {
                for (Path file : stream) {
                    String fileName = file.getFileName().toString();
                    
                    // Remove .lock.db files
                    if (fileName.endsWith(".lock.db")) {
                        if (removeLockFile(file)) {
                            lockFilesRemoved++;
                        }
                    }
                    
                    // Remove .trace.db files (optional - contains error traces)
                    if (fileName.endsWith(".trace.db")) {
                        if (removeTraceFile(file)) {
                            traceFilesRemoved++;
                        }
                    }
                }
            }

            log.info("Cleanup Results:");
            log.info("  - Lock files removed: {}", lockFilesRemoved);
            log.info("  - Trace files removed: {}", traceFilesRemoved);
            
            if (lockFilesRemoved > 0) {
                log.warn("⚠️  Removed {} stale lock file(s). Previous instance may have crashed.", lockFilesRemoved);
            } else {
                log.info("✅ No stale lock files found - clean startup");
            }
            
            log.info("=================================================");

        } catch (IOException e) {
            log.error("Error during startup cleanup", e);
        }
    }

    /**
     * Remove a lock file with proper error handling
     */
    private boolean removeLockFile(Path lockFile) {
        try {
            Files.deleteIfExists(lockFile);
            log.info("  ✓ Removed lock file: {}", lockFile.getFileName());
            return true;
        } catch (IOException e) {
            log.error("  ✗ Failed to remove lock file: {} - {}", lockFile.getFileName(), e.getMessage());
            return false;
        }
    }

    /**
     * Remove a trace file with proper error handling
     */
    private boolean removeTraceFile(Path traceFile) {
        try {
            Files.deleteIfExists(traceFile);
            log.debug("  ✓ Removed trace file: {}", traceFile.getFileName());
            return true;
        } catch (IOException e) {
            log.warn("  ✗ Failed to remove trace file: {} - {}", traceFile.getFileName(), e.getMessage());
            return false;
        }
    }

    /**
     * Log database configuration for troubleshooting
     */
    private void logDatabaseConfiguration() {
        if (databaseUrl.contains("AUTO_SERVER=TRUE")) {
            log.info("✅ H2 AUTO_SERVER mode is enabled - supports concurrent access");
        } else {
            log.warn("⚠️  H2 AUTO_SERVER mode is disabled - only single process access allowed");
        }

        if (databaseUrl.contains("FILE_LOCK=FS")) {
            log.info("✅ Using file system locking (FILE_LOCK=FS)");
        }

        if (databaseUrl.contains("LOCK_TIMEOUT")) {
            String timeout = extractParameter(databaseUrl, "LOCK_TIMEOUT");
            log.info("✅ Lock timeout configured: {} ms", timeout);
        }
    }

    /**
     * Extract parameter value from JDBC URL
     */
    private String extractParameter(String url, String paramName) {
        int index = url.indexOf(paramName + "=");
        if (index < 0) return "not set";
        
        int start = index + paramName.length() + 1;
        int end = url.indexOf(';', start);
        if (end < 0) end = url.length();
        
        return url.substring(start, end);
    }

    /**
     * Cleanup on application shutdown
     */
    @PreDestroy
    public void cleanup() {
        if (!autoCleanupLocks || databaseDirectory == null) {
            return;
        }

        log.info("=================================================");
        log.info("  Database Lock Cleanup - Shutdown");
        log.info("=================================================");
        
        // Note: Lock files should be automatically removed by H2 on clean shutdown
        // This is just a safety net for any remaining files
        
        try {
            Thread.sleep(1000); // Give H2 time to clean up
            
            try (DirectoryStream<Path> stream = Files.newDirectoryStream(databaseDirectory, "*.lock.db")) {
                for (Path lockFile : stream) {
                    log.warn("  ⚠️  Stale lock file found during shutdown: {}", lockFile.getFileName());
                    removeLockFile(lockFile);
                }
            }
            
            log.info("✅ Shutdown cleanup completed");
            log.info("=================================================");
            
        } catch (Exception e) {
            log.error("Error during shutdown cleanup", e);
        }
    }

    /**
     * Manually trigger lock cleanup (for administrative use)
     */
    public void manualCleanup() {
        log.info("Manual lock cleanup triggered");
        performStartupCleanup();
    }

    /**
     * Check if database is currently locked
     */
    public boolean isDatabaseLocked() {
        if (databaseDirectory == null) {
            return false;
        }

        try (DirectoryStream<Path> stream = Files.newDirectoryStream(databaseDirectory, "*.lock.db")) {
            return stream.iterator().hasNext();
        } catch (IOException e) {
            log.error("Error checking for lock files", e);
            return false;
        }
    }
}

