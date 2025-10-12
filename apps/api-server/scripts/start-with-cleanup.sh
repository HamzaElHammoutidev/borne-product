#!/bin/bash

###############################################################################
# Enhanced Startup Script with Automatic Database Cleanup
###############################################################################
# 
# Enterprise-grade startup script that ensures clean database state
# before starting the application
#
# Features:
# - Automatic detection and cleanup of database locks
# - Process conflict detection
# - Health checks before startup
# - Comprehensive logging
# - Graceful error handling
#
# Usage:
#   ./scripts/start-with-cleanup.sh              # Start normally
#   ./scripts/start-with-cleanup.sh --force      # Force cleanup without prompts
#   ./scripts/start-with-cleanup.sh --skip-cleanup  # Skip cleanup (not recommended)
#
# Author: BizSecure Portal Team
# Version: 1.0.0
###############################################################################

set -euo pipefail

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
CYAN='\033[0;36m'
NC='\033[0m'

# Configuration
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/../.." && pwd)"
DB_DATA_DIR="${PROJECT_ROOT}/data"
CLEANUP_SCRIPT="${SCRIPT_DIR}/db-cleanup.sh"
LOG_DIR="${PROJECT_ROOT}/logs"
LOG_FILE="${LOG_DIR}/startup-$(date +%Y%m%d-%H%M%S).log"

# Options
SKIP_CLEANUP=false
FORCE_MODE=false
MAVEN_SKIP_TESTS=true

# Logging functions
log() {
    local level="$1"
    shift
    local msg="$*"
    local timestamp=$(date '+%Y-%m-%d %H:%M:%S')
    echo "[$timestamp] [$level] $msg" | tee -a "$LOG_FILE"
}

print_header() {
    echo ""
    echo -e "${CYAN}============================================================${NC}"
    echo -e "${CYAN}  $1${NC}"
    echo -e "${CYAN}============================================================${NC}"
    log "INFO" "$1"
}

print_success() {
    echo -e "${GREEN}✅${NC} $1"
    log "SUCCESS" "$1"
}

print_info() {
    echo -e "${BLUE}ℹ ${NC}$1"
    log "INFO" "$1"
}

print_warning() {
    echo -e "${YELLOW}⚠️ ${NC} $1"
    log "WARN" "$1"
}

print_error() {
    echo -e "${RED}❌${NC} $1"
    log "ERROR" "$1"
}

# Parse arguments
parse_args() {
    for arg in "$@"; do
        case $arg in
            --force)
                FORCE_MODE=true
                ;;
            --skip-cleanup)
                SKIP_CLEANUP=true
                ;;
            --with-tests)
                MAVEN_SKIP_TESTS=false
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

show_help() {
    cat << EOF
Enhanced Startup Script with Database Cleanup

Usage:
    $0 [OPTIONS]

Options:
    --force           Force cleanup without prompts
    --skip-cleanup    Skip database cleanup (not recommended)
    --with-tests      Run Maven tests before startup
    --help            Show this help message

Description:
    This script ensures a clean database state before starting the application.
    It automatically handles lock files and process conflicts.

Examples:
    $0                      # Normal startup with interactive cleanup
    $0 --force              # Automatic cleanup, no prompts
    $0 --skip-cleanup       # Skip cleanup (use if you're sure DB is clean)

EOF
}

# Initialize log directory
init_logging() {
    mkdir -p "$LOG_DIR"
    print_info "Logging to: $LOG_FILE"
}

# Pre-flight checks
preflight_checks() {
    print_header "Pre-flight Checks"
    
    # Check if we're in the right directory
    if [ ! -f "$PROJECT_ROOT/pom.xml" ]; then
        print_error "Not in project root directory. pom.xml not found."
        exit 1
    fi
    print_success "Project root verified"
    
    # Check Java installation
    if ! command -v java &> /dev/null; then
        print_error "Java not found. Please install Java 17 or higher."
        exit 1
    fi
    local java_version=$(java -version 2>&1 | head -n 1)
    print_success "Java found: $java_version"
    
    # Check Maven installation
    if ! command -v mvn &> /dev/null; then
        print_error "Maven not found. Please install Maven."
        exit 1
    fi
    local maven_version=$(mvn -version | head -n 1)
    print_success "Maven found: $maven_version"
    
    # Create data directory if needed
    mkdir -p "$DB_DATA_DIR"
    print_success "Database directory ready: $DB_DATA_DIR"
}

