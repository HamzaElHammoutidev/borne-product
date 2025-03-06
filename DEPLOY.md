# Production Deployment Guide

This guide explains how to deploy the application to a production server using Docker Compose.

## Prerequisites

- Docker and Docker Compose installed on your server
- SSL certificates for your domain
- Domain name pointing to your server

## SSL Certificate Setup

1. Place your SSL certificates in a directory named `ssl` in the project root:
   ```
   ssl/
   ├── certs/
   │   ├── ubermensch-staging_com.crt
   │   └── ubermensch-staging_com.ca-bundle
   └── private/
       └── ubermensch-staging_com.key
   ```

2. Ensure proper permissions:
   ```bash
   chmod -R 600 ./ssl/private
   chmod -R 644 ./ssl/certs
   ```

## Deployment Steps

1. Clone the repository to your server:
   ```bash
   git clone <your-repository-url>
   cd <repository-directory>
   ```

2. Create the SSL directory structure and copy your certificates:
   ```bash
   mkdir -p ssl/certs ssl/private
   # Copy your certificates to the appropriate directories
   ```

3. Update environment variables in `docker-compose.prod.yml` if needed:
   - Set a secure `JWT_SECRET` for the backend service
   - Adjust the `VITE_API_URL` if your domain is different

4. Build and start the containers:
   ```bash
   docker-compose -f docker-compose.prod.yml up -d
   ```

5. Verify the deployment:
   ```bash
   docker-compose -f docker-compose.prod.yml ps
   ```

## Accessing the Application

- Frontend: https://ubermensch-staging.com:8082
- Backend API: https://ubermensch-staging.com:5000
- Main site: https://ubermensch-staging.com

## Maintenance

### Viewing Logs

```bash
# View logs for all services
docker-compose -f docker-compose.prod.yml logs

# View logs for a specific service
docker-compose -f docker-compose.prod.yml logs frontend
docker-compose -f docker-compose.prod.yml logs backend
docker-compose -f docker-compose.prod.yml logs nginx
```

### Updating the Application

```bash
# Pull the latest code
git pull

# Rebuild and restart the containers
docker-compose -f docker-compose.prod.yml down
docker-compose -f docker-compose.prod.yml up -d --build
```

### Backing Up the Database

```bash
# Create a backup directory
mkdir -p backups

# Copy the database file
cp -r server/database backups/database-$(date +%Y%m%d)
```

## Troubleshooting

### SSL Certificate Issues

If you encounter SSL certificate issues, verify:
- Certificate paths in `nginx.prod.conf` are correct
- Certificates are valid and not expired
- Proper permissions are set on certificate files

### Container Connectivity Issues

If services can't communicate:
- Check that all services are running: `docker-compose -f docker-compose.prod.yml ps`
- Inspect the Docker network: `docker network inspect bizsecure-portal_app-network`
- Check logs for specific errors: `docker-compose -f docker-compose.prod.yml logs` 