# Deployment Guide for BizSecure Portal

This guide provides instructions for deploying and troubleshooting the BizSecure Portal application on the `ubermensch-staging.com` server.

## Deployment Scripts

We've created several scripts to help with deployment and troubleshooting:

### 1. Main Deployment Script (`deploy.sh`)

This script handles the complete deployment process:

```bash
./deploy.sh
```

The script will:
- Stop existing containers
- Clean up dangling images
- Build and start containers with the correct environment variables
- Check the health of the containers
- Test API connectivity

### 2. Frontend Troubleshooting Script (`fix-frontend.sh`)

If you're experiencing issues specifically with the frontend:

```bash
./fix-frontend.sh
```

This script will:
- Stop and remove the frontend container
- Rebuild the frontend with explicit API URL
- Start the frontend container
- Check if it's running correctly
- Try alternative approaches if needed

### 3. Health Check Script (`health-check.sh`)

For a comprehensive health check of all services:

```bash
./health-check.sh
```

This script performs a detailed diagnostic of:
- Docker status
- Container health
- Network connectivity
- HTTP services
- Domain resolution
- And provides a summary with recommended actions

### 4. CORS Troubleshooting Script (`fix-cors.sh`)

If you're experiencing CORS issues:

```bash
./fix-cors.sh
```

This script will:
- Test CORS with preflight requests
- Check and update backend CORS configuration
- Check and update frontend Nginx CORS headers
- Test a full API request with CORS
- Provide a summary and additional troubleshooting steps

## Docker Compose Files

We have two Docker Compose files:

1. **Standard Configuration** (`docker-compose.yml`):
   - The default configuration with health checks and all services

2. **Simplified Configuration** (`docker-compose.simple.yml`):
   - A simplified version for troubleshooting
   - Can be used with: `docker-compose -f docker-compose.simple.yml up -d`

## Accessing the Application

Once deployed, the application can be accessed at:

- **Frontend**: http://ubermensch-staging.com:8083
- **Backend API**: http://ubermensch-staging.com:5000/api
- **API Documentation**: http://ubermensch-staging.com:5000/api-docs

## Common Issues and Solutions

### Frontend Container Unhealthy

If the frontend container is marked as unhealthy:

1. Run the frontend troubleshooting script:
   ```bash
   ./fix-frontend.sh
   ```

2. Check the Nginx configuration:
   ```bash
   docker exec $(docker-compose ps -q frontend) cat /etc/nginx/conf.d/default.conf
   ```

### CORS Issues

If you're experiencing CORS errors in the browser console:

1. Run the CORS troubleshooting script:
   ```bash
   ./fix-cors.sh
   ```

2. Ensure the frontend is using the correct API URL:
   - It should be `http://ubermensch-staging.com:5000/api`
   - Check the environment variable in `docker-compose.yml`

### Backend API Not Accessible

If the backend API is not accessible:

1. Check if the backend container is running:
   ```bash
   docker-compose ps
   ```

2. Check the backend logs:
   ```bash
   docker-compose logs backend
   ```

3. Ensure port 5000 is open on the server:
   ```bash
   curl -v http://ubermensch-staging.com:5000/api/health
   ```

## Manual Deployment Steps

If you need to deploy manually:

1. Clone the repository:
   ```bash
   git clone <repository-url>
   cd bizsecure-portal
   ```

2. Build and start the containers:
   ```bash
   docker-compose build --build-arg VITE_API_URL=http://ubermensch-staging.com:5000/api frontend
   docker-compose up -d
   ```

3. Check the status:
   ```bash
   docker-compose ps
   ```

## Server Information

- **Server**: ubermensch-staging.com (IP: 92.112.193.67)
- **Frontend Port**: 8083
- **Backend Port**: 5000
- **Nginx Configuration**: `/etc/nginx/conf.d/default.conf` in the frontend container

## Troubleshooting Checklist

If you encounter issues:

1. Run the health check script:
   ```bash
   ./health-check.sh
   ```

2. Check if the domain resolves correctly:
   ```bash
   nslookup ubermensch-staging.com
   ```

3. Check if ports are open:
   ```bash
   curl -v http://ubermensch-staging.com:8083
   curl -v http://ubermensch-staging.com:5000/api/health
   ```

4. Check Docker container logs:
   ```bash
   docker-compose logs
   ```

5. Try restarting all services:
   ```bash
   ./deploy.sh
   ```

## Support

If you continue to experience issues after trying these troubleshooting steps, please contact the development team for further assistance. 