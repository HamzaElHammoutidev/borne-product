#!/bin/bash

echo "Testing Swagger Documentation Setup"
echo "=================================="

# Navigate to the API server directory
cd apps/api-server

echo "Current directory: $(pwd)"
echo "Checking if Maven is available..."
if command -v mvn &> /dev/null; then
    echo "Maven found: $(mvn --version | head -1)"
    
    echo "Compiling the project..."
    mvn clean compile -q
    
    if [ $? -eq 0 ]; then
        echo "✅ Compilation successful!"
        
        echo "Starting the application for testing..."
        echo "The application will start on port 3001"
        echo "Swagger UI will be available at: http://localhost:3001/swagger-ui.html"
        echo "OpenAPI JSON will be available at: http://localhost:3001/v3/api-docs"
        echo ""
        echo "Press Ctrl+C to stop the application"
        
        # Start the application
        mvn spring-boot:run
    else
        echo "❌ Compilation failed!"
        exit 1
    fi
else
    echo "❌ Maven not found. Please install Maven to test the application."
    exit 1
fi

