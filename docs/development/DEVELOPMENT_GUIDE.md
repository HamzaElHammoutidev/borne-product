# BizSecure Portal - Development Guide

## Overview

This guide provides comprehensive instructions for setting up, developing, and contributing to the BizSecure Portal project. It covers everything from initial setup to advanced development practices.

## Prerequisites

### System Requirements
- **Operating System**: macOS, Windows, or Linux
- **Node.js**: Version 18.0.0 or higher
- **Java**: Version 17 or higher (OpenJDK recommended)
- **Maven**: Version 3.6 or higher
- **PostgreSQL**: Version 15 or higher
- **Git**: Version 2.30 or higher
- **Docker**: Version 20.0 or higher (optional but recommended)

### IDE Recommendations
- **Frontend**: VS Code with extensions:
  - TypeScript and JavaScript Language Features
  - ESLint
  - Prettier
  - Tailwind CSS IntelliSense
  - Auto Rename Tag
  - Bracket Pair Colorizer

- **Backend**: IntelliJ IDEA or VS Code with extensions:
  - Extension Pack for Java
  - Spring Boot Extension Pack
  - Maven for Java
  - SonarLint

## Project Setup

### 1. Clone the Repository

```bash
git clone https://github.com/bizsecure/portal.git
cd bizsecure-portal
```

### 2. Environment Configuration

#### Backend Configuration
```bash
# Navigate to API server
cd apps/api-server

# Copy environment template
cp .env.example .env

# Configure environment variables
export DB_USERNAME=postgres
export DB_PASSWORD=admin
export DB_URL=jdbc:postgresql://localhost:5433/bizsecure_portal
export JWT_SECRET=your-super-secret-jwt-key-change-in-production-min-32-chars
export JWT_EXPIRATION=86400000
export CORS_ORIGINS=http://localhost:5173
```

#### Frontend Configuration
```bash
# Navigate to web client
cd apps/web-client

# Copy environment template
cp .env.example .env.local

# Configure environment variables
VITE_API_URL=http://localhost:3001/api
VITE_ENABLE_MOCK=false
VITE_APP_TITLE=BizSecure Portal
```

### 3. Database Setup

#### Option A: Using Docker (Recommended)
```bash
# Start PostgreSQL container
docker run --name bizsecure-postgres \
  -e POSTGRES_DB=bizsecure_portal \
  -e POSTGRES_USER=postgres \
  -e POSTGRES_PASSWORD=admin \
  -p 5433:5432 \
  -d postgres:15-alpine

# Verify container is running
docker ps | grep bizsecure-postgres
```

#### Option B: Local PostgreSQL Installation
```bash
# Create database
createdb -U postgres bizsecure_portal

# Verify connection
psql -h localhost -U postgres -d bizsecure_portal -c "SELECT version();"
```

### 4. Install Dependencies

#### Root Dependencies
```bash
# Install workspace dependencies
npm install
```

#### Backend Dependencies
```bash
cd apps/api-server
./mvnw clean install
```

#### Frontend Dependencies
```bash
cd apps/web-client
npm install
```

### 5. Initial Data Setup

```bash
# Backend will automatically run Flyway migrations on startup
# Migrations are located in: apps/api-server/src/main/resources/db/migration/

# Optional: Load development data
cd apps/api-server
./mvnw spring-boot:run -Dspring.profiles.active=dev
```

## Development Workflow

### 1. Starting Development Servers

#### Option A: Start All Services (Recommended)
```bash
# From project root
npm run dev
```

#### Option B: Start Services Individually

**Backend:**
```bash
cd apps/api-server
./mvnw spring-boot:run
```

**Frontend:**
```bash
cd apps/web-client
npm run dev
```

### 2. Verify Setup

1. **Backend Health Check**:
   ```bash
   curl http://localhost:3001/api/health
   ```

2. **Frontend Access**:
   Navigate to `http://localhost:5173`

