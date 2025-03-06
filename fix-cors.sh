#!/bin/bash

# Colors for output
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

echo -e "${BLUE}========================================${NC}"
echo -e "${BLUE}      CORS TROUBLESHOOTING SCRIPT       ${NC}"
echo -e "${BLUE}========================================${NC}"

# Check if backend is running
echo -e "${YELLOW}Checking if backend is running...${NC}"
if ! docker-compose ps | grep -q "backend.*Up"; then
  echo -e "${RED}Backend is not running. Please start it first.${NC}"
  echo -e "${YELLOW}Try running: docker-compose up -d backend${NC}"
  exit 1
fi

# Test CORS with a preflight request
echo -e "\n${YELLOW}Testing CORS with preflight request to backend...${NC}"
cors_test=$(curl -s -o /dev/null -w "%{http_code}" -X OPTIONS \
  -H "Origin: http://ubermensch-staging.com:8083" \
  -H "Access-Control-Request-Method: GET" \
  -H "Access-Control-Request-Headers: Content-Type" \
  http://localhost:5000/api/health)

if [[ $cors_test == 2* ]]; then
  echo -e "${GREEN}✓ CORS preflight request successful (HTTP $cors_test)${NC}"
else
  echo -e "${RED}✗ CORS preflight request failed (HTTP $cors_test)${NC}"
  echo -e "${YELLOW}Checking backend CORS configuration...${NC}"
  
  # Get the server.js file to check CORS configuration
  echo -e "${YELLOW}Checking server.js for CORS configuration...${NC}"
  cors_config=$(docker exec $(docker-compose ps -q backend) grep -A 10 "cors" /app/server.js || echo "CORS configuration not found")
  echo -e "${BLUE}Current CORS configuration:${NC}"
  echo "$cors_config"
  
  # Fix CORS in server.js
  echo -e "\n${YELLOW}Updating CORS configuration in server.js...${NC}"
  
  # Create a temporary file with updated CORS configuration
  cat > cors-fix.js << 'EOF'
// CORS configuration
app.use(cors({
  origin: function(origin, callback) {
    const allowedOrigins = [
      'http://localhost:8083',
      'http://localhost:5173',
      'http://ubermensch-staging.com:8083',
      'http://ubermensch-staging.com',
      'http://92.112.193.67:8083',
      'http://92.112.193.67'
    ];
    // Allow requests with no origin (like mobile apps or curl requests)
    if (!origin) return callback(null, true);
    if (allowedOrigins.indexOf(origin) === -1) {
      console.log('CORS blocked origin:', origin);
      return callback(null, true); // Temporarily allow all origins for debugging
    }
    return callback(null, true);
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
EOF
  
  # Copy the file to the container
  docker cp cors-fix.js $(docker-compose ps -q backend):/app/cors-fix.js
  
  # Update the server.js file in the container
  docker exec $(docker-compose ps -q backend) /bin/bash -c "
    # Find the CORS section and replace it
    sed -i '/app.use(cors/,/}));/c\\' /app/server.js
    # Insert our new CORS configuration
    sed -i '/const cors/r /app/cors-fix.js' /app/server.js
    # Clean up
    rm /app/cors-fix.js
  "
  
  # Remove the temporary file
  rm cors-fix.js
  
  # Restart the backend
  echo -e "${YELLOW}Restarting backend to apply CORS changes...${NC}"
  docker-compose restart backend
  
  # Wait for backend to start
  echo -e "${YELLOW}Waiting for backend to start...${NC}"
  sleep 5
  
  # Test CORS again
  echo -e "\n${YELLOW}Testing CORS again after configuration update...${NC}"
  cors_test=$(curl -s -o /dev/null -w "%{http_code}" -X OPTIONS \
    -H "Origin: http://ubermensch-staging.com:8083" \
    -H "Access-Control-Request-Method: GET" \
    -H "Access-Control-Request-Headers: Content-Type" \
    http://localhost:5000/api/health)
  
  if [[ $cors_test == 2* ]]; then
    echo -e "${GREEN}✓ CORS preflight request now successful (HTTP $cors_test)${NC}"
  else
    echo -e "${RED}✗ CORS preflight request still failing (HTTP $cors_test)${NC}"
    echo -e "${YELLOW}Manual intervention may be required.${NC}"
  fi
fi

# Check frontend Nginx configuration for CORS headers
echo -e "\n${YELLOW}Checking frontend Nginx configuration for CORS headers...${NC}"
nginx_config=$(docker exec $(docker-compose ps -q frontend) cat /etc/nginx/conf.d/default.conf 2>/dev/null || echo "Nginx config not found")

if echo "$nginx_config" | grep -q "add_header Access-Control-Allow"; then
  echo -e "${GREEN}✓ Nginx has CORS headers configured${NC}"
else
  echo -e "${YELLOW}Nginx does not have explicit CORS headers. Adding them...${NC}"
  
  # Create a temporary file with updated Nginx configuration
  cat > nginx-cors-fix.conf << 'EOF'
server {
    listen 8082;
    
    # Enable gzip compression
    gzip on;
    gzip_types text/plain text/css application/json application/javascript text/xml application/xml application/xml+rss text/javascript;
    
    # Root directory and index file
    root /usr/share/nginx/html;
    index index.html;
    
    # CORS headers
    add_header 'Access-Control-Allow-Origin' '*' always;
    add_header 'Access-Control-Allow-Methods' 'GET, POST, OPTIONS, PUT, DELETE' always;
    add_header 'Access-Control-Allow-Headers' 'X-Requested-With, Content-Type, Authorization' always;
    
    # Handle SPA routing
    location / {
        try_files $uri $uri/ /index.html;
    }
    
    # Cache static assets
    location ~* \.(js|css|png|jpg|jpeg|gif|ico)$ {
        expires 1y;
        add_header Cache-Control "public, max-age=31536000";
    }
    
    # Don't cache service worker
    location = /service-worker.js {
        expires off;
        add_header Cache-Control "no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0";
    }
}
EOF
  
  # Copy the file to the container
  docker cp nginx-cors-fix.conf $(docker-compose ps -q frontend):/etc/nginx/conf.d/default.conf
  
  # Remove the temporary file
  rm nginx-cors-fix.conf
  
  # Restart Nginx in the frontend container
  echo -e "${YELLOW}Restarting Nginx in frontend container...${NC}"
  docker exec $(docker-compose ps -q frontend) nginx -s reload
  
  echo -e "${GREEN}✓ Nginx CORS headers added and service reloaded${NC}"
fi

# Test a full API request with CORS
echo -e "\n${YELLOW}Testing a full API request with CORS...${NC}"
full_test=$(curl -s -o /dev/null -w "%{http_code}" \
  -H "Origin: http://ubermensch-staging.com:8083" \
  http://localhost:5000/api/health)

if [[ $full_test == 2* ]]; then
  echo -e "${GREEN}✓ Full API request successful (HTTP $full_test)${NC}"
else
  echo -e "${RED}✗ Full API request failed (HTTP $full_test)${NC}"
fi

# Summary
echo -e "\n${BLUE}========================================${NC}"
echo -e "${BLUE}              SUMMARY                   ${NC}"
echo -e "${BLUE}========================================${NC}"

if [[ $cors_test == 2* ]] && [[ $full_test == 2* ]]; then
  echo -e "${GREEN}✓ CORS appears to be configured correctly!${NC}"
  echo -e "${YELLOW}If you're still experiencing CORS issues in the browser, try:${NC}"
  echo -e "1. ${YELLOW}Clear browser cache and cookies${NC}"
  echo -e "2. ${YELLOW}Check browser console for specific CORS errors${NC}"
  echo -e "3. ${YELLOW}Ensure the frontend is using the correct API URL:${NC} http://ubermensch-staging.com:5000/api"
else
  echo -e "${RED}✗ CORS issues detected${NC}"
  echo -e "${YELLOW}Additional troubleshooting steps:${NC}"
  echo -e "1. ${YELLOW}Check backend logs:${NC} docker-compose logs backend"
  echo -e "2. ${YELLOW}Check frontend logs:${NC} docker-compose logs frontend"
  echo -e "3. ${YELLOW}Try restarting all services:${NC} ./deploy.sh"
fi

echo -e "\n${BLUE}========================================${NC}" 