# Check for running instances
check_running_instances() {
    print_header "Checking for Running Instances"
    
    local running_pids=$(pgrep -f "InvoicePortalBackendApplication" || true)
    
    if [ -z "$running_pids" ]; then
        print_success "No running instances detected"
        return 0
    fi
    
    print_warning "Found running instance(s):"
    ps -p $running_pids -o pid,user,command || true
    
    print_error "Cannot start while another instance is running"
    print_info "Please stop the running instance first, or run cleanup script:"
    print_info "  $CLEANUP_SCRIPT --force"
    
    exit 1
}

# Run database cleanup
run_cleanup() {
    if [ "$SKIP_CLEANUP" = true ]; then
        print_warning "Skipping database cleanup (--skip-cleanup flag used)"
        return 0
    fi
    
    print_header "Database Cleanup"
    
    if [ ! -f "$CLEANUP_SCRIPT" ]; then
        print_warning "Cleanup script not found: $CLEANUP_SCRIPT"
        print_info "Continuing without cleanup..."
        return 0
    fi
    
    print_info "Running database cleanup..."
    
    if [ "$FORCE_MODE" = true ]; then
        bash "$CLEANUP_SCRIPT" --force || {
            print_error "Cleanup failed"
            exit 1
        }
    else
        bash "$CLEANUP_SCRIPT" || {
            print_error "Cleanup failed or was cancelled"
            exit 1
        }
    fi
    
    print_success "Database cleanup completed"
}

# Build application
build_application() {
    print_header "Building Application"
    
    cd "$PROJECT_ROOT"
    
    local mvn_args="clean package"
    if [ "$MAVEN_SKIP_TESTS" = true ]; then
        mvn_args="$mvn_args -DskipTests"
        print_info "Skipping tests (use --with-tests to run tests)"
    fi
    
    print_info "Running: mvn $mvn_args"
    
    if mvn $mvn_args >> "$LOG_FILE" 2>&1; then
        print_success "Build successful"
    else
        print_error "Build failed. Check log: $LOG_FILE"
        exit 1
    fi
}

# Start application
start_application() {
    print_header "Starting Application"
    
    cd "$PROJECT_ROOT"
    
    print_info "Starting Spring Boot application..."
    print_info "Profile: dev"
    print_info "H2 Console: http://localhost:3001/api/h2-console"
    print_info "Swagger UI: http://localhost:3001/api/swagger-ui.html"
    print_info ""
    print_success "Application starting... (Ctrl+C to stop)"
    print_info "Logs are also being saved to: $LOG_FILE"
    echo ""
    
    # Start with both console output and log file
    mvn spring-boot:run -Dspring-boot.run.profiles=dev 2>&1 | tee -a "$LOG_FILE"
}

# Cleanup on exit
cleanup_on_exit() {
    print_info ""
    print_info "Shutdown signal received"
    print_info "Application will perform graceful shutdown..."
    print_info "Database locks will be automatically cleaned up"
}

# Main execution
main() {
    # Set up exit trap
    trap cleanup_on_exit SIGINT SIGTERM
    
    parse_args "$@"
    
    # Banner
    echo ""
    echo -e "${CYAN}╔════════════════════════════════════════════════════════╗${NC}"
    echo -e "${CYAN}║                                                        ║${NC}"
    echo -e "${CYAN}║         BizSecure Portal - Enhanced Startup            ║${NC}"
    echo -e "${CYAN}║                                                        ║${NC}"
    echo -e "${CYAN}╚════════════════════════════════════════════════════════╝${NC}"
    echo ""
    
    init_logging
    preflight_checks
    check_running_instances
    run_cleanup
    
    # Optional: skip build if already built
    if [ "${SKIP_BUILD:-false}" != "true" ]; then
        build_application
    fi
    
    start_application
}

# Run main
main "$@"

