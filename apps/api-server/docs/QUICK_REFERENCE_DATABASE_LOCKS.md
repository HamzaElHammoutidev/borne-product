# H2 Database Lock Management - Quick Reference

## 🚨 Emergency Commands

### I Get "File is locked" Error

```bash
# Quick fix (most cases)
./scripts/db-cleanup.sh --force && ./scripts/start-with-cleanup.sh --force

# If that doesn't work
pkill -9 java
sleep 2
rm -f data/*.lock.db data/*.trace.db
./scripts/start-with-cleanup.sh --force
```

---

## 📋 Common Commands

### Check Database Status
```bash
./scripts/check-db-status.sh
```

### Clean Database Locks
```bash
# Interactive
./scripts/db-cleanup.sh

# Automatic
./scripts/db-cleanup.sh --force
```

### Start Application (Recommended)
```bash
# With automatic cleanup
./scripts/start-with-cleanup.sh --force

# Skip cleanup (not recommended)
mvn spring-boot:run
```

### Check Running Instances
```bash
# Check processes
ps aux | grep InvoicePortalBackendApplication

# Check port
lsof -i :3001

# Kill all instances
pkill -f InvoicePortalBackendApplication
```

---

## 🔧 Manual Lock Removal

```bash
# 1. Stop all instances
pkill -f InvoicePortalBackendApplication
sleep 2

# 2. Remove lock files
cd apps/api-server
rm -f data/*.lock.db

# 3. Optional: Remove trace files
rm -f data/*.trace.db

# 4. Verify cleanup
ls -la data/

# 5. Start application
./scripts/start-with-cleanup.sh
```

---

## 📊 Diagnostics

### View Logs
```bash
# Latest startup log
tail -f logs/startup-*.log

# All recent logs
ls -lt logs/ | head -10
```

### View Trace Files (Errors)
```bash
cat data/*.trace.db
```

### Database Info
```bash
# Size
du -h data/*.mv.db

# Last modified
ls -lh data/*.mv.db
```

---

## ⚙️ Configuration

### Enable/Disable Auto-Cleanup

Edit `src/main/resources/application-dev.yml`:

```yaml
app:
  database:
    auto-cleanup-locks: true  # or false to disable
```

### Change AUTO_SERVER Port

```yaml
spring:
  datasource:
    url: jdbc:h2:file:./data/bizsecure-dev-db;AUTO_SERVER=TRUE;AUTO_SERVER_PORT=9093;...
```

---

## 🎯 Best Practices

### ✅ DO
- Use `./scripts/start-with-cleanup.sh --force` for development
- Always check status before starting: `./scripts/check-db-status.sh`
- Use `Ctrl+C` for graceful shutdown
- Review logs when issues occur

### ❌ DON'T
- Don't use `kill -9` unless necessary
- Don't manually delete `.mv.db` files (loses data)
- Don't run multiple instances without AUTO_SERVER
- Don't ignore trace files (they contain error info)

---

## 🐛 Common Issues

| Symptom | Cause | Solution |
|---------|-------|----------|
| File is locked | Stale lock file | `./scripts/db-cleanup.sh --force` |
| Port 3001 in use | Instance running | `pkill -f InvoicePortalBackendApplication` |
| Can't delete locks | Process holding file | `pkill -9 java`, then cleanup |
| Port 9092 in use | AUTO_SERVER conflict | Change AUTO_SERVER_PORT |
| Database corruption | Crash during write | Delete DB files, restart |

---

## 📁 File Locations

```
apps/api-server/
├── data/                      # Database files
│   ├── *.mv.db               # Database file
│   ├── *.lock.db             # Lock file (should not exist when stopped)
│   └── *.trace.db            # Error traces (optional)
├── logs/                      # Application logs
│   └── startup-*.log         # Startup logs
├── scripts/                   # Management scripts
│   ├── start-with-cleanup.sh # Enhanced startup
│   ├── db-cleanup.sh         # Lock cleanup
│   └── check-db-status.sh    # Status check
└── src/main/
    ├── java/.../infrastructure/
    │   ├── database/
    │   │   └── DatabaseLockManager.java
    │   └── lifecycle/
    │       └── ApplicationShutdownListener.java
    └── resources/
        └── application-dev.yml  # Configuration
```

---

## 🔗 Related Documentation

- Full Documentation: [DATABASE_LOCK_MANAGEMENT.md](./DATABASE_LOCK_MANAGEMENT.md)
- H2 Console: http://localhost:3001/api/h2-console
- Swagger API: http://localhost:3001/api/swagger-ui.html

---

## 💡 Pro Tips

1. **Alias for quick cleanup:**
   ```bash
   alias dbclean='cd /path/to/project/apps/api-server && ./scripts/db-cleanup.sh --force'
   ```

2. **Check before every start:**
   ```bash
   ./scripts/check-db-status.sh && ./scripts/start-with-cleanup.sh --force
   ```

3. **Monitor in real-time:**
   ```bash
   watch -n 5 './scripts/check-db-status.sh'
   ```

4. **Create backup before cleanup:**
   ```bash
   cp -r data data.backup.$(date +%Y%m%d)
   ```

---

## 🆘 Still Having Issues?

1. Check full documentation: `docs/DATABASE_LOCK_MANAGEMENT.md`
2. Review logs: `tail -100 logs/startup-*.log`
3. Check trace files: `cat data/*.trace.db`
4. Contact team with error details

---

**Quick Reference Version:** 1.0.0  
**Last Updated:** 2024-10-09

