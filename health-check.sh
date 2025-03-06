#!/bin/bash

# Colors for output
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

echo -e "${BLUE}========================================${NC}"
echo -e "${BLUE}   COMPREHENSIVE HEALTH CHECK SCRIPT   ${NC}"
echo -e "${BLUE}========================================${NC}"

# Function to check if a port is open
check_port() {
  local host=$1
  local port=$2
  local service=$3
  echo -e "${YELLOW}Checking if port $port is open for $service...${NC}"
  nc -z -w 5 $host $port
  if [ $? -eq 0 ]; then
    echo -e "${GREEN}✓ Port $port is open for $service${NC}"
    return 0
  else
    echo -e "${RED}✗ Port $port is closed for $service${NC}"
    return 1
  fi
}

# Function to check HTTP status
check_http_status() {
  local url=$1
  local service=$2
  echo -e "${YELLOW}Checking HTTP status for $service at $url...${NC}"
  status=$(curl -s -o /dev/null -w "%{http_code}" $url)
  if [[ $status == 2* ]]; then
    echo -e "${GREEN}✓ $service is accessible (HTTP $status)${NC}"
    return 0
  else
    echo -e "${RED}✗ $service returned HTTP $status${NC}"
    return 1
  fi
}

# Check Docker status
echo -e "\n${BLUE}[1/6] Checking Docker status...${NC}"
if docker info &>/dev/null; then
  echo -e "${GREEN}✓ Docker is running${NC}"
else
  echo -e "${RED}✗ Docker is not running${NC}"
  echo -e "${YELLOW}Try running: docker --version${NC}"
  echo -e "${YELLOW}If Docker is installed, try restarting it with: sudo systemctl restart docker${NC}"
  exit 1
fi

# Check Docker Compose
echo -e "\n${BLUE}[2/6] Checking Docker Compose...${NC}"
if docker-compose version &>/dev/null; then
  echo -e "${GREEN}✓ Docker Compose is installed${NC}"
else
  echo -e "${RED}✗ Docker Compose is not installed or not in PATH${NC}"
  exit 1
fi

# Check running containers
echo -e "\n${BLUE}[3/6] Checking container status...${NC}"
echo -e "${YELLOW}Running containers:${NC}"
docker-compose ps

# Check for unhealthy containers
echo -e "\n${BLUE}[4/6] Checking for unhealthy containers...${NC}"
unhealthy=$(docker ps --filter health=unhealthy --format "{{.Names}}")
if [ -z "$unhealthy" ]; then
  echo -e "${GREEN}✓ No unhealthy containers found${NC}"
else
  echo -e "${RED}✗ Unhealthy containers found: $unhealthy${NC}"
  for container in $unhealthy; do
    echo -e "${YELLOW}Logs for $container:${NC}"
    docker logs --tail 20 $container
  done
fi

# Check network connectivity
echo -e "\n${BLUE}[5/6] Checking network connectivity...${NC}"
check_port localhost 8083 "Web Server"
web_port=$?

# Check HTTP services
echo -e "\n${BLUE}[6/6] Checking HTTP services...${NC}"
if [ $web_port -eq 0 ]; then
  check_http_status "http://localhost:8083" "Frontend"
  frontend_http=$?
  
  check_http_status "http://localhost:8083/api/health" "API"
  api_http=$?
else
  frontend_http=1
  api_http=1
fi

# Check domain resolution
echo -e "\n${BLUE}[7/7] Checking domain resolution...${NC}"
echo -e "${YELLOW}Resolving ubermensch-staging.com...${NC}"
if nslookup ubermensch-staging.com &>/dev/null; then
  echo -e "${GREEN}✓ Domain resolves successfully${NC}"
  
  # Check if domain resolves to expected IP
  ip=$(nslookup ubermensch-staging.com | grep -oE '([0-9]{1,3}\.){3}[0-9]{1,3}' | tail -1)
  echo -e "${GREEN}✓ Domain resolves to IP: $ip${NC}"
  
  # Check if we can reach the services via domain
  check_port ubermensch-staging.com 8083 "Web Server via domain"
  
  # Check HTTP services via domain
  check_http_status "http://ubermensch-staging.com:8083" "Frontend via domain"
  check_http_status "http://ubermensch-staging.com:8083/api/health" "API via domain"
else
  echo -e "${RED}✗ Domain resolution failed${NC}"
fi

# Check Nginx configuration
echo -e "\n${BLUE}Checking Nginx configuration...${NC}"
docker exec $(docker-compose ps -q frontend) nginx -t 2>&1 || echo -e "${RED}✗ Nginx configuration test failed${NC}"

# Check Nginx proxy settings
echo -e "\n${BLUE}Checking Nginx proxy settings...${NC}"
docker exec $(docker-compose ps -q frontend) grep -A 10 "location /api/" /etc/nginx/conf.d/default.conf || echo -e "${RED}✗ API proxy configuration not found${NC}"

# Summary
echo -e "\n${BLUE}========================================${NC}"
echo -e "${BLUE}              SUMMARY                   ${NC}"
echo -e "${BLUE}========================================${NC}"

if [ $web_port -eq 0 ] && [ $frontend_http -eq 0 ] && [ $api_http -eq 0 ]; then
  echo -e "${GREEN}✓ All services appear to be healthy!${NC}"
else
  echo -e "${RED}✗ Some services have issues:${NC}"
  
  if [ $web_port -ne 0 ] || [ $frontend_http -ne 0 ]; then
    echo -e "${RED}  - Frontend issues detected${NC}"
    echo -e "${YELLOW}    Try running: ./fix-frontend.sh${NC}"
  fi
  
  if [ $api_http -ne 0 ]; then
    echo -e "${RED}  - API issues detected${NC}"
    echo -e "${YELLOW}    Check backend logs: docker-compose logs backend${NC}"
  fi
  
  echo -e "\n${YELLOW}Recommended actions:${NC}"
  echo -e "1. ${YELLOW}Check Docker logs:${NC} docker-compose logs"
  echo -e "2. ${YELLOW}Restart all services:${NC} ./deploy.sh"
  echo -e "3. ${YELLOW}Check Nginx configuration:${NC} docker exec \$(docker-compose ps -q frontend) cat /etc/nginx/conf.d/default.conf"
  echo -e "4. ${YELLOW}Check environment variables:${NC} docker-compose config"
fi

echo -e "\n${BLUE}========================================${NC}" 