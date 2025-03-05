#!/bin/bash

# Colors for output
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo -e "${YELLOW}Starting frontend troubleshooting...${NC}"

# Stop the frontend container
echo -e "${YELLOW}Stopping frontend container...${NC}"
docker-compose stop frontend

# Remove the frontend container
echo -e "${YELLOW}Removing frontend container...${NC}"
docker-compose rm -f frontend

# Rebuild the frontend with explicit API URL
echo -e "${YELLOW}Rebuilding frontend with explicit API URL...${NC}"
docker-compose build --no-cache --build-arg VITE_API_URL=http://ubermensch-staging.com:5000/api frontend

# Start only the frontend
echo -e "${YELLOW}Starting frontend container...${NC}"
docker-compose up -d frontend

# Check if the frontend is running
echo -e "${YELLOW}Checking if frontend is running...${NC}"
if docker-compose ps | grep -q "frontend.*Up"; then
  echo -e "${GREEN}Frontend container is running!${NC}"
else
  echo -e "${RED}Frontend container failed to start!${NC}"
  echo -e "${YELLOW}Checking logs...${NC}"
  docker-compose logs --tail=50 frontend
fi

# Try to access the frontend
echo -e "${YELLOW}Testing frontend access...${NC}"
if curl -s -o /dev/null -w "%{http_code}" http://localhost:8083 | grep -q "200"; then
  echo -e "${GREEN}Frontend is accessible!${NC}"
else
  echo -e "${RED}Frontend is not accessible!${NC}"
  echo -e "${YELLOW}Trying alternative approach...${NC}"
  
  # Try using the simplified docker-compose file
  echo -e "${YELLOW}Trying simplified docker-compose file...${NC}"
  docker-compose -f docker-compose.simple.yml down
  docker-compose -f docker-compose.simple.yml up -d
  
  sleep 5
  
  if docker-compose -f docker-compose.simple.yml ps | grep -q "frontend.*Up"; then
    echo -e "${GREEN}Frontend is now running with simplified configuration!${NC}"
  else
    echo -e "${RED}Frontend still not running. Manual intervention required.${NC}"
  fi
fi

echo -e "${YELLOW}Troubleshooting completed.${NC}"
echo -e "${YELLOW}If the frontend is still not working, try these steps:${NC}"
echo -e "1. ${GREEN}Check if the domain resolves correctly:${NC} nslookup ubermensch-staging.com"
echo -e "2. ${GREEN}Check if ports are open:${NC} curl -v http://ubermensch-staging.com:8083"
echo -e "3. ${GREEN}Check if the API is accessible:${NC} curl http://ubermensch-staging.com:5000/api/health"
echo -e "4. ${GREEN}Try accessing via IP directly:${NC} http://92.112.193.67:8083" 