3. **Database Connection**:
   ```bash
   psql -h localhost -p 5433 -U postgres -d bizsecure_portal -c "\dt"
   ```

## Development Guidelines

### Code Organization

#### Backend Structure
```
apps/api-server/src/main/java/com/bizsecure/portal/
├── application/          # Application configuration
├── module/              # Business modules (hexagonal architecture)
│   ├── auth/           # Authentication module
│   ├── business/       # Business management
│   ├── client/         # Client management
│   └── shared/         # Shared components
└── common/             # Common utilities
```

#### Frontend Structure
```
apps/web-client/src/
├── app/                # Application-level configuration
├── features/           # Feature-based organization
│   ├── authentication/ # Auth components and logic
│   ├── dashboard/      # Dashboard features
│   ├── invoices/       # Invoice management
│   └── clients/        # Client management
└── shared/            # Shared components and utilities
```

### Coding Standards

#### Backend (Java)
- **Package Naming**: Use lowercase with dots (com.bizsecure.portal)
- **Class Naming**: PascalCase (UserService, InvoiceController)
- **Method Naming**: camelCase (getUserById, createInvoice)
- **Constants**: UPPER_SNAKE_CASE (JWT_SECRET, MAX_RETRY_ATTEMPTS)
- **Variables**: camelCase (userEmail, invoiceTotal)

#### Frontend (TypeScript/React)
- **File Naming**: PascalCase for components (UserProfile.tsx)
- **Component Naming**: PascalCase (UserProfile, InvoiceForm)
- **Function Naming**: camelCase (getUserData, handleSubmit)
- **Constants**: UPPER_SNAKE_CASE (API_BASE_URL, DEFAULT_TIMEOUT)
- **Types/Interfaces**: PascalCase with descriptive names (User, InvoiceData)

### Git Workflow

#### Branch Naming Convention
```
feature/feature-name     # New features
bugfix/bug-description   # Bug fixes
hotfix/critical-fix      # Critical production fixes
refactor/refactor-name   # Code refactoring
docs/documentation-update # Documentation updates
```

#### Commit Message Format
```
type(scope): description

feat(auth): add JWT refresh token functionality
fix(invoice): resolve PDF generation memory leak
docs(api): update authentication endpoint documentation
refactor(client): extract client validation logic
test(invoice): add integration tests for invoice creation
```

#### Development Process
1. Create feature branch from `main`
2. Implement changes with tests
3. Run all tests and linting
4. Submit pull request
5. Code review and approval
6. Merge to main

## Testing

### Backend Testing

#### Unit Tests
```bash
cd apps/api-server

# Run all tests
./mvnw test

# Run specific test class
./mvnw test -Dtest="UserServiceTest"

# Run tests with coverage
./mvnw test jacoco:report
```

#### Integration Tests
```bash
# Run integration tests
./mvnw test -Dtest="**/*IntegrationTest"

# Run with test containers
./mvnw test -Dspring.profiles.active=test
```

#### API Tests (Karate)
```bash
# Run API tests
./mvnw test -Dtest="**/*KarateTest"
```

### Frontend Testing

#### Unit Tests
```bash
cd apps/web-client

# Run all tests
npm run test

# Run tests in watch mode
npm run test:watch

# Run with coverage
npm run test:coverage
```

#### End-to-End Tests
```bash
# Run E2E tests
npm run test:e2e

# Run with UI
npm run test:e2e:ui

# Generate report
npm run test:e2e:report
```

### Test Writing Guidelines

#### Backend Test Structure
```java
@SpringBootTest
@Testcontainers
class UserServiceIntegrationTest {
    
    @Autowired
    private UserService userService;
    
    @Container
    static PostgreSQLContainer<?> postgres = new PostgreSQLContainer<>("postgres:15-alpine");
    
    @Test
    @DisplayName("Should create user with valid data")
    void shouldCreateUserWithValidData() {
        // Given
        CreateUserRequest request = new CreateUserRequest("test@example.com", "password");
        
        // When
        UserResponse response = userService.createUser(request);
        
        // Then
        assertThat(response.getEmail()).isEqualTo("test@example.com");
        assertThat(response.getId()).isNotNull();
    }
}
```

