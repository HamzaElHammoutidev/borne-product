#!/bin/bash

# BizSecure Portal API Server Startup Script
# Ensures correct Java environment and starts the API server

set -e

echo "🚀 Starting BizSecure Portal API Server"
echo "======================================="

# Navigate to API server directory
cd apps/api-server

# Check if setup script exists and run it
if [[ -f "setup-java-env.sh" ]]; then
    echo "🔧 Setting up Java environment..."
    chmod +x setup-java-env.sh
    source ./setup-java-env.sh
    
    # Source the generated environment file if it exists
    if [[ -f ".java-env" ]]; then
        source ./.java-env
    fi
else
    echo "⚠️  Java environment setup script not found!"
    echo "💡 Using system Java. Ensure Java 17 is available."
fi

echo ""
echo "🏗️  Building and starting API server..."
echo "----------------------------------------"

# Clean and run Spring Boot with Java 17
mvn clean spring-boot:run -Dmaven.test.skip=true

echo ""
echo "✅ API Server startup completed!"
