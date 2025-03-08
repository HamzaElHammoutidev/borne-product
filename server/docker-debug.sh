#!/bin/bash

# Docker debugging script
# This script helps diagnose issues with Docker containers

# Set shell to exit on error
set -e

echo "==============================================="
echo "DOCKER DEBUG SCRIPT"
echo "==============================================="

# Check Docker installation
echo -e "\nChecking Docker installation:"
if command -v docker &> /dev/null; then
    docker --version
    echo "✅ Docker is installed"
else
    echo "❌ Docker is not installed"
    exit 1
fi

if command -v docker-compose &> /dev/null; then
    docker-compose --version
    echo "✅ Docker Compose is installed"
else
    echo "❌ Docker Compose is not installed"
    exit 1
fi

# Check if container is running
echo -e "\nChecking if invoice-api container is running:"
CONTAINER_ID=$(docker ps -q -f name=invoice-api)
if [ -n "$CONTAINER_ID" ]; then
    echo "✅ Container is running (ID: $CONTAINER_ID)"
else
    echo "❌ Container is not running"
    echo "Checking if it exists but is stopped:"
    
    STOPPED_CONTAINER=$(docker ps -a -q -f name=invoice-api)
    if [ -n "$STOPPED_CONTAINER" ]; then
        echo "Container exists but is stopped (ID: $STOPPED_CONTAINER)"
        echo "Container status:"
        docker inspect --format='{{.State.Status}}' $STOPPED_CONTAINER
        echo "Exit code: $(docker inspect --format='{{.State.ExitCode}}' $STOPPED_CONTAINER)"
        echo "Error: $(docker inspect --format='{{.State.Error}}' $STOPPED_CONTAINER)"
        echo -e "\nContainer logs:"
        docker logs $STOPPED_CONTAINER
    else
        echo "No container found"
    fi
fi

# Check Docker volumes
echo -e "\nChecking Docker volumes:"
if docker volume ls | grep -q server_data; then
    echo "✅ server_data volume exists"
else
    echo "❌ server_data volume doesn't exist"
fi

# Check Docker network
echo -e "\nChecking Docker network:"
if docker network ls | grep -q invoice-network; then
    echo "✅ invoice-network exists"
else
    echo "❌ invoice-network doesn't exist"
fi

# Check Docker images
echo -e "\nChecking Docker images:"
if docker images | grep -q invoice-api; then
    echo "✅ invoice-api image exists"
    docker images | grep invoice-api
else
    echo "❌ invoice-api image doesn't exist"
fi

# Option to rebuild container
echo -e "\nOptions:"
echo "1. Rebuild container"
echo "2. Start container in interactive mode"
echo "3. Inspect container files"
echo "4. View container logs"
echo "5. Exit"

read -p "Choose an option (1-5): " option

case $option in
    1)
        echo "Rebuilding container..."
        docker-compose build --no-cache invoice-api
        docker-compose up -d invoice-api
        ;;
    2)
        echo "Starting container in interactive mode..."
        docker-compose run --rm invoice-api /bin/bash
        ;;
    3)
        echo "Inspecting container files..."
        if [ -n "$CONTAINER_ID" ]; then
            docker exec -it $CONTAINER_ID /bin/bash
        else
            echo "No running container to inspect"
            echo "Creating temporary container for inspection..."
            docker-compose run --rm invoice-api /bin/bash
        fi
        ;;
    4)
        echo "Viewing container logs..."
        docker-compose logs invoice-api
        ;;
    5)
        echo "Exiting..."
        ;;
    *)
        echo "Invalid option"
        ;;
esac

echo -e "\n==============================================="
echo "DEBUG COMPLETE"
echo "===============================================" 