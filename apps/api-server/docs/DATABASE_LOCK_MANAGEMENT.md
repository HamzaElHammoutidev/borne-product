# H2 Database Lock Management System

## Enterprise-Grade Solution for H2 Lock Issues

**Version:** 1.0.0  
**Last Updated:** 2024-10-09  
**Status:** ✅ Production Ready

---

## 📋 Table of Contents

- [Overview](#overview)
- [Problem Statement](#problem-statement)
- [Solution Architecture](#solution-architecture)
- [Quick Start](#quick-start)
- [Components](#components)
- [Scripts](#scripts)
- [Configuration](#configuration)
- [Troubleshooting](#troubleshooting)
- [Best Practices](#best-practices)

---

## 🎯 Overview

This document describes the enterprise-grade H2 database lock management system implemented for the BizSecure Portal. The system automatically detects, prevents, and resolves database lock issues that can occur when:

- Multiple application instances try to access the same database
- The application crashes or is forcefully terminated
- Development workflow involves frequent restarts
- Lock files are not properly cleaned up

### Key Features

✅ **Automatic Lock Detection** - Detects lock files on startup  
✅ **Graceful Cleanup** - Removes stale locks automatically  
✅ **Concurrent Access** - Supports multiple instances via AUTO_SERVER mode  
✅ **Health Monitoring** - Comprehensive startup and shutdown checks  
✅ **Production Ready** - Enterprise-grade error handling and logging  
✅ **Zero Configuration** - Works out of the box with sensible defaults

---

## ❌ Problem Statement

### The H2 Lock Error

```
Caused by: org.h2.mvstore.MVStoreException: The file is locked: 
/path/to/bizsecure-dev-db.mv.db [2.2.224/7]
```

### Root Causes

1. **Incomplete Shutdown** - Application crashed without releasing locks
2. **Multiple Instances** - Two instances trying to access the same database
3. **IDE Issues** - IDE running background processes holding locks
4. **File System Delays** - Operating system delays in releasing file locks

---

## 🏗️ Solution Architecture

### Multi-Layer Defense Strategy

```
┌─────────────────────────────────────────────────────────┐
│                   Application Layer                      │
├─────────────────────────────────────────────────────────┤
│  1. ApplicationShutdownListener                         │
│     └─ Coordinates graceful shutdown                    │
│                                                          │
│  2. H2DatabaseConfig                                    │
│     ├─ H2DatabaseShutdownHandler                       │
│     └─ Emergency shutdown hook                          │
│                                                          │
│  3. DatabaseLockManager                                 │
│     ├─ Automatic lock detection                        │
│     ├─ Startup cleanup                                  │
│     └─ Shutdown cleanup                                 │
└─────────────────────────────────────────────────────────┘
┌─────────────────────────────────────────────────────────┐
│                    Script Layer                          │
├─────────────────────────────────────────────────────────┤
│  1. start-with-cleanup.sh                               │
│     └─ Enhanced startup with automatic cleanup          │
│                                                          │
│  2. db-cleanup.sh                                       │
│     └─ Manual cleanup utility                           │
│                                                          │
│  3. check-db-status.sh                                  │
│     └─ Health check and diagnostics                     │
└─────────────────────────────────────────────────────────┘
┌─────────────────────────────────────────────────────────┐
│                 Configuration Layer                      │
├─────────────────────────────────────────────────────────┤
│  application-dev.yml                                    │
│  ├─ AUTO_SERVER=TRUE (concurrent access)               │
│  ├─ FILE_LOCK=FS (file system locking)                 │
│  ├─ LOCK_TIMEOUT=10000 (10 second timeout)             │
│  └─ Enhanced HikariCP configuration                     │
└─────────────────────────────────────────────────────────┘
```

---

## 🚀 Quick Start

### Option 1: Automatic Cleanup (Recommended)

```bash
# Enhanced startup with automatic cleanup
cd apps/api-server
./scripts/start-with-cleanup.sh

# Force mode (no prompts)
./scripts/start-with-cleanup.sh --force
```

### Option 2: Manual Cleanup

```bash
# Check database status
./scripts/check-db-status.sh

# Clean up if needed
./scripts/db-cleanup.sh --force

# Start normally
mvn spring-boot:run
```

### Option 3: Emergency Recovery

```bash
# Kill all processes and clean everything
./scripts/db-cleanup.sh --force

# Verify cleanup
./scripts/check-db-status.sh

# Start fresh
./scripts/start-with-cleanup.sh --force
```

---

## 🔧 Components

### 1. DatabaseLockManager

**Location:** `src/main/java/com/bizsecure/portal/infrastructure/database/DatabaseLockManager.java`

**Responsibilities:**
- Detects database path from JDBC URL
- Scans for `.lock.db` and `.trace.db` files
- Performs automatic cleanup on startup
- Monitors database health
- Cleanup on shutdown

**Key Methods:**
```java
@PostConstruct
void initialize()           // Startup cleanup

@PreDestroy  
void cleanup()              // Shutdown cleanup

boolean isDatabaseLocked()  // Check for locks

void manualCleanup()        // Force cleanup
```

**Configuration:**
```yaml
app:
  database:
    auto-cleanup-locks: true  # Enable/disable auto-cleanup
```

### 2. H2DatabaseConfig

**Location:** `src/main/java/com/bizsecure/portal/config/H2DatabaseConfig.java`

**Features:**
- Enhanced shutdown handling
- Emergency shutdown hook
- Connection pool management
- COMPACT shutdown for optimization
- Graceful degradation

**Shutdown Sequence:**
1. Mark shutdown in progress
2. Execute `SHUTDOWN COMPACT`
3. Fallback to `SHUTDOWN` if needed
4. Close all connections
5. Release resources

### 3. ApplicationShutdownListener

**Location:** `src/main/java/com/bizsecure/portal/infrastructure/lifecycle/ApplicationShutdownListener.java`

**Features:**
- Startup health checks
- Memory and CPU monitoring
- Database connection validation
- Coordinated shutdown
- Lifecycle management

**Events Handled:**
- `ApplicationReadyEvent` - Post-startup checks
- `ContextClosedEvent` - Pre-shutdown cleanup

---

## 📜 Scripts

### start-with-cleanup.sh

**Purpose:** Enhanced startup with automatic cleanup

**Features:**
- Pre-flight checks (Java, Maven, directory)
- Process conflict detection
- Automatic lock cleanup
- Build management
- Comprehensive logging

**Usage:**
```bash
# Normal startup
./scripts/start-with-cleanup.sh

# Force mode (no prompts)
./scripts/start-with-cleanup.sh --force

# Skip cleanup (not recommended)
./scripts/start-with-cleanup.sh --skip-cleanup

# Include tests
./scripts/start-with-cleanup.sh --with-tests
```

**Exit Codes:**
- `0` - Success
- `1` - Failure (check logs)

### db-cleanup.sh

**Purpose:** Manual database cleanup utility

**Features:**
- Interactive or force mode
- Process detection and termination
- Lock file removal
- Trace file cleanup
- Health validation

**Usage:**
```bash
# Interactive mode
./scripts/db-cleanup.sh

# Force mode (auto-confirm)
./scripts/db-cleanup.sh --force
```

**Cleanup Steps:**
1. Check for running processes
2. Stop processes (with 10s grace period)
3. Remove `.lock.db` files
4. Remove `.trace.db` files (optional)
5. Validate database health

### check-db-status.sh

**Purpose:** Database health check and diagnostics

**Features:**
- Directory validation
- Database file inspection
- Lock file detection
- Process monitoring
- Configuration validation

**Usage:**
```bash
./scripts/check-db-status.sh
```

**Exit Codes:**
- `0` - Healthy (ready to start)
- `1` - Issues detected (needs cleanup)
- `2` - Not initialized (first run)

**Output Example:**
```
============================================================
  Database Files
============================================================
✅ OK    bizsecure-dev-db.mv.db - Size: 2.3M, Modified: 2024-10-09 10:30:00

============================================================
  Lock Files
============================================================
✅ OK    No lock files detected

============================================================
  Recommendations
============================================================
✅ OK    Database is healthy - ready to start
```

---

## ⚙️ Configuration

### application-dev.yml

```yaml
spring:
  datasource:
    # Enhanced H2 configuration with lock management
    url: jdbc:h2:file:./data/bizsecure-dev-db;AUTO_SERVER=TRUE;AUTO_SERVER_PORT=9092;DB_CLOSE_ON_EXIT=FALSE;DB_CLOSE_DELAY=-1;FILE_LOCK=FS;LOCK_TIMEOUT=10000
    username: sa
    password: 
    driver-class-name: org.h2.Driver
    
    # Optimized HikariCP settings
    hikari:
      maximum-pool-size: 10
      minimum-idle: 2
      connection-timeout: 30000
      idle-timeout: 600000
      max-lifetime: 1800000
      leak-detection-threshold: 60000
```

### Configuration Parameters Explained

| Parameter | Value | Purpose |
|-----------|-------|---------|
| `AUTO_SERVER=TRUE` | true | Enables concurrent access from multiple JVMs |
| `AUTO_SERVER_PORT` | 9092 | Port for AUTO_SERVER communication |
| `DB_CLOSE_ON_EXIT` | false | Keeps DB open until explicit shutdown |
| `DB_CLOSE_DELAY` | -1 | Never auto-close (manual control) |
| `FILE_LOCK=FS` | FS | Use file system locking (reliable) |
| `LOCK_TIMEOUT` | 10000ms | Wait up to 10s for lock acquisition |

### Custom Properties

```yaml
app:
  database:
    auto-cleanup-locks: true  # Enable automatic lock cleanup
```

---

## 🔍 Troubleshooting

### Issue 1: "File is locked" Error

**Symptoms:**
```
org.h2.mvstore.MVStoreException: The file is locked
```

**Solutions:**

1. **Quick Fix:**
   ```bash
   ./scripts/db-cleanup.sh --force
   ./scripts/start-with-cleanup.sh --force
   ```

2. **Manual Fix:**
   ```bash
   # Kill running processes
   pkill -f InvoicePortalBackendApplication
   
   # Wait for locks to release
   sleep 2
   
   # Remove lock files
   rm -f apps/api-server/data/*.lock.db
   
   # Start application
   mvn spring-boot:run
   ```

3. **Nuclear Option:**
   ```bash
   # Delete entire database (⚠️ loses all data)
   rm -rf apps/api-server/data/*.db
   
   # Start fresh
   ./scripts/start-with-cleanup.sh --force
   ```

### Issue 2: Multiple Instances Running

**Symptoms:**
- Port already in use (3001)
- Database locked
- Unexpected behavior

**Detection:**
```bash
# Check for running instances
ps aux | grep InvoicePortalBackendApplication

# Check port usage
lsof -i :3001
```

**Solution:**
```bash
# Stop all instances
pkill -f InvoicePortalBackendApplication

# Or kill specific PID
kill <PID>

# Clean and restart
./scripts/db-cleanup.sh --force
./scripts/start-with-cleanup.sh
```

### Issue 3: Lock Files Won't Delete

**Symptoms:**
- `rm` fails to delete `.lock.db`
- "Permission denied" errors

**Causes:**
- Process still holding lock
- File system cache issue
- Permissions problem

**Solutions:**

1. **Force Process Termination:**
   ```bash
   # Force kill all Java processes
   pkill -9 java
   sleep 2
   
   # Try cleanup again
   ./scripts/db-cleanup.sh --force
   ```

2. **Check Permissions:**
   ```bash
   # Check file ownership
   ls -la apps/api-server/data/
   
   # Fix permissions if needed
   chmod 644 apps/api-server/data/*.db
   ```

3. **Restart System (Last Resort):**
   - Sometimes the OS needs a restart to fully release locks

### Issue 4: Database Corruption

**Symptoms:**
- Application starts but data is missing
- SQL errors on startup
- Trace files with errors

**Diagnosis:**
```bash
# Check trace files
cat apps/api-server/data/*.trace.db

# Check database file size
ls -lh apps/api-server/data/*.mv.db
```

**Recovery:**

1. **Backup First:**
   ```bash
   cp -r apps/api-server/data apps/api-server/data.backup
   ```

2. **Try H2 Recovery:**
   ```bash
   java -cp ~/.m2/repository/com/h2database/h2/2.2.224/h2-2.2.224.jar \
     org.h2.tools.Recover -dir apps/api-server/data -db bizsecure-dev-db
   ```

3. **Fresh Start (if recovery fails):**
   ```bash
   rm -rf apps/api-server/data/*.db
   ./scripts/start-with-cleanup.sh --force
   # Database will be recreated with seed data
   ```

### Issue 5: AUTO_SERVER Port Conflict

**Symptoms:**
```
Address already in use: 9092
```

**Solution:**

1. **Change Port:**
   ```yaml
   # In application-dev.yml
   url: jdbc:h2:file:./data/bizsecure-dev-db;AUTO_SERVER=TRUE;AUTO_SERVER_PORT=9093;...
   ```

2. **Or Disable AUTO_SERVER:**
   ```yaml
   # Remove AUTO_SERVER if not needed
   url: jdbc:h2:file:./data/bizsecure-dev-db;FILE_LOCK=FS;LOCK_TIMEOUT=10000
   ```

---

## ✅ Best Practices

### Development Workflow

1. **Always use startup script:**
   ```bash
   ./scripts/start-with-cleanup.sh --force
   ```

2. **Check status before starting:**
   ```bash
   ./scripts/check-db-status.sh
   ```

3. **Clean shutdown:**
   - Use `Ctrl+C` (SIGINT) for graceful shutdown
   - Avoid `kill -9` unless necessary

4. **Regular health checks:**
   ```bash
   # Add to your workflow
   ./scripts/check-db-status.sh
   ```

### Production Deployment

1. **Use PostgreSQL instead of H2**
   - H2 is for development only
   - Switch to `local-postgres` profile for production-like testing

2. **If you must use H2 in production:**
   ```yaml
   # Use stricter settings
   spring:
     datasource:
       url: jdbc:h2:file:./data/bizsecure;AUTO_SERVER=FALSE;FILE_LOCK=FS
       hikari:
         maximum-pool-size: 20
         connection-timeout: 20000
   ```

3. **Enable monitoring:**
   ```yaml
   management:
     endpoints:
       web:
         exposure:
           include: health,metrics,env
   ```

### CI/CD Integration

```yaml
# In your CI pipeline
before_script:
  - cd apps/api-server
  - ./scripts/db-cleanup.sh --force
  
script:
  - mvn clean test
  
after_script:
  - ./scripts/db-cleanup.sh --force
```

### Docker Considerations

```dockerfile
# In Dockerfile
COPY scripts/ /app/scripts/
RUN chmod +x /app/scripts/*.sh

# Use volume for database
VOLUME ["/app/data"]

# Cleanup on container start
ENTRYPOINT ["./scripts/start-with-cleanup.sh", "--force"]
```

---

## 📊 Monitoring and Logging

### Application Logs

Lock management events are logged with distinct markers:

```
[INFO] ═════════════════════════════════════════════════════
[INFO]   Database Lock Cleanup - Startup
[INFO] ═════════════════════════════════════════════════════
[INFO] ✅ No stale lock files found - clean startup
[INFO] ✅ H2 AUTO_SERVER mode is enabled
[INFO] ✅ Using file system locking (FILE_LOCK=FS)
```

### Script Logs

Startup script creates timestamped logs:

```bash
# View recent logs
ls -lt apps/api-server/logs/

# Tail current log
tail -f apps/api-server/logs/startup-*.log
```

### Health Endpoints

```bash
# Check application health
curl http://localhost:3001/api/actuator/health

# Check metrics
curl http://localhost:3001/api/actuator/metrics
```

---

## 🎓 Understanding H2 Locking

### How H2 Locks Work

1. **File-Based Locking:**
   - H2 creates `.lock.db` file when database is opened
   - File contains process ID and timestamp
   - Prevents concurrent access in non-AUTO_SERVER mode

2. **AUTO_SERVER Mode:**
   - First instance starts TCP server on specified port
   - Other instances connect as clients
   - Allows true concurrent access

3. **Lock Timeout:**
   - Application waits `LOCK_TIMEOUT` ms for lock
   - Throws exception if lock not acquired
   - Default is immediate failure (0ms)

### When Locks Get Stuck

- **Abnormal Termination:** kill -9, crash, power loss
- **File System Issues:** Network drives, slow I/O
- **OS Delays:** Delayed file handle release
- **IDE Interference:** Background processes

### Prevention Strategy

1. **Proper Shutdown** - Always use graceful shutdown
2. **Auto-Cleanup** - Enable automatic lock cleanup
3. **Monitoring** - Check status regularly
4. **Timeouts** - Configure reasonable lock timeouts

---

## 📝 Maintenance

### Regular Tasks

1. **Weekly:**
   - Review trace files for errors
   - Check database size growth
   - Validate lock cleanup logs

2. **Monthly:**
   - Archive old logs
   - Review and optimize configuration
   - Test recovery procedures

3. **Quarterly:**
   - Update H2 version if needed
   - Review and update documentation
   - Test backup/restore procedures

### Log Rotation

```bash
# Add to cron or scheduled task
# Clean logs older than 7 days
find apps/api-server/logs -name "startup-*.log" -mtime +7 -delete
```

---

## 🆘 Support

### Getting Help

1. **Check Status:**
   ```bash
   ./scripts/check-db-status.sh
   ```

2. **Review Logs:**
   ```bash
   tail -100 apps/api-server/logs/startup-*.log
   ```

3. **Check Trace Files:**
   ```bash
   cat apps/api-server/data/*.trace.db
   ```

4. **Contact Team:**
   - Include: Error message, logs, status output
   - Specify: OS, Java version, steps to reproduce

### Common Questions

**Q: Can I run multiple instances?**  
A: Yes, with AUTO_SERVER=TRUE. Each instance shares the same database.

**Q: Is this safe for production?**  
A: The lock management is production-ready, but H2 itself is not recommended for production. Use PostgreSQL.

**Q: Will I lose data during cleanup?**  
A: No, cleanup only removes lock files, not database files. Your data is safe.

**Q: How do I disable auto-cleanup?**  
A: Set `app.database.auto-cleanup-locks: false` in application.yml

**Q: Can I use this with Docker?**  
A: Yes, use volumes for persistence and include scripts in image.

---

## 📚 References

- [H2 Database Documentation](http://www.h2database.com/)
- [Spring Boot Data Access](https://docs.spring.io/spring-boot/docs/current/reference/html/data.html)
- [HikariCP Configuration](https://github.com/brettwooldridge/HikariCP#configuration-knobs-baby)

---

## 🔄 Version History

| Version | Date | Changes |
|---------|------|---------|
| 1.0.0 | 2024-10-09 | Initial enterprise-grade implementation |

---

**Document Status:** ✅ Complete  
**Maintained By:** BizSecure Portal Team  
**Review Date:** 2024-11-09

