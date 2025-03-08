# Docker Setup for BizSecure Portal

This document provides instructions for setting up and deploying the BizSecure Portal application using Docker.

## Requirements

- Docker and Docker Compose installed
- Git (to clone the repository)

## Quick Start

1. Clone the repository:
   ```bash
   git clone https://github.com/yourusername/bizsecure-portal.git
   cd bizsecure-portal
   ```

2. Start the application:
   ```bash
   docker-compose up -d
   ```

3. The application will be available at:
   - Frontend: http://localhost:8082
   - Backend API: http://localhost:5000
   - API Documentation: http://localhost:5000/api/docs

## Services

The Docker setup includes two main services:

1. **invoice-app**: The frontend application (React/Vite)
   - Port: 8082
   - Environment variables:
     - `NODE_ENV`: Set to `production`
     - `VITE_API_URL`: URL for the API

2. **invoice-api**: The backend API service (Node.js/Express)
   - Port: 5000
   - Environment variables:
     - `NODE_ENV`: Set to `production`
     - `PORT`: Set to `5000`
   - Volumes:
     - `./server/src:/app/src`: Source code
     - `./server/database:/app/database`: Database modules
     - `./server/scripts:/app/scripts`: Script files
     - `server_data:/app/data`: Persistent data storage
     - `/app/node_modules`: Node modules

## Enterprise-Based Filtering

The application is configured with enterprise-based filtering, which provides data isolation between different enterprises. When the container starts, it:

1. Initializes the database
2. Runs migrations to add `enterpriseId` columns to all relevant tables
3. Seeds demo data with enterprises, users, clients, quotes, and invoices
4. Verifies the enterprise-based filtering setup

## Demo Accounts

The seeding process creates the following demo accounts:

### ABC Consulting
- Admin: admin@abcconsulting.com / password123
- User: alice@abcconsulting.com / password123

### XYZ Solutions
- Admin: admin@xyzsolutions.com / password123
- User: bob@xyzsolutions.com / password123

## Troubleshooting

If you encounter issues with the Docker setup, you can use the provided debugging tools:

1. **Check container logs**:
   ```bash
   docker-compose logs invoice-api
   ```

2. **Run the debug script**:
   ```bash
   chmod +x server/docker-debug.sh
   ./server/docker-debug.sh
   ```

3. **Interactive shell in the container**:
   ```bash
   docker-compose run --rm invoice-api /bin/bash
   ```

4. **Verify the environment setup**:
   ```bash
   docker-compose run --rm invoice-api node scripts/docker-check.js
   ```

5. **Manually run the setup script**:
   ```bash
   docker-compose run --rm invoice-api sh docker-setup.sh
   ```

## Data Persistence

All data is stored in the `server_data` Docker volume. This ensures that your data persists across container restarts. To backup your data, you can copy the SQLite database file from the container:

```bash
docker cp bizsecure-portal-invoice-api-1:/app/data/database.sqlite ./backup.sqlite
```

## Custom Deployment

To customize the deployment for your environment, modify the following files:

- `docker-compose.yml`: Configure services, ports, and volumes
- `server/Dockerfile`: Modify the backend service build
- `Dockerfile`: Modify the frontend service build
- `server/docker-setup.sh`: Adjust database initialization and seeding 