#!/bin/bash

###############################################################################
# H2 Database Status Check Script
###############################################################################
# 
# Quick health check for H2 database
#
# Usage:
#   ./scripts/check-db-status.sh
#
# Exit codes:
#   0 - Database is healthy
#   1 - Issues detected (lock files, running processes)
#   2 - Database not initialized
#
###############################################################################

set -euo pipefail

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

# Configuration
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/../.." && pwd)"
DB_DATA_DIR="${PROJECT_ROOT}/data"

EXIT_CODE=0

print_header() {
    echo ""
    echo "============================================================"
    echo "  $1"
    echo "============================================================"
}

print_status() {
    local status="$1"
    local msg="$2"
    
    case $status in
        OK)
            echo -e "${GREEN}✅ OK${NC}    $msg"
            ;;
        WARN)
            echo -e "${YELLOW}⚠️  WARN${NC}  $msg"
            EXIT_CODE=1
            ;;
        ERROR)
            echo -e "${RED}❌ ERROR${NC} $msg"
            EXIT_CODE=1
            ;;
        INFO)
            echo -e "${BLUE}ℹ  INFO${NC}  $msg"
            ;;
    esac
}

# Check database directory
check_directory() {
    print_header "Database Directory"
    
    if [ ! -d "$DB_DATA_DIR" ]; then
        print_status "INFO" "Directory not found: $DB_DATA_DIR"
        print_status "INFO" "Will be created on first run"
        EXIT_CODE=2
        return
    fi
    
    print_status "OK" "Directory exists: $DB_DATA_DIR"
    
    local dir_size=$(du -sh "$DB_DATA_DIR" 2>/dev/null | cut -f1 || echo "unknown")
    print_status "INFO" "Directory size: $dir_size"
}

# Check database files
check_database_files() {
    print_header "Database Files"
    
    if [ ! -d "$DB_DATA_DIR" ]; then
        return
    fi
    
    local db_files=$(find "$DB_DATA_DIR" -name "*.mv.db" 2>/dev/null || true)
    
    if [ -z "$db_files" ]; then
        print_status "INFO" "No database files found (clean state)"
        EXIT_CODE=2
        return
    fi
    
    echo "$db_files" | while read -r file; do
        local filename=$(basename "$file")
        local size=$(du -h "$file" | cut -f1)
        local modified=$(stat -f "%Sm" -t "%Y-%m-%d %H:%M:%S" "$file" 2>/dev/null || stat -c "%y" "$file" 2>/dev/null | cut -d'.' -f1)
        print_status "OK" "$filename - Size: $size, Modified: $modified"
    done
}

# Check for lock files
check_lock_files() {
    print_header "Lock Files"
    
    if [ ! -d "$DB_DATA_DIR" ]; then
        return
    fi
    
    local lock_files=$(find "$DB_DATA_DIR" -name "*.lock.db" 2>/dev/null || true)
    
    if [ -z "$lock_files" ]; then
        print_status "OK" "No lock files detected"
        return
    fi
    
    print_status "ERROR" "Lock files detected!"
    echo "$lock_files" | while read -r file; do
        echo "    - $(basename "$file")"
    done
    print_status "INFO" "Run: ./scripts/db-cleanup.sh --force"
}

# Check for trace files
check_trace_files() {
    print_header "Trace Files (Errors)"
    
    if [ ! -d "$DB_DATA_DIR" ]; then
        return
    fi
    
    local trace_files=$(find "$DB_DATA_DIR" -name "*.trace.db" 2>/dev/null || true)
    
    if [ -z "$trace_files" ]; then
        print_status "OK" "No trace files (no recent errors)"
        return
    fi
    
    print_status "WARN" "Trace files detected (indicates previous errors)"
    echo "$trace_files" | while read -r file; do
        local filename=$(basename "$file")
        local size=$(du -h "$file" | cut -f1)
        echo "    - $filename ($size)"
    done
    print_status "INFO" "View with: cat $DB_DATA_DIR/*.trace.db"
}

# Check for running processes
check_running_processes() {
    print_header "Running Processes"
    
    local running_pids=$(pgrep -f "InvoicePortalBackendApplication" || true)
    
    if [ -z "$running_pids" ]; then
        print_status "OK" "No active database processes"
        return
    fi
    
    print_status "WARN" "Active processes detected:"
    echo "$running_pids" | while read -r pid; do
        local cmd=$(ps -p "$pid" -o command= 2>/dev/null || echo "unknown")
        local runtime=$(ps -p "$pid" -o etime= 2>/dev/null || echo "unknown")
        echo "    PID $pid - Runtime: $runtime"
    done
    print_status "INFO" "Stop with: kill $running_pids"
}

# Check H2 configuration
check_configuration() {
    print_header "H2 Configuration"
    
    local config_file="${PROJECT_ROOT}/src/main/resources/application-dev.yml"
    
    if [ ! -f "$config_file" ]; then
        print_status "WARN" "Configuration file not found"
        return
    fi
    
    # Check for AUTO_SERVER
    if grep -q "AUTO_SERVER=TRUE" "$config_file" 2>/dev/null; then
        print_status "OK" "AUTO_SERVER mode enabled (concurrent access)"
    else
        print_status "WARN" "AUTO_SERVER mode not enabled"
    fi
    
    # Check for FILE_LOCK
    if grep -q "FILE_LOCK=FS" "$config_file" 2>/dev/null; then
        print_status "OK" "File system locking configured"
    fi
    
    # Check for LOCK_TIMEOUT
    if grep -q "LOCK_TIMEOUT" "$config_file" 2>/dev/null; then
        print_status "OK" "Lock timeout configured"
    fi
}

# Print recommendations
print_recommendations() {
    print_header "Recommendations"
    
    if [ $EXIT_CODE -eq 0 ]; then
        print_status "OK" "Database is healthy - ready to start"
        echo ""
        echo "Start application with:"
        echo "  ./scripts/start-with-cleanup.sh"
        return
    fi
    
    if [ $EXIT_CODE -eq 2 ]; then
        print_status "INFO" "Database not initialized"
        echo ""
        echo "Start application normally:"
        echo "  ./scripts/start-with-cleanup.sh"
        return
    fi
    
    print_status "WARN" "Issues detected - recommended actions:"
    echo ""
    echo "1. Clean up database locks:"
    echo "   ./scripts/db-cleanup.sh --force"
    echo ""
    echo "2. Start with automatic cleanup:"
    echo "   ./scripts/start-with-cleanup.sh --force"
    echo ""
    echo "3. Or manually fix issues and restart"
}

# Main execution
main() {
    echo ""
    echo "╔════════════════════════════════════════════════════════╗"
    echo "║                                                        ║"
    echo "║         H2 Database Status Check                       ║"
    echo "║                                                        ║"
    echo "╚════════════════════════════════════════════════════════╝"
    
    check_directory
    check_database_files
    check_lock_files
    check_trace_files
    check_running_processes
    check_configuration
    print_recommendations
    
    echo ""
    exit $EXIT_CODE
}

main "$@"

