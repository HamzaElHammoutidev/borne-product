# Deployment Guide for Apache Integration

This guide explains how to deploy the application using Docker Compose while integrating with your existing Apache configuration.

## Prerequisites

- Docker and Docker Compose installed on your server
- Apache already configured with SSL as per your configuration
- Domain name pointing to your server

## Deployment Steps

1. Clone the repository to your server:
   ```bash
   git clone <your-repository-url>
   cd <repository-directory>
   ```

2. Update environment variables in `docker-compose.simple.yml` if needed:
   - Set a secure `JWT_SECRET` for the backend service

3. Build and start the containers:
   ```bash
   docker-compose -f docker-compose.simple.yml up -d
   ```

4. Verify the deployment:
   ```bash
   docker-compose -f docker-compose.simple.yml ps
   ```

## How It Works with Apache

This setup works with your existing Apache configuration as follows:

1. The Docker containers expose ports 8082 (frontend) and 5000 (backend) on the host machine
2. Your Apache configuration proxies requests to these ports:
   - Frontend requests on port 8082 go to `http://172.17.0.2:8082/`
   - Backend requests on port 5000 go to `http://172.17.0.2:5000/`

Note: The IP address `172.17.0.2` in your Apache configuration should be the Docker host IP. If the containers can't be reached, you may need to update this IP address to match your Docker network.

## Verifying the Connection

To verify that Apache can connect to the Docker containers:

1. Check that the containers are running:
   ```bash
   docker-compose -f docker-compose.simple.yml ps
   ```

2. Get the IP addresses of the containers:
   ```bash
   docker inspect -f '{{range .NetworkSettings.Networks}}{{.IPAddress}}{{end}}' $(docker-compose -f docker-compose.simple.yml ps -q frontend)
   docker inspect -f '{{range .NetworkSettings.Networks}}{{.IPAddress}}{{end}}' $(docker-compose -f docker-compose.simple.yml ps -q backend)
   ```

3. Update your Apache configuration if needed to use these IP addresses.

## Maintenance

### Viewing Logs

```bash
# View logs for all services
docker-compose -f docker-compose.simple.yml logs

# View logs for a specific service
docker-compose -f docker-compose.simple.yml logs frontend
docker-compose -f docker-compose.simple.yml logs backend
```

### Updating the Application

```bash
# Pull the latest code
git pull

# Rebuild and restart the containers
docker-compose -f docker-compose.simple.yml down
docker-compose -f docker-compose.simple.yml up -d --build
```

### Backing Up the Database

```bash
# Create a backup directory
mkdir -p backups

# Copy the database file
cp -r server/database backups/database-$(date +%Y%m%d)
```

## Troubleshooting

### Container IP Address Issues

If Apache can't connect to the Docker containers, you may need to:

1. Check the actual IP addresses of your containers:
   ```bash
   docker inspect -f '{{range .NetworkSettings.Networks}}{{.IPAddress}}{{end}}' $(docker-compose -f docker-compose.simple.yml ps -q frontend)
   ```

2. Update your Apache configuration with the correct IP addresses.

3. If using Docker's default bridge network, the IP might change when containers restart. Consider using a custom network with fixed IPs:
   ```yaml
   # In docker-compose.simple.yml
   networks:
     app-network:
       driver: bridge
       ipam:
         config:
           - subnet: 172.20.0.0/16
   
   services:
     frontend:
       # ...
       networks:
         app-network:
           ipv4_address: 172.20.0.2
     
     backend:
       # ...
       networks:
         app-network:
           ipv4_address: 172.20.0.3
   ```

### Port Conflicts

If you encounter port conflicts, ensure no other services on your server are using ports 8082 and 5000. 