#!/bin/bash

###############################################################################
# H2 Database Lock Cleanup Script
###############################################################################
# 
# Enterprise-grade script to handle H2 database lock issues
# 
# Features:
# - Detects and kills running database processes
# - Removes stale lock files
# - Cleans up trace files
# - Validates database health
# - Safe to run anytime
#
# Usage:
#   ./scripts/db-cleanup.sh           # Interactive mode
#   ./scripts/db-cleanup.sh --force   # Non-interactive mode
#   ./scripts/db-cleanup.sh --help    # Show help
#
# Author: BizSecure Portal Team
# Version: 1.0.0
###############################################################################

set -euo pipefail

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configuration
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/../.." && pwd)"
DB_DATA_DIR="${PROJECT_ROOT}/data"
FORCE_MODE=false

# Function to print colored messages
print_info() {
    echo -e "${BLUE}ℹ ${NC}$1"
}

print_success() {
    echo -e "${GREEN}✅${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}⚠️ ${NC} $1"
}

print_error() {
    echo -e "${RED}❌${NC} $1"
}

print_header() {
    echo ""
    echo "============================================================"
    echo "  $1"
    echo "============================================================"
}

# Parse arguments
parse_args() {
    for arg in "$@"; do
        case $arg in
            --force)
                FORCE_MODE=true
                shift
                ;;
            --help|-h)
                show_help
                exit 0
                ;;
            *)
                print_error "Unknown argument: $arg"
                show_help
                exit 1
                ;;
        esac
    done
}

# Show help
show_help() {
    cat << EOF
H2 Database Lock Cleanup Script

Usage:
    $0 [OPTIONS]

Options:
    --force     Run in non-interactive mode (auto-confirm all actions)
    --help      Show this help message

Description:
    This script helps resolve H2 database lock issues by:
    1. Detecting and stopping running database processes
    2. Removing stale lock files (.lock.db)
    3. Cleaning up trace files (.trace.db)
    4. Validating database health

Examples:
    $0              # Interactive mode
    $0 --force      # Force cleanup without prompts

EOF
}

# Confirm action
confirm_action() {
    if [ "$FORCE_MODE" = true ]; then
        return 0
    fi
    
    local msg="$1"
    read -p "$msg (y/N): " -n 1 -r
    echo
    [[ $REPLY =~ ^[Yy]$ ]]
}

# Check for running Java processes
check_running_processes() {
    print_header "Checking for Running Processes"
    
    local running_pids=$(pgrep -f "bizsecure.*portal.*InvoicePortalBackendApplication" || true)
    
    if [ -z "$running_pids" ]; then
        print_success "No running database processes found"
        return 0
    fi
    
    print_warning "Found running processes:"
    ps -p $running_pids -o pid,user,command || true
    
    if confirm_action "Stop these processes?"; then
        for pid in $running_pids; do
            print_info "Stopping process $pid..."
            kill $pid 2>/dev/null || true
            
            # Wait up to 10 seconds for graceful shutdown
            local count=0
            while [ $count -lt 10 ] && kill -0 $pid 2>/dev/null; do
                sleep 1
                count=$((count + 1))
            done
            
            # Force kill if still running
            if kill -0 $pid 2>/dev/null; then
                print_warning "Process $pid didn't stop gracefully, force killing..."
                kill -9 $pid 2>/dev/null || true
            fi
            
            print_success "Process $pid stopped"
        done
        
        # Wait a bit for file system to release locks
        print_info "Waiting for file system to release locks..."
        sleep 2
    else
        print_warning "Skipping process termination. Lock files cannot be removed while processes are running."
        return 1
    fi
}

# Clean lock files
clean_lock_files() {
    print_header "Cleaning Lock Files"
    
    if [ ! -d "$DB_DATA_DIR" ]; then
        print_warning "Database directory not found: $DB_DATA_DIR"
        return 0
    fi
    
    local lock_files=$(find "$DB_DATA_DIR" -name "*.lock.db" 2>/dev/null || true)
    
    if [ -z "$lock_files" ]; then
        print_success "No lock files found"
        return 0
    fi
    
    print_warning "Found lock files:"
    echo "$lock_files" | while read -r file; do
        echo "  - $(basename "$file")"
    done
    
    if confirm_action "Remove these lock files?"; then
        local count=0
        echo "$lock_files" | while read -r file; do
            if rm -f "$file" 2>/dev/null; then
                print_success "Removed: $(basename "$file")"
                count=$((count + 1))
            else
                print_error "Failed to remove: $(basename "$file")"
            fi
        done
        print_success "Removed $count lock file(s)"
    else
        print_warning "Skipping lock file removal"
    fi
}

# Clean trace files
clean_trace_files() {
    print_header "Cleaning Trace Files"
    
    if [ ! -d "$DB_DATA_DIR" ]; then
        return 0
    fi
    
    local trace_files=$(find "$DB_DATA_DIR" -name "*.trace.db" 2>/dev/null || true)
    
    if [ -z "$trace_files" ]; then
        print_success "No trace files found"
        return 0
    fi
    
    print_info "Found trace files (optional cleanup):"
    echo "$trace_files" | while read -r file; do
        echo "  - $(basename "$file")"
    done
    
    if confirm_action "Remove these trace files?"; then
        local count=0
        echo "$trace_files" | while read -r file; do
            if rm -f "$file" 2>/dev/null; then
                print_success "Removed: $(basename "$file")"
                count=$((count + 1))
            fi
        done
        print_success "Removed trace files"
    else
        print_info "Keeping trace files (contain error logs)"
    fi
}

# Validate database health
validate_database() {
    print_header "Database Health Check"
    
    if [ ! -d "$DB_DATA_DIR" ]; then
        print_warning "Database directory not found"
        return 0
    fi
    
    local db_files=$(find "$DB_DATA_DIR" -name "*.mv.db" 2>/dev/null || true)
    
    if [ -z "$db_files" ]; then
        print_info "No database files found (will be created on first run)"
    else
        print_success "Database files found:"
        echo "$db_files" | while read -r file; do
            local size=$(du -h "$file" | cut -f1)
            echo "  - $(basename "$file") (${size})"
        done
    fi
    
    # Check for remaining problematic files
    local problem_files=$(find "$DB_DATA_DIR" -name "*.lock.db" -o -name "*.tmp" 2>/dev/null || true)
    
    if [ -n "$problem_files" ]; then
        print_warning "Potential issues detected:"
        echo "$problem_files"
    else
        print_success "No problematic files detected"
    fi
}

# Main execution
main() {
    parse_args "$@"
    
    print_header "H2 Database Lock Cleanup"
    print_info "Database directory: $DB_DATA_DIR"
    print_info "Force mode: $FORCE_MODE"
    echo ""
    
    # Execute cleanup steps
    check_running_processes || true
    clean_lock_files
    clean_trace_files
    validate_database
    
    # Summary
    print_header "Cleanup Complete"
    print_success "Database cleanup completed successfully!"
    print_info "You can now start the application safely."
    echo ""
}

# Run main function
main "$@"

