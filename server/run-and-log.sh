#!/bin/bash

# Script to run the container and display logs

echo "==============================================="
echo "RUNNING CONTAINER AND SHOWING LOGS"
echo "==============================================="

# Stop any existing containers
docker-compose down

# Start the API container in detached mode
docker-compose up -d invoice-api

# Wait a moment for the container to start
sleep 3

# Show logs
echo "CONTAINER LOGS:"
echo "==============================================="
docker-compose logs invoice-api

# Give user a choice to follow logs
read -p "Do you want to follow logs? (y/n): " choice
if [ "$choice" = "y" ] || [ "$choice" = "Y" ]; then
    docker-compose logs -f invoice-api
fi

echo "==============================================="
echo "CONTAINER STATUS:"
echo "==============================================="
docker ps -a | grep invoice-api 