#### Frontend Test Structure
```typescript
import { render, screen, fireEvent } from '@testing-library/react';
import { LoginForm } from './LoginForm';

describe('LoginForm', () => {
  it('should submit form with valid credentials', async () => {
    // Arrange
    const mockSubmit = jest.fn();
    render(<LoginForm onSubmit={mockSubmit} />);
    
    // Act
    fireEvent.change(screen.getByLabelText(/email/i), {
      target: { value: 'test@example.com' }
    });
    fireEvent.change(screen.getByLabelText(/password/i), {
      target: { value: 'password' }
    });
    fireEvent.click(screen.getByRole('button', { name: /login/i }));
    
    // Assert
    expect(mockSubmit).toHaveBeenCalledWith({
      email: 'test@example.com',
      password: 'password'
    });
  });
});
```

## Debugging

### Backend Debugging

#### IntelliJ IDEA
1. Set breakpoints in code
2. Run application in debug mode
3. Use "Debug" configuration

#### VS Code
1. Install Java extension pack
2. Set breakpoints
3. Use F5 to start debugging

#### Remote Debugging
```bash
# Start with debug port
./mvnw spring-boot:run -Dspring-boot.run.jvmArguments="-Xdebug -Xrunjdwp:transport=dt_socket,server=y,suspend=n,address=5005"

# Connect debugger to localhost:5005
```

### Frontend Debugging

#### Browser DevTools
1. Open Chrome/Firefox DevTools
2. Set breakpoints in Sources tab
3. Use Console for logging

#### VS Code
1. Install Debugger for Chrome extension
2. Use "Launch Chrome" configuration
3. Set breakpoints in TypeScript files

### Database Debugging

#### Query Logging
```yaml
# application-dev.yml
logging:
  level:
    org.springframework.jdbc: DEBUG
    org.hibernate.SQL: DEBUG
    org.hibernate.type: TRACE
```

#### Database Access
```bash
# Connect to database
psql -h localhost -p 5433 -U postgres -d bizsecure_portal

# Common queries
\dt                    # List tables
\d table_name         # Describe table
SELECT * FROM users;  # Query data
```

## Performance Optimization

### Backend Optimization

#### JVM Tuning
```bash
# Development
export JAVA_OPTS="-Xms512m -Xmx2g -XX:+UseG1GC"

# Production
export JAVA_OPTS="-Xms2g -Xmx4g -XX:+UseG1GC -XX:+UseStringDeduplication"
```

#### Database Optimization
- Use connection pooling (HikariCP)
- Add appropriate indexes
- Optimize N+1 queries with @EntityGraph
- Use pagination for large datasets

#### Caching Strategy
```java
@Cacheable("users")
public User getUserById(UUID id) {
    return userRepository.findById(id);
}
```

### Frontend Optimization

#### Bundle Analysis
```bash
cd apps/web-client

# Build and analyze bundle
npm run build
npx vite-bundle-analyzer dist
```

#### Performance Monitoring
```typescript
// Web Vitals
import { getCLS, getFID, getFCP, getLCP, getTTFB } from 'web-vitals';

getCLS(console.log);
getFID(console.log);
getFCP(console.log);
getLCP(console.log);
getTTFB(console.log);
```

## Security Guidelines

### Backend Security

#### Authentication
```java
@PreAuthorize("hasRole('ADMIN')")
@PostMapping("/users")
public ResponseEntity<UserResponse> createUser(@Valid @RequestBody CreateUserRequest request) {
    // Implementation
}
```

