# BizSecure Portal - Enterprise Invoice Management System

A comprehensive business management platform featuring a React frontend and Spring Boot API backend, designed for enterprise-level invoice and client management.

## 🏗️ Architecture

This project follows a modern full-stack architecture:

- **Frontend**: React + TypeScript + Vite + shadcn/ui + Tailwind CSS
- **Backend**: Spring Boot 3.x + Java 17 + Spring Security + JWT
- **Database**: H2 (development) / PostgreSQL (production)
- **Testing**: Karate API testing framework
- **Documentation**: Swagger/OpenAPI

## 🚀 Quick Start

### Prerequisites

- **Node.js 18+** and npm
- **Java 17+** 
- **Maven 3.6+**
- **Git**

### 1. Clone and Setup

```bash
# Clone the repository
git clone <YOUR_GIT_URL>
cd bizsecure-portal

# Install frontend dependencies
npm install
```

### 2. Environment Configuration

```bash
# Copy the environment template
cp env.template .env

# Edit .env with your configuration (optional for development)
# The API server will use default H2 database settings
```

### 3. Development Workflow

#### Option A: Run Everything Together (Recommended)
```bash
# Start both frontend and API server simultaneously
npm run dev:full
```

#### Option B: Run Services Separately
```bash
# Terminal 1: Start the API server
npm run dev:api

# Terminal 2: Start the frontend
npm run dev:frontend
```

#### Option C: Run Only Frontend (if API is already running)
```bash
npm run dev
```

### 4. Access the Application

- **Frontend**: http://localhost:5173
- **API Server**: http://localhost:3001/api
- **API Documentation**: http://localhost:3001/api/swagger-ui.html
- **Health Check**: http://localhost:3001/api/health

## 🛠️ Available Scripts

### Frontend Scripts
```bash
npm run dev              # Start frontend development server
npm run dev:frontend     # Same as above (explicit)
npm run build            # Build frontend for production
npm run build:dev        # Build frontend in development mode
npm run preview          # Preview production build locally
npm run lint             # Run ESLint on frontend code
```

### Backend Scripts
```bash
npm run dev:api          # Start Spring Boot API server
npm run build:api        # Build API server JAR file
npm run test:api         # Run all API tests
npm run test:api:karate  # Run Karate API tests specifically
npm run lint:api         # Run Maven checkstyle on API code
npm run clean:api        # Clean API build artifacts
```

### Full Stack Scripts
```bash
npm run dev:full         # Start both frontend and API server
npm run build:all        # Build both frontend and API
npm run clean            # Clean all build artifacts
```

### Docker Scripts
```bash
npm run docker:build     # Build Docker images
npm run docker:up        # Start services with Docker Compose
npm run docker:down      # Stop Docker services
npm run docker:logs      # View Docker service logs
```

## 🧪 Testing

### API Testing with Karate
```bash
# Run all API tests
npm run test:api

# Run specific Karate test suite
npm run test:api:karate

# Run tests with coverage
cd apps/api-server && mvn test jacoco:report
```

### Frontend Testing
```bash
# Run frontend tests (if configured)
npm test

# Run E2E tests with Playwright
npx playwright test
```

## 🔧 Development Tips

### API Development
- The API server runs on port 3001 by default
- H2 in-memory database is used for development (data resets on restart)
- Swagger UI is available at `/api/swagger-ui.html`
- All API endpoints are prefixed with `/api`

### Frontend Development
- Frontend runs on port 5173 (Vite default)
- Hot reload is enabled for both frontend and backend
- Environment variables are prefixed with `VITE_`

### Database
- Development uses H2 in-memory database
- Production uses PostgreSQL
- Database migrations are handled by Flyway (disabled in dev)

## 🐳 Docker Deployment

### Using Docker Compose (Recommended)

```bash
# Build and start all services
npm run docker:up

# View logs
npm run docker:logs

# Stop services
npm run docker:down
```

### Manual Docker Commands

```bash
# Build the Docker image
docker build -t bizsecure-portal .

# Run the container
docker run -d -p 8083:8083 --name bizsecure-portal bizsecure-portal

# Stop the container
docker stop bizsecure-portal
```

## 🔐 Authentication & Security

### Getting Started with Authentication

1. **Register a new user**:
   ```bash
   curl -X POST http://localhost:3001/api/auth/register \
     -H "Content-Type: application/json" \
     -d '{
       "email": "admin@bizsecure.com",
       "password": "Admin123!",
       "name": "Admin User",
       "businessName": "My Business",
       "address": "123 Business Street",
       "taxId": "TAX123456"
     }'
   ```

2. **Login to get JWT token**:
   ```bash
   curl -X POST http://localhost:3001/api/auth/login \
     -H "Content-Type: application/json" \
     -d '{
       "email": "admin@bizsecure.com",
       "password": "Admin123!"
     }'
   ```

3. **Use the token in subsequent requests**:
   ```bash
   curl -X GET http://localhost:3001/api/users/profile \
     -H "Authorization: Bearer YOUR_JWT_TOKEN"
   ```

## 📚 API Documentation

- **Swagger UI**: http://localhost:3001/api/swagger-ui.html
- **OpenAPI JSON**: http://localhost:3001/api/v3/api-docs
- **Health Check**: http://localhost:3001/api/health

## 🚨 Troubleshooting

### Common Issues

1. **Port Already in Use**:
   ```bash
   # Change API port
   cd apps/api-server && mvn spring-boot:run -Dspring-boot.run.arguments=--server.port=3002
   ```

2. **Maven Build Issues**:
   ```bash
   # Clean and rebuild
   cd apps/api-server && mvn clean compile
   ```

3. **Frontend Build Issues**:
   ```bash
   # Clear cache and reinstall
   rm -rf node_modules package-lock.json
   npm install
   ```

4. **Database Connection Issues**:
   - Check if H2 database is properly configured
   - Verify application.yml settings
   - Check logs for connection errors

### Getting Help

- Check the [API Documentation](http://localhost:3001/api/swagger-ui.html)
- Review the [API Server README](apps/api-server/README.md)
- Check application logs for detailed error messages
- Use the Postman collection for API testing

## 🏗️ Project Structure

```
bizsecure-portal/
├── apps/
│   ├── api-server/          # Spring Boot API backend
│   │   ├── src/main/java/   # Java source code
│   │   ├── src/test/        # Test files (including Karate)
│   │   └── pom.xml          # Maven configuration
│   └── web-client/          # React frontend (if separate)
├── src/                     # Main frontend source
├── docs/                    # Documentation
├── infrastructure/          # Docker, K8s, Terraform configs
├── tools/                   # Development tools and scripts
├── package.json             # Frontend dependencies and scripts
└── docker-compose.yml       # Docker services configuration
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

### Development Guidelines

- Follow existing code style and patterns
- Write comprehensive tests for new features
- Update documentation for API changes
- Ensure security best practices
- Use meaningful commit messages
