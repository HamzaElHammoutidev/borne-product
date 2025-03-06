# Integrating Docker Containers with Apache

This document explains how to deploy your application using Docker Compose and integrate it with your existing Apache configuration.

## Overview

Your setup consists of:

1. **Apache Web Server**: Already configured on your server with SSL certificates and virtual hosts for different ports
2. **Docker Containers**: Will run your frontend and backend applications
3. **Integration**: Apache will proxy requests to the Docker containers

## Files Created for Deployment

1. **docker-compose.simple.yml**: A simple Docker Compose configuration that exposes the necessary ports
2. **docker-compose.fixed-ip.yml**: A Docker Compose configuration with fixed IP addresses for more reliable integration
3. **update-apache-config.sh**: A script to update your Apache configuration with the correct Docker container IPs
4. **DEPLOY-APACHE.md**: Detailed deployment instructions

## Deployment Options

You have two options for deployment:

### Option 1: Simple Deployment (Dynamic IPs)

Use `docker-compose.simple.yml` and run the `update-apache-config.sh` script whenever containers are restarted to update Apache with the new IPs.

```bash
# Deploy containers
docker-compose -f docker-compose.simple.yml up -d

# Update Apache config with container IPs
./update-apache-config.sh

# Restart Apache
sudo systemctl restart apache2
```

### Option 2: Fixed IP Deployment

Use `docker-compose.fixed-ip.yml` which assigns fixed IPs to containers, making Apache configuration more stable.

```bash
# Deploy containers with fixed IPs
docker-compose -f docker-compose.fixed-ip.yml up -d
```

Then update your Apache configuration manually to use these IPs:
- Frontend: 172.20.0.2:8082
- Backend: 172.20.0.3:5000

## Apache Configuration

Your existing Apache configuration already has:

```apache
# Frontend (port 8082)
<VirtualHost *:8082>
    # ...
    ProxyPass / http://172.17.0.2:8082/
    ProxyPassReverse / http://172.17.0.2:8082/
    # ...
</VirtualHost>

# Backend (port 5000)
<VirtualHost *:5000>
    # ...
    ProxyPass / http://172.17.0.2:5000/
    ProxyPassReverse / http://172.17.0.2:5000/
    # ...
</VirtualHost>
```

You'll need to update the IP addresses (172.17.0.2) to match your Docker container IPs.

## Troubleshooting

### Container IP Address Issues

If Apache can't connect to the Docker containers:

1. Verify containers are running:
   ```bash
   docker-compose -f docker-compose.simple.yml ps
   ```

2. Check container IPs:
   ```bash
   docker inspect -f '{{range .NetworkSettings.Networks}}{{.IPAddress}}{{end}}' $(docker-compose -f docker-compose.simple.yml ps -q frontend)
   docker inspect -f '{{range .NetworkSettings.Networks}}{{.IPAddress}}{{end}}' $(docker-compose -f docker-compose.simple.yml ps -q backend)
   ```

3. Update Apache configuration with correct IPs.

### Testing the Connection

To test if Apache can reach the Docker containers:

```bash
# From your server
curl http://[container-ip]:8082
curl http://[container-ip]:5000
```

If these work but the Apache proxy doesn't, check your Apache configuration.

## Maintenance

See the `DEPLOY-APACHE.md` file for detailed maintenance instructions, including:
- Viewing logs
- Updating the application
- Backing up the database 