#### Input Validation
```java
@Valid
public class CreateUserRequest {
    @NotBlank
    @Email
    private String email;
    
    @NotBlank
    @Size(min = 8, max = 100)
    private String password;
}
```

#### SQL Injection Prevention
```java
// Use JPA repositories and criteria queries
@Query("SELECT u FROM User u WHERE u.email = :email")
User findByEmail(@Param("email") String email);
```

### Frontend Security

#### XSS Prevention
```typescript
// Use proper escaping
const sanitizedInput = DOMPurify.sanitize(userInput);

// Use textContent instead of innerHTML
element.textContent = userInput;
```

#### CSRF Protection
```typescript
// Include CSRF token in requests
const token = document.querySelector('meta[name="csrf-token"]')?.getAttribute('content');
```

## Environment Management

### Development Environment
```bash
# Start all services for development
docker-compose -f infrastructure/docker-compose/docker-compose.dev.yml up -d

# Or start individual services
npm run dev:web
npm run dev:api
```

### Staging Environment
```bash
# Build for staging
npm run build:staging

# Deploy to staging
docker-compose -f infrastructure/docker-compose/docker-compose.staging.yml up -d
```

### Production Environment
```bash
# Build for production
npm run build:production

# Deploy to production (requires proper secrets)
kubectl apply -f infrastructure/kubernetes/production/
```

## Troubleshooting

### Common Issues

#### Backend Issues

**Port Already in Use**
```bash
# Find process using port 3001
lsof -i :3001

# Kill process
kill -9 <PID>
```

**Database Connection Issues**
```bash
# Check PostgreSQL status
docker ps | grep postgres

# Restart database
docker restart bizsecure-postgres

# Check logs
docker logs bizsecure-postgres
```

**Maven Dependency Issues**
```bash
# Clean and reinstall
./mvnw clean install -U

# Clear local repository
rm -rf ~/.m2/repository
./mvnw clean install
```

#### Frontend Issues

**Node Modules Issues**
```bash
# Clear cache and reinstall
rm -rf node_modules package-lock.json
npm cache clean --force
npm install
```

**Build Issues**
```bash
# Clear build cache
rm -rf dist .vite
npm run build
```

**TypeScript Errors**
```bash
# Check TypeScript configuration
npm run typecheck

# Clear TypeScript cache
rm -rf node_modules/.cache
```

### Debugging Tips

1. **Enable Debug Logging**:
   ```bash
   # Backend
   export LOGGING_LEVEL_ROOT=DEBUG
   
   # Frontend
   export VITE_LOG_LEVEL=debug
   ```

2. **Use Profiling Tools**:
   ```bash
   # Java profiling
   java -XX:+FlightRecorder -XX:StartFlightRecording=duration=60s,filename=profile.jfr
   
   # Node.js profiling
   node --inspect app.js
   ```

3. **Monitor Resource Usage**:
   ```bash
   # System resources
   htop
   
   # Docker resources
   docker stats
   ```

## Contributing

### Code Review Checklist

#### General
- [ ] Code follows established patterns and conventions
- [ ] All tests pass
- [ ] Documentation is updated
- [ ] No sensitive information in commits
- [ ] Commit messages are descriptive

#### Backend
- [ ] Proper error handling
- [ ] Input validation
- [ ] Security considerations
- [ ] Performance impact assessed
- [ ] Database migrations included

#### Frontend
- [ ] Accessibility considerations
- [ ] Mobile responsiveness
- [ ] Type safety maintained
- [ ] Performance optimizations
- [ ] User experience improvements

### Release Process

1. **Version Bump**: Update version numbers in package.json and pom.xml
2. **Changelog**: Update CHANGELOG.md with new features and fixes
3. **Testing**: Run full test suite on staging environment
4. **Documentation**: Update any relevant documentation
5. **Release**: Create release tag and deploy to production

This development guide provides a comprehensive foundation for working with the BizSecure Portal project. For specific questions or issues, consult the team or create an issue in the project repository.
