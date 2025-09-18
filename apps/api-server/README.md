# BizSecure Portal API

A comprehensive business management platform API built with Spring Boot, featuring JWT authentication, role-based access control, and enterprise-level security.

## 🚀 Features

- **Authentication & Authorization**: JWT-based authentication with role-based access control
- **User Management**: Complete user profile management and administration
- **Business Management**: Business settings and configuration management
- **Client Management**: Full CRUD operations for client data
- **Security**: Enterprise-level security with comprehensive protection
- **Documentation**: Interactive Swagger/OpenAPI documentation
- **Testing**: Comprehensive Postman collection for API testing

## 🛠️ Technology Stack

- **Java 17+**
- **Spring Boot 3.x**
- **Spring Security** with JWT
- **Spring Data JPA**
- **H2 Database** (development)
- **Maven** for dependency management
- **Swagger/OpenAPI** for documentation
- **Docker** support

## 📋 Prerequisites

- Java 17 or higher
- Maven 3.6+
- Docker (optional)
- Postman (for API testing)

## 🚀 Quick Start

### 1. Clone and Setup

```bash
git clone <repository-url>
cd bizsecure-portal/apps/api-server
```

### 2. Environment Configuration

Create a `.env` file in the root directory:

```bash
# JWT Configuration
JWT_SECRET=your-super-secret-jwt-key-change-in-production
JWT_EXPIRATION=86400000

# Database Configuration
DB_URL=jdbc:h2:mem:testdb
DB_USERNAME=sa
DB_PASSWORD=password

# CORS Configuration
CORS_ORIGINS=http://localhost:8080,http://localhost:3000,http://localhost:5173

# Server Configuration
SERVER_PORT=3001
```

### 3. Build and Run

```bash
# Build the project
mvn clean compile

# Run the application
mvn spring-boot:run
```

The API will be available at: `http://localhost:3001`

## 📚 API Documentation

### Swagger UI

Once the application is running, access the interactive API documentation at:

- **Swagger UI**: http://localhost:3001/swagger-ui.html
- **OpenAPI JSON**: http://localhost:3001/v3/api-docs

### Available Endpoints

#### Authentication (`/auth`)
- `POST /auth/login` - User login
- `POST /auth/register` - User registration
- `POST /auth/forgot-password` - Request password reset
- `POST /auth/reset-password` - Reset password
- `GET /auth/verify` - Verify token
- `GET /auth/health` - Health check

#### User Management (`/users`)
- `GET /users/profile` - Get user profile
- `PATCH /users/profile` - Update user profile
- `PATCH /users/change-password` - Change password
- `DELETE /users/profile` - Delete profile
- `GET /users` - Get all users (admin)
- `GET /users/business/{businessId}` - Get users by business
- `GET /users/{userId}` - Get user by ID
- `DELETE /users/{userId}` - Delete user (admin)

#### Business Management (`/business`)
- `GET /business/settings` - Get business settings
- `PATCH /business/settings` - Update business settings
- `GET /business/health` - Health check

#### Client Management (`/clients`)
- `POST /clients` - Create client
- `GET /clients` - Get all clients
- `GET /clients/{id}` - Get client by ID
- `PUT /clients/{id}` - Update client
- `DELETE /clients/{id}` - Delete client
- `GET /clients/search` - Search clients
- `GET /clients/stats` - Get client statistics

## 🔐 Authentication

### Getting Started

1. **Register a new user**:
   ```bash
   POST /auth/register
   {
     "email": "admin@bizsecure.com",
     "password": "Admin123!",
     "name": "Admin User",
     "businessName": "My Business",
     "address": "123 Business Street",
     "taxId": "TAX123456"
   }
   ```

2. **Login to get JWT token**:
   ```bash
   POST /auth/login
   {
     "email": "admin@bizsecure.com",
     "password": "Admin123!"
   }
   ```

3. **Use the token in subsequent requests**:
   ```bash
   Authorization: Bearer <your-jwt-token>
   ```

### Roles

- **USER**: Standard user with access to their own data
- **ADMIN**: Administrative user with system-wide access

## 🧪 Testing with Postman

### Import Collection

1. Open Postman
2. Click "Import" button
3. Select the `BizSecure_Portal_API.postman_collection.json` file
4. The collection will be imported with all endpoints and examples

### Setup Environment Variables

Create a Postman environment with these variables:

```
base_url: http://localhost:3001/api
auth_token: (leave empty, will be set after login)
business_id: (will be set after login)
user_id: (will be set after login)
```

### Testing Workflow

1. **Start with Authentication**:
   - Use "User Registration" to create a new account
   - Use "User Login" to authenticate and get token
   - Copy the token from response to `auth_token` variable

2. **Test User Management**:
   - "Get User Profile" to verify authentication
   - "Update User Profile" to test profile updates
   - "Change Password" to test password change

3. **Test Business Management**:
   - "Get Business Settings" to retrieve business info
   - "Update Business Settings" to modify business data

4. **Test Client Management**:
   - "Create Client" to add new clients
   - "Get All Clients" to list clients
   - "Update Client" and "Delete Client" for CRUD operations

### Automated Testing

The Postman collection includes:
- **Pre-request scripts** for automatic token management
- **Test scripts** for response validation
- **Environment variable management**
- **Example responses** for reference

## 🐳 Docker Support

### Build Docker Image

```bash
# Build the application
mvn clean package -DskipTests

# Build Docker image
docker build -t bizsecure-portal-api .
```

### Run with Docker

```bash
# Run the container
docker run -p 3001:3001 \
  -e JWT_SECRET=your-secret-key \
  -e DB_URL=jdbc:h2:mem:testdb \
  bizsecure-portal-api
```

### Docker Compose

```bash
# Start all services
docker-compose up -d

# View logs
docker-compose logs -f api-server
```

## 🔧 Development

### Project Structure

```
src/
├── main/
│   ├── java/
│   │   └── com/bizsecure/portal/
│   │       ├── config/          # Configuration classes
│   │       ├── security/        # Security configuration
│   │       ├── common/          # Shared utilities
│   │       └── module/          # Feature modules
│   │           ├── auth/        # Authentication module
│   │           ├── business/    # Business module
│   │           └── client/      # Client module
│   └── resources/
│       ├── application.yml      # Application configuration
│       └── db/migration/        # Database migrations
└── test/                        # Test files
```

### Running Tests

```bash
# Run all tests
mvn test

# Run specific test class
mvn test -Dtest=AuthControllerTest

# Run with coverage
mvn test jacoco:report
```

### Code Quality

```bash
# Check code style
mvn checkstyle:check

# Run static analysis
mvn spotbugs:check

# Security scan
mvn org.owasp:dependency-check-maven:check
```

## 🔒 Security Features

### Implemented Security Measures

- **JWT Authentication**: Secure token-based authentication
- **Role-Based Access Control**: ADMIN and USER roles
- **Password Security**: BCrypt hashing with strength 12
- **CORS Protection**: Configurable cross-origin resource sharing
- **Security Headers**: Comprehensive HTTP security headers
- **Input Validation**: Bean validation for all inputs
- **SQL Injection Protection**: JPA parameterized queries
- **XSS Protection**: Input sanitization and output encoding

### Security Headers

The API automatically adds these security headers:

- `X-Content-Type-Options: nosniff`
- `X-Frame-Options: DENY`
- `X-XSS-Protection: 1; mode=block`
- `Content-Security-Policy`
- `Strict-Transport-Security` (HTTPS)
- `Referrer-Policy: strict-origin-when-cross-origin`

## 📊 Monitoring and Logging

### Health Checks

- **Application Health**: `GET /health`
- **Auth Service**: `GET /auth/health`
- **Business Service**: `GET /business/health`

### Logging

Logs are written to:
- **Console**: Development and testing
- **File**: `application.log` (configurable)

Log levels can be configured in `application.yml`:

```yaml
logging:
  level:
    com.bizsecure.portal: INFO
    org.springframework.security: DEBUG
```

## 🚀 Deployment

### Production Configuration

1. **Update JWT Secret**:
   ```yaml
   app:
     jwt:
       secret: ${JWT_SECRET:your-production-secret-key}
   ```

2. **Configure Database**:
   ```yaml
   spring:
     datasource:
       url: ${DB_URL}
       username: ${DB_USERNAME}
       password: ${DB_PASSWORD}
   ```

3. **Set CORS Origins**:
   ```yaml
   cors:
     allowed-origins: ${CORS_ORIGINS:https://yourdomain.com}
   ```

### Environment Variables

Required environment variables for production:

```bash
JWT_SECRET=your-super-secure-production-secret
DB_URL=jdbc:postgresql://localhost:5432/bizsecure
DB_USERNAME=bizsecure_user
DB_PASSWORD=secure_password
CORS_ORIGINS=https://portal.bizsecure.com
SERVER_PORT=8080
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

### Development Guidelines

- Follow the existing code style
- Write comprehensive tests for new features
- Update documentation for API changes
- Ensure security best practices
- Use meaningful commit messages

## 📝 API Examples

### User Registration

```bash
curl -X POST http://localhost:3001/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "password": "Password123!",
    "name": "John Doe",
    "businessName": "Doe Enterprises",
    "address": "123 Business Ave",
    "taxId": "TAX123456"
  }'
```

### User Login

```bash
curl -X POST http://localhost:3001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "password": "Password123!"
  }'
```

### Get User Profile

```bash
curl -X GET http://localhost:3001/api/users/profile \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

### Create Client

```bash
curl -X POST http://localhost:3001/api/clients \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -d '{
    "name": "Client Company",
    "email": "client@company.com",
    "phone": "+1234567890",
    "address": "456 Client Street"
  }'
```

## 🆘 Troubleshooting

### Common Issues

1. **Port Already in Use**:
   ```bash
   # Change port in application.yml or use different port
   mvn spring-boot:run -Dspring-boot.run.arguments=--server.port=3002
   ```

2. **Database Connection Issues**:
   - Check database is running
   - Verify connection credentials
   - Ensure database exists

3. **JWT Token Issues**:
   - Check token expiration
   - Verify token format
   - Ensure proper Authorization header

4. **CORS Issues**:
   - Add your frontend URL to CORS_ORIGINS
   - Check preflight requests

### Getting Help

- Check the [Swagger documentation](http://localhost:3001/swagger-ui.html)
- Review the [Postman collection](./BizSecure_Portal_API.postman_collection.json)
- Check application logs for detailed error messages
- Contact the development team

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- Spring Boot team for the excellent framework
- Spring Security for robust security features
- Swagger/OpenAPI for documentation tools
- The open-source community for inspiration and tools
