# Docker Deployment Guide

This guide explains how to deploy the application using Docker Compose.

## Prerequisites

- Docker and Docker Compose installed on your server
- Git to clone the repository

## Deployment Steps

1. Clone the repository to your server:
   ```bash
   git clone <your-repository-url>
   cd <repository-directory>
   ```

2. Build and start the containers:
   ```bash
   docker-compose up -d
   ```

   This will:
   - Build the frontend and backend Docker images
   - Start the containers in detached mode
   - Set up the network between them

3. Verify the services are running:
   ```bash
   docker-compose ps
   ```

## Accessing the Application

- Frontend: http://your-server-ip:8083
- Backend API: http://your-server-ip:5000/api
- API Documentation: http://your-server-ip:5000/api/docs

## Configuration

### Environment Variables

The Docker Compose setup uses the following environment variables:

**Frontend:**
- `NODE_ENV`: Set to "production" by default
- `VITE_API_URL`: URL of the backend API (default: http://backend:5000/api)
  - Note: This uses the Docker service name 'backend' for container-to-container communication

**Backend:**
- `NODE_ENV`: Set to "production" by default
- `PORT`: The port the API server runs on (default: 5000)

You can modify these in the `docker-compose.yml` file.

### Port Configuration

The default port mappings are:
- Frontend: 8083 (host) -> 8082 (container)
- Backend: 5000 (host) -> 5000 (container)

If these ports are already in use on your server, you can modify them in the `docker-compose.yml` file.

### Persistent Data

The SQLite database file is mounted as a volume to ensure data persistence:
```yaml
volumes:
  - ./server/database.sqlite:/app/database.sqlite
```

## Maintenance

### Viewing Logs

```bash
# View logs for all services
docker-compose logs

# View logs for a specific service
docker-compose logs frontend
docker-compose logs backend

# Follow logs in real-time
docker-compose logs -f
```

### Updating the Application

1. Pull the latest code:
   ```bash
   git pull
   ```

2. Rebuild and restart the containers:
   ```bash
   docker-compose down
   docker-compose up -d --build
   ```

### Stopping the Application

```bash
docker-compose down
```

## Troubleshooting

1. If the frontend can't connect to the backend, check:
   - The backend container is running (`docker-compose ps`)
   - The `VITE_API_URL` environment variable is set correctly in docker-compose.yml
   - Network connectivity between containers
   - CORS configuration in the backend server

2. If the database isn't persisting data:
   - Ensure the volume mount is correct
   - Check file permissions on the host machine

3. SQLite3 Native Module Issues:
   - The backend Dockerfile includes necessary build tools (python3, make, g++, sqlite-dev) to compile the SQLite3 native module
   - If you encounter "Exec format error" with SQLite3, it means the pre-built binary is incompatible with the container architecture
   - The `--build-from-source` flag for npm ensures SQLite3 is compiled for the correct architecture
   - Python's `distutils` module is required for node-gyp, which is included by installing `py3-setuptools`

4. Package.json and Package-lock.json Inconsistencies:
   - The frontend Dockerfile uses `npm install` instead of `npm ci` to handle inconsistencies between package.json and package-lock.json
   - If you encounter issues with missing dependencies, you may need to update your package-lock.json locally with `npm install` before building

5. Port Conflicts:
   - If you encounter "address already in use" errors, modify the port mappings in docker-compose.yml
   - The default ports used are 8083 (frontend) and 5000 (backend)

6. API Connection Issues:
   - The error "net::ERR_BLOCKED_BY_CLIENT" might be caused by browser extensions (like ad blockers)
   - Try disabling browser extensions or using an incognito window
   - Ensure the CORS configuration in the backend allows requests from the frontend

7. For other issues, check the container logs:
   ```bash
   docker-compose logs
   ``` 