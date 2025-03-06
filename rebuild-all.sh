#!/bin/bash

# Colors for output
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

echo -e "${BLUE}========================================${NC}"
echo -e "${BLUE}   COMPLETE REBUILD SCRIPT   ${NC}"
echo -e "${BLUE}========================================${NC}"

# Stop and remove all containers
echo -e "${YELLOW}Stopping and removing all containers...${NC}"
docker-compose down

# Remove all images related to the project
echo -e "${YELLOW}Removing all project images...${NC}"
docker-compose rm -f
docker image ls | grep bizsecure-portal | awk '{print $3}' | xargs -r docker rmi -f

# Clean up Docker system
echo -e "${YELLOW}Cleaning up Docker system...${NC}"
docker system prune -f

# Rebuild images from scratch with no cache
echo -e "${YELLOW}Rebuilding images from scratch (no cache)...${NC}"
# Using relative URL for API since we're proxying through Nginx
docker-compose build --no-cache --build-arg VITE_API_URL=/api

# Start containers
echo -e "${YELLOW}Starting containers...${NC}"
docker-compose up -d

# Wait for containers to start
echo -e "${YELLOW}Waiting for containers to start...${NC}"
sleep 15

# Check container status
echo -e "${YELLOW}Checking container status...${NC}"
docker-compose ps

# Check logs for any errors
echo -e "${YELLOW}Checking container logs for errors...${NC}"
echo -e "${BLUE}Frontend logs:${NC}"
docker-compose logs --tail=20 frontend
echo -e "${BLUE}Backend logs:${NC}"
docker-compose logs --tail=20 backend

# Test connectivity
echo -e "${YELLOW}Testing connectivity...${NC}"
echo -e "${BLUE}Frontend:${NC}"
curl -s -o /dev/null -w "HTTP Status: %{http_code}\n" http://localhost:8083 || echo "Failed to connect to frontend"
echo -e "${BLUE}API:${NC}"
curl -s http://localhost:8083/api/health || echo "Failed to connect to API"

echo -e "${GREEN}Rebuild process completed!${NC}"
echo -e "${YELLOW}If you're still experiencing issues, try:${NC}"
echo -e "1. ${YELLOW}Running the health check script:${NC} ./health-check.sh"
echo -e "2. ${YELLOW}Checking for CORS issues:${NC} ./fix-cors.sh"
echo -e "3. ${YELLOW}Using the simplified configuration:${NC} docker-compose -f docker-compose.simple.yml up -d" 