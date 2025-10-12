#!/bin/bash

# BizSecure Portal Development Startup Script
# Runs both frontend and backend services simultaneously with proper logging

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
PURPLE='\033[0;35m'
CYAN='\033[0;36m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

print_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

print_header() {
    echo -e "${PURPLE}================================${NC}"
    echo -e "${PURPLE}  BizSecure Portal Development${NC}"
    echo -e "${PURPLE}================================${NC}"
    echo ""
}

# Function to check if a command exists
command_exists() {
    command -v "$1" >/dev/null 2>&1
}

# Function to check if a port is in use
port_in_use() {
    lsof -i :$1 >/dev/null 2>&1
}

# Function to kill processes on specific ports
kill_port() {
    local port=$1
    if port_in_use $port; then
        print_warning "Port $port is already in use. Attempting to free it..."
        lsof -ti :$port | xargs kill -9 2>/dev/null || true
        sleep 2
    fi
}

# Function to wait for service to be ready
wait_for_service() {
    local url=$1
    local service_name=$2
    local max_attempts=30
    local attempt=1
    
    print_status "Waiting for $service_name to be ready..."
    
    while [ $attempt -le $max_attempts ]; do
        if curl -s "$url" >/dev/null 2>&1; then
            print_success "$service_name is ready!"
            return 0
        fi
        
        echo -n "."
        sleep 2
        attempt=$((attempt + 1))
    done
    
    print_error "$service_name failed to start within expected time"
    return 1
}

# Cleanup function
cleanup() {
    print_status "Shutting down services..."
    # Kill any background processes
    jobs -p | xargs kill 2>/dev/null || true
    print_success "Cleanup completed"
    exit 0
}

# Set up signal handlers
trap cleanup SIGINT SIGTERM

print_header

# Check prerequisites
print_status "Checking prerequisites..."

# Check if Node.js is installed
if ! command_exists node; then
    print_error "Node.js is not installed. Please install Node.js first."
    exit 1
fi

# Check if npm is installed
if ! command_exists npm; then
    print_error "npm is not installed. Please install npm first."
    exit 1
fi

# Check if Java is installed
if ! command_exists java; then
    print_error "Java is not installed. Please install Java 17 first."
    exit 1
fi

# Check if Maven is installed
if ! command_exists mvn; then
    print_error "Maven is not installed. Please install Maven first."
    exit 1
fi

print_success "All prerequisites are met"

# Check and free up ports
print_status "Checking ports..."
kill_port 3000  # Frontend port
kill_port 3001  # Backend port
print_success "Ports are ready"

# Install dependencies if needed
print_status "Checking dependencies..."

# Check if node_modules exists in web-client
if [ ! -d "apps/web-client/node_modules" ]; then
    print_status "Installing frontend dependencies..."
    cd apps/web-client
    npm install
    cd ../..
    print_success "Frontend dependencies installed"
fi

# Check if node_modules exists in root
if [ ! -d "node_modules" ]; then
    print_status "Installing root dependencies..."
    npm install
    print_success "Root dependencies installed"
fi

print_success "All dependencies are ready"

# Start services
print_status "Starting development services..."

# Start backend in background
print_status "Starting backend API server..."
./start-api.sh &
BACKEND_PID=$!

# Wait a bit for backend to start
sleep 5

# Start frontend in background
print_status "Starting frontend development server..."
cd apps/web-client
npm run dev &
FRONTEND_PID=$!
cd ../..

# Wait for services to be ready
print_status "Waiting for services to start..."

# Wait for backend
if wait_for_service "http://localhost:3001/api/actuator/health" "Backend API"; then
    print_success "Backend is running on http://localhost:3001"
else
    print_error "Backend failed to start properly"
    cleanup
    exit 1
fi

# Wait for frontend
if wait_for_service "http://localhost:3000" "Frontend"; then
    print_success "Frontend is running on http://localhost:3000"
else
    print_error "Frontend failed to start properly"
    cleanup
    exit 1
fi

echo ""
print_success "🎉 All services are running successfully!"
echo ""
echo -e "${CYAN}Frontend:${NC} http://localhost:3000"
echo -e "${CYAN}Backend API:${NC} http://localhost:3001"
echo -e "${CYAN}API Documentation:${NC} http://localhost:3001/api/swagger-ui.html"
echo ""
echo -e "${YELLOW}Press Ctrl+C to stop all services${NC}"
echo ""

# Wait for user interrupt
wait
