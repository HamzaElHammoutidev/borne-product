#!/bin/bash

# Colors for output
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo -e "${YELLOW}Getting frontend container IP...${NC}"

# Get the container ID of the frontend service
CONTAINER_ID=$(docker-compose ps -q frontend)

if [ -z "$CONTAINER_ID" ]; then
    echo "Frontend container is not running. Starting services..."
    docker-compose up -d
    sleep 5
    CONTAINER_ID=$(docker-compose ps -q frontend)
fi

# Get the IP address
IP_ADDRESS=$(docker inspect -f '{{range .NetworkSettings.Networks}}{{.IPAddress}}{{end}}' $CONTAINER_ID)

echo -e "${GREEN}Frontend container IP: $IP_ADDRESS${NC}"
echo -e "${YELLOW}Update your Apache configuration with this IP:${NC}"
echo -e "ProxyPass / http://$IP_ADDRESS:8082/"
echo -e "ProxyPassReverse / http://$IP_ADDRESS:8082/" 