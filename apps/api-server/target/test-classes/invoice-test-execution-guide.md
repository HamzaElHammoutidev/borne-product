# Invoice Testing Suite - Execution Guide

## Overview

This comprehensive testing suite covers all aspects of invoice-related backend APIs and WebSocket functionality. The tests are organized into several categories to ensure thorough coverage of functionality, performance, security, and integration scenarios.

## Test Categories

### 1. Comprehensive API Tests (`invoice-comprehensive.feature`)
- **Purpose**: Complete coverage of all 20+ invoice API endpoints
- **Tags**: `@comprehensive @api`
- **Coverage**:
  - CRUD operations (Create, Read, Update, Delete)
  - Status management (Draft → Sent → Paid → Archived)
  - Item management (Add, Update, Remove)
  - Payment management (Add, Update, Remove)
  - Filtering and search functionality
  - Statistics and reporting endpoints
  - Error handling and validation

### 2. WebSocket Tests (`invoice-websocket.feature`)
- **Purpose**: Real-time notification testing
- **Tags**: `@websocket`
- **Coverage**:
  - Invoice created notifications
  - Invoice updated notifications
  - Invoice deleted notifications
  - Status change notifications
  - Payment added/updated/removed notifications
  - Item added/updated/removed notifications
  - Multiple notification sequences
  - Connection and subscription testing
  - Error handling for WebSocket connections

### 3. Error Handling Tests (`invoice-error-handling.feature`)
- **Purpose**: Comprehensive validation and error scenario testing
- **Tags**: `@error-handling @validation`
- **Coverage**:
  - Input validation errors
  - Business logic violations
  - Workflow constraint violations
  - Data integrity constraints
  - Network and timeout handling
  - Concurrency and race conditions
  - Performance limits and resource constraints

### 4. Performance Tests (`invoice-performance.feature`)
- **Purpose**: Load testing and performance validation
- **Tags**: `@performance`
- **Coverage**:
  - Bulk invoice creation (50+ invoices)
  - Bulk status updates
  - Bulk item operations
  - Bulk payment operations
  - Concurrent read operations
  - Mixed operation performance
  - Large dataset handling
  - Stress testing and system limits
  - Performance monitoring and metrics

### 5. Security Tests (`invoice-security.feature`)
- **Purpose**: Security and authorization testing
- **Tags**: `@security`
- **Coverage**:
  - Authentication and authorization
  - Role-based access control
  - Data isolation between businesses
  - Client data isolation
  - Permission-based access control
  - Token injection and manipulation
  - Rate limiting and abuse prevention
  - Session management
  - Audit logging and security monitoring

### 6. Integration Tests (`invoice-integration-comprehensive.feature`)
- **Purpose**: End-to-end workflow testing
- **Tags**: `@integration`
- **Coverage**:
  - Complete invoice lifecycle workflows
  - Complex item management scenarios
  - Complex payment management scenarios
  - Overdue and due-soon invoice handling
  - Statistics and reporting workflows
  - Error recovery and rollback scenarios
  - Data consistency validation
  - Cross-module integration testing

## Execution Instructions

### Prerequisites

1. **Backend Server**: Ensure the API server is running on `localhost:8080`
2. **Database**: Ensure test database is properly configured
3. **Authentication**: Valid authentication tokens for different user roles
4. **Test Data**: Proper test data setup for businesses and clients

### Running Individual Test Suites

```bash
# Run comprehensive API tests
mvn test -Dtest=InvoiceComprehensiveTestRunner#testInvoiceComprehensive

# Run WebSocket tests
mvn test -Dtest=InvoiceComprehensiveTestRunner#testInvoiceWebSocket

# Run error handling tests
mvn test -Dtest=InvoiceComprehensiveTestRunner#testInvoiceErrorHandling

# Run performance tests
mvn test -Dtest=InvoiceComprehensiveTestRunner#testInvoicePerformance

# Run security tests
mvn test -Dtest=InvoiceComprehensiveTestRunner#testInvoiceSecurity

# Run integration tests
mvn test -Dtest=InvoiceComprehensiveTestRunner#testInvoiceIntegration
```

### Running Tests by Tags

```bash
# Run all API-related tests
mvn test -Dtest=InvoiceComprehensiveTestRunner#testInvoiceApiOnly

# Run all WebSocket tests
mvn test -Dtest=InvoiceComprehensiveTestRunner#testInvoiceWebSocketOnly

# Run all security tests
mvn test -Dtest=InvoiceComprehensiveTestRunner#testInvoiceSecurityOnly

# Run all performance tests
mvn test -Dtest=InvoiceComprehensiveTestRunner#testInvoicePerformanceOnly

# Run all integration tests
mvn test -Dtest=InvoiceComprehensiveTestRunner#testInvoiceIntegrationOnly

# Run all error handling tests
mvn test -Dtest=InvoiceComprehensiveTestRunner#testInvoiceErrorHandlingOnly
```

### Running All Tests

```bash
# Run complete test suite
mvn test -Dtest=InvoiceComprehensiveTestRunner#testAllInvoiceTests
```

### Running Tests with Specific Tags

```bash
# Run only smoke tests
mvn test -Dkarate.options="--tags @smoke"

# Run only regression tests
mvn test -Dkarate.options="--tags @regression"

# Run tests excluding ignored ones
mvn test -Dkarate.options="--tags ~@ignore"

# Run multiple tag combinations
mvn test -Dkarate.options="--tags @api,@comprehensive"
```

## Test Configuration

### Environment Variables

```bash
# Set test environment
export KARATE_ENV=test

# Set server port (if different from 8080)
export SERVER_PORT=8080

# Set authentication tokens
export ADMIN_TOKEN=your_admin_token_here
export USER_TOKEN=your_user_token_here
export OTHER_BUSINESS_TOKEN=your_other_business_token_here
```

### Test Data Setup

The tests use the following test data:

- **Business ID**: `00000000-0000-0000-0000-000000000001`
- **Client ID**: `11111111-1111-1111-1111-111111111111`
- **Other Business ID**: `00000000-0000-0000-0000-000000000002`
- **Other Client ID**: `22222222-2222-2222-2222-222222222222`

## Test Results and Reporting

### Performance Benchmarks

The performance tests include the following benchmarks:

- **Bulk Creation**: 50 invoices in < 30 seconds
- **Bulk Updates**: 20 status updates in < 15 seconds
- **Item Operations**: 20 item additions in < 10 seconds
- **Payment Operations**: 10 payment additions in < 5 seconds
- **Concurrent Reads**: 50 concurrent reads in < 10 seconds
- **Mixed Operations**: 20 mixed operations in < 15 seconds

### Security Validation

The security tests validate:

- **Authentication**: All unauthorized access attempts return 401
- **Authorization**: Cross-business access returns 403
- **Data Isolation**: Business data is properly isolated
- **Rate Limiting**: Abuse prevention mechanisms work
- **Token Security**: Invalid tokens are rejected

### WebSocket Validation

The WebSocket tests validate:

- **Real-time Notifications**: All invoice operations trigger appropriate notifications
- **Message Format**: WebSocket messages have correct structure
- **Connection Management**: WebSocket connections are properly managed
- **Error Handling**: WebSocket errors are handled gracefully

## Troubleshooting

### Common Issues

1. **Authentication Failures**
   - Ensure valid tokens are configured
   - Check token expiration
   - Verify user permissions

2. **WebSocket Connection Issues**
   - Ensure WebSocket endpoint is accessible
   - Check firewall settings
   - Verify WebSocket configuration

3. **Performance Test Failures**
   - Check system resources
   - Verify database performance
   - Adjust timeout settings if needed

4. **Data Isolation Issues**
   - Verify business ID configuration
   - Check database constraints
   - Ensure proper user context

### Debug Mode

Enable debug mode for detailed logging:

```bash
mvn test -Dkarate.options="--tags @debug" -Dkarate.env=debug
```

### Test Data Cleanup

The tests include automatic cleanup mechanisms, but manual cleanup may be needed:

```sql
-- Clean up test invoices
DELETE FROM invoices WHERE invoice_number LIKE 'TEST-%' OR invoice_number LIKE 'PERF-%' OR invoice_number LIKE 'WORKFLOW-%';

-- Clean up test clients
DELETE FROM clients WHERE id IN ('11111111-1111-1111-1111-111111111111', '22222222-2222-2222-2222-222222222222');
```

## Continuous Integration

### CI/CD Integration

The test suite is designed to run in CI/CD pipelines:

```yaml
# Example GitHub Actions configuration
- name: Run Invoice Tests
  run: |
    mvn test -Dtest=InvoiceComprehensiveTestRunner#testAllInvoiceTests
    mvn test -Dtest=InvoiceComprehensiveTestRunner#testInvoicePerformanceOnly
```

### Test Reports

Test results are generated in multiple formats:

- **JUnit XML**: For CI/CD integration
- **Karate Reports**: For detailed test analysis
- **Performance Metrics**: For performance monitoring
- **Security Reports**: For security validation

## Maintenance

### Adding New Tests

1. **Identify Category**: Determine which test category the new test belongs to
2. **Add Tags**: Use appropriate tags for test organization
3. **Follow Patterns**: Use existing test patterns and helpers
4. **Update Documentation**: Update this guide with new test information

### Updating Test Data

1. **Review Test Data**: Ensure test data is realistic and comprehensive
2. **Update Configurations**: Update test configurations as needed
3. **Validate Dependencies**: Ensure test data dependencies are met
4. **Test Cleanup**: Verify cleanup mechanisms work properly

### Performance Tuning

1. **Monitor Benchmarks**: Track performance benchmarks over time
2. **Adjust Timeouts**: Update timeout values based on system performance
3. **Optimize Tests**: Optimize test execution for better performance
4. **Update Expectations**: Update performance expectations as system evolves
