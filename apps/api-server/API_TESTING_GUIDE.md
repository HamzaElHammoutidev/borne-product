# API Testing Guide - BizSecure Portal

This guide provides comprehensive instructions for testing the BizSecure Portal API using Postman and other tools.

## 📋 Table of Contents

1. [Setup](#setup)
2. [Authentication Flow](#authentication-flow)
3. [Testing Workflows](#testing-workflows)
4. [Postman Collection Usage](#postman-collection-usage)
5. [Automated Testing](#automated-testing)
6. [Troubleshooting](#troubleshooting)

## 🚀 Setup

### Prerequisites

- Postman installed
- BizSecure Portal API running on `http://localhost:3001`
- Basic understanding of REST APIs

### Import Files

1. **Import Postman Collection**:
   - Open Postman
   - Click "Import" button
   - Select `BizSecure_Portal_API.postman_collection.json`

2. **Import Environment**:
   - Click "Import" button
   - Select `BizSecure_Portal_Environment.postman_environment.json`
   - Activate the environment in the top-right dropdown

### Environment Variables

The environment includes these variables:

| Variable | Description | Example Value |
|----------|-------------|---------------|
| `base_url` | API base URL | `http://localhost:3001/api` |
| `auth_token` | JWT authentication token | (auto-populated) |
| `business_id` | Current business ID | (auto-populated) |
| `user_id` | Current user ID | (auto-populated) |
| `client_id` | Client ID for testing | (auto-populated) |
| `admin_email` | Admin user email | `admin@bizsecure.com` |
| `admin_password` | Admin user password | `Admin123!` |

## 🔐 Authentication Flow

### Step 1: User Registration

1. **Select**: `Authentication > User Registration`
2. **Update Request Body**:
   ```json
   {
     "email": "{{test_user_email}}",
     "password": "{{test_user_password}}",
     "name": "Test User",
     "businessName": "Test Business",
     "address": "123 Test Street",
     "taxId": "TEST123456",
     "phone": "+1234567890",
     "website": "https://testbusiness.com"
   }
   ```
3. **Send Request**
4. **Verify Response**: Status 201, JWT token in response

### Step 2: User Login

1. **Select**: `Authentication > User Login`
2. **Update Request Body**:
   ```json
   {
     "email": "{{test_user_email}}",
     "password": "{{test_user_password}}"
   }
   ```
3. **Send Request**
4. **Copy JWT Token**: From response `data.token`
5. **Set Environment Variable**: Paste token into `auth_token`

### Step 3: Verify Authentication

1. **Select**: `Authentication > Verify Token`
2. **Send Request**
3. **Verify Response**: Status 200, token is valid

## 🧪 Testing Workflows

### Workflow 1: User Management

#### Test User Profile Operations

1. **Get User Profile**:
   - Request: `User Management > Get User Profile`
   - Expected: Status 200, user data returned
   - Verify: Email, name, role, businessId present

2. **Update User Profile**:
   - Request: `User Management > Update User Profile`
   - Body: Update name or email
   - Expected: Status 200, updated profile returned

3. **Change Password**:
   - Request: `User Management > Change Password`
   - Body: Current and new passwords
   - Expected: Status 200, success message

#### Test Admin Operations (if admin user)

1. **Get All Users**:
   - Request: `User Management > Get All Users (Admin)`
   - Expected: Status 200, list of all users

2. **Get Users by Business**:
   - Request: `User Management > Get Users by Business`
   - Update URL: Replace `{{business_id}}` with actual business ID
   - Expected: Status 200, users for specific business

### Workflow 2: Business Management

1. **Get Business Settings**:
   - Request: `Business Management > Get Business Settings`
   - Expected: Status 200, business configuration data

2. **Update Business Settings**:
   - Request: `Business Management > Update Business Settings`
   - Body: Update business name, address, etc.
   - Expected: Status 200, updated settings returned

### Workflow 3: Client Management

#### Test Client CRUD Operations

1. **Create Client**:
   - Request: `Client Management > Create Client`
   - Body:
     ```json
     {
       "name": "Test Client Company",
       "email": "client@testcompany.com",
       "phone": "+1987654321",
       "address": "456 Client Avenue",
       "taxId": "CLIENT123456",
       "ice": "ICE123456",
       "rc": "RC123456"
     }
     ```
   - Expected: Status 201, client created with ID

2. **Get All Clients**:
   - Request: `Client Management > Get All Clients`
   - Expected: Status 200, list including created client

3. **Get Client by ID**:
   - Request: `Client Management > Get Client by ID`
   - Update URL: Replace `{{client_id}}` with actual client ID
   - Expected: Status 200, specific client data

4. **Update Client**:
   - Request: `Client Management > Update Client`
   - Body: Update client information
   - Expected: Status 200, updated client data

5. **Search Clients**:
   - Request: `Client Management > Search Clients`
   - Query: `?q=Test`
   - Expected: Status 200, filtered clients

6. **Get Client Statistics**:
   - Request: `Client Management > Get Client Statistics`
   - Expected: Status 200, client count and statistics

7. **Delete Client**:
   - Request: `Client Management > Delete Client`
   - Expected: Status 200, client deleted

## 📊 Postman Collection Usage

### Pre-request Scripts

The collection includes automatic token management:

```javascript
// Auto-set authorization header if token exists
if (pm.environment.get("auth_token")) {
    pm.request.headers.add({
        key: "Authorization",
        value: "Bearer " + pm.environment.get("auth_token")
    });
}
```

### Test Scripts

Each request includes validation tests:

```javascript
// Example test script
pm.test("Status code is 200", function () {
    pm.response.to.have.status(200);
});

pm.test("Response has success property", function () {
    const jsonData = pm.response.json();
    pm.expect(jsonData).to.have.property('success');
    pm.expect(jsonData.success).to.be.true;
});

// Auto-extract token from login response
if (pm.response.code === 200 && pm.request.url.path.includes('login')) {
    const jsonData = pm.response.json();
    if (jsonData.data && jsonData.data.token) {
        pm.environment.set("auth_token", jsonData.data.token);
    }
}
```

### Collection Runner

Use Collection Runner for automated testing:

1. **Open Collection Runner**: Click "Runner" in Postman
2. **Select Collection**: Choose "BizSecure Portal API"
3. **Select Environment**: Choose "BizSecure Portal - Development"
4. **Configure Iterations**: Set to 1 for single run
5. **Start Run**: Click "Run BizSecure Portal API"

## 🤖 Automated Testing

### Newman CLI Testing

Install Newman for command-line testing:

```bash
# Install Newman
npm install -g newman

# Run collection
newman run BizSecure_Portal_API.postman_collection.json \
  -e BizSecure_Portal_Environment.postman_environment.json \
  --reporters cli,json \
  --reporter-json-export results.json
```

### CI/CD Integration

Example GitHub Actions workflow:

```yaml
name: API Tests
on: [push, pull_request]

jobs:
  api-tests:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2
      - name: Setup Node.js
        uses: actions/setup-node@v2
        with:
          node-version: '16'
      - name: Install Newman
        run: npm install -g newman
      - name: Start API Server
        run: |
          cd apps/api-server
          mvn spring-boot:run &
          sleep 30
      - name: Run API Tests
        run: |
          newman run BizSecure_Portal_API.postman_collection.json \
            -e BizSecure_Portal_Environment.postman_environment.json \
            --reporters cli,junit \
            --reporter-junit-export test-results.xml
```

## 🐛 Troubleshooting

### Common Issues

#### 1. Authentication Errors

**Problem**: 401 Unauthorized responses

**Solutions**:
- Check if token is set in environment
- Verify token hasn't expired (24-hour default)
- Ensure proper Authorization header format: `Bearer <token>`
- Re-login to get fresh token

#### 2. CORS Errors

**Problem**: CORS policy blocking requests

**Solutions**:
- Verify `base_url` is correct
- Check if API server is running
- Ensure CORS_ORIGINS includes your domain

#### 3. Validation Errors

**Problem**: 400 Bad Request with validation messages

**Solutions**:
- Check request body format (JSON)
- Verify required fields are present
- Validate email format and password strength
- Check field length limits

#### 4. Database Errors

**Problem**: 500 Internal Server Error

**Solutions**:
- Check API server logs
- Verify database connection
- Ensure database is running
- Check for data constraints

### Debug Tips

1. **Enable Debug Logging**:
   ```yaml
   # application.yml
   logging:
     level:
       com.bizsecure.portal: DEBUG
   ```

2. **Check Request/Response**:
   - Use Postman Console (View > Show Postman Console)
   - Check Network tab in browser developer tools
   - Review API server logs

3. **Validate JSON**:
   - Use JSON formatter/validator
   - Check for trailing commas
   - Verify quote marks (use double quotes)

4. **Test with curl**:
   ```bash
   # Example curl command
   curl -X POST http://localhost:3001/api/auth/login \
     -H "Content-Type: application/json" \
     -d '{"email":"test@example.com","password":"Password123!"}'
   ```

## 📈 Performance Testing

### Load Testing with Newman

```bash
# Run multiple iterations
newman run BizSecure_Portal_API.postman_collection.json \
  -e BizSecure_Portal_Environment.postman_environment.json \
  --iteration-count 100 \
  --delay-request 1000
```

### Stress Testing

Use tools like:
- **Apache Bench (ab)**
- **Artillery**
- **K6**

Example with Apache Bench:

```bash
# Test login endpoint
ab -n 1000 -c 10 -p login.json -T application/json \
  http://localhost:3001/api/auth/login
```

## 📊 Test Results Analysis

### Key Metrics to Monitor

1. **Response Times**:
   - Login: < 500ms
   - Profile operations: < 200ms
   - Client operations: < 300ms

2. **Success Rates**:
   - Authentication: 100%
   - CRUD operations: 100%
   - Error handling: Proper error codes

3. **Security**:
   - No sensitive data in responses
   - Proper authentication required
   - Role-based access working

### Reporting

Generate test reports:

```bash
# HTML report
newman run collection.json -e environment.json \
  --reporters cli,html \
  --reporter-html-export report.html

# JSON report for CI/CD
newman run collection.json -e environment.json \
  --reporters cli,json \
  --reporter-json-export results.json
```

## 🔧 Advanced Testing

### Custom Test Scripts

Add custom validation:

```javascript
// Test business logic
pm.test("User has correct role", function () {
    const jsonData = pm.response.json();
    pm.expect(jsonData.data.user.role).to.be.oneOf(['admin', 'user']);
});

// Test data relationships
pm.test("Business ID matches user business", function () {
    const jsonData = pm.response.json();
    pm.expect(jsonData.data.user.businessId).to.not.be.null;
});
```

### Environment-specific Testing

Create different environments:
- **Development**: `http://localhost:3001`
- **Staging**: `https://staging-api.bizsecure.com`
- **Production**: `https://api.bizsecure.com`

### Mock Data Testing

Use realistic test data:

```json
{
  "email": "john.doe@company.com",
  "password": "SecurePass123!",
  "name": "John Doe",
  "businessName": "Doe Enterprises LLC",
  "address": "123 Business Park, Suite 100, City, State 12345",
  "taxId": "12-3456789",
  "phone": "+1-555-123-4567",
  "website": "https://doeenterprises.com"
}
```

## 📚 Additional Resources

- [Postman Learning Center](https://learning.postman.com/)
- [Newman Documentation](https://github.com/postmanlabs/newman)
- [REST API Testing Best Practices](https://restfulapi.net/testing/)
- [API Security Testing Guide](https://owasp.org/www-project-api-security/)

## 🤝 Contributing to Tests

When adding new endpoints:

1. **Add to Postman Collection**:
   - Create new request with proper naming
   - Add authentication if required
   - Include example request/response

2. **Add Test Scripts**:
   - Validate response status
   - Check response structure
   - Test business logic

3. **Update Documentation**:
   - Add endpoint to this guide
   - Include example workflows
   - Document any special requirements

4. **Test Edge Cases**:
   - Invalid data
   - Missing fields
   - Unauthorized access
   - Rate limiting
