# End-to-End Tests for BizSecure Portal

This directory contains end-to-end tests for the BizSecure Portal application using Playwright.

## Test Structure

- **pages/**: Page object models for different pages in the application
- **fixtures/**: Test fixtures and data
- **utils/**: Testing utilities including visual testing
- **auth.spec.ts**: Authentication tests
- **quotes.spec.ts**: Quote management tests
- **invoices.spec.ts**: Invoice management tests
- **enterprise-users.spec.ts**: Enterprise user management tests
- **clients.spec.ts**: Client management tests
- **settings.spec.ts**: Settings and configuration tests

## Running Tests

### Prerequisites

- Node.js 18 or higher
- npm or yarn
- Docker (if running against Docker deployment)

### Pre-Test Setup (Important!)

Before running tests, ensure your application is running:

```bash
# Start the application in development mode
npm run dev

# Verify the application is accessible at http://localhost:5173
```

The tests expect the application to be running at the URL specified in your `.env.test` file
(default: http://localhost:5173). If your application runs on a different URL or port,
update the `E2E_TEST_URL` variable in your `.env.test` file.

### Install Dependencies

```bash
npm install
npx playwright install --with-deps
```

### Running Tests Locally

```bash
# Run all tests
npm run test:e2e

# Run tests with UI mode
npm run test:e2e:ui

# View test report
npm run test:e2e:report
```

### Running Tests Against Docker

```bash
# Start the Docker containers in detached mode
docker-compose up -d

# Verify the Docker container is running and accessible
curl http://localhost:5173

# Make sure environment variables are configured correctly
# Edit .env.test and set E2E_TEST_URL to match your Docker deployment URL

# Run tests against Docker deployment
npm run test:e2e:docker
```

If you encounter Docker-specific issues:
1. Verify containers are running: `docker-compose ps`
2. Check container logs: `docker-compose logs -f app`
3. Ensure port mapping is correct: `docker-compose port app 5173`
4. Try restarting the containers: `docker-compose restart`

### Running Visual Regression Tests

Visual regression tests are disabled by default. To enable them:

1. Set `ENABLE_VISUAL_TESTING=true` in your `.env.test` file
2. Run the tests as usual
3. Review screenshots in the `tests/e2e/screenshots` directory

On the first run, baseline screenshots will be created. Subsequent runs will compare against these baselines.

## Configuration

Tests can be configured using environment variables in `.env.test`:

- `E2E_TEST_URL`: URL of the application to test (default: http://localhost:5173)
- `TEST_USER_EMAIL`: Email for test user
- `TEST_USER_PASSWORD`: Password for test user
- `TEST_ENTERPRISE_ID`: Enterprise ID for testing
- `TEST_ENTERPRISE_NAME`: Enterprise name for testing
- `ENABLE_VISUAL_TESTING`: Enable/disable visual regression testing
- `VISUAL_COMPARISON_THRESHOLD`: Threshold for visual comparison (0-1)

## Test Coverage

The tests cover the following functionality:

1. **Authentication**
   - Login with valid credentials
   - Reject login with invalid credentials
   - Logout

2. **Quote Management**
   - View quotes list
   - Create new quote
   - View quote details
   - Create invoice from quote
   - Archive quote

3. **Invoice Management**
   - View invoices list
   - View invoice details
   - Create invoice via quote conversion
   - Archive invoice
   - Refresh invoices list

4. **Enterprise User Management**
   - View users list
   - Create new user
   - Edit user details
   - Delete user

5. **Client Management**
   - View clients list
   - Create new client
   - View client details
   - Edit client
   - Delete client

6. **Settings and Configuration**
   - Navigate between settings tabs
   - Update business information
   - Configure numbering formats
   - Verify settings changes are applied

## Visual Regression Testing

Visual regression tests are implemented to detect unexpected visual changes in the UI. These tests:

1. Take screenshots of key UI components and pages
2. Compare screenshots with baseline versions
3. Fail when there are significant visual differences

Visual testing is particularly helpful for detecting:
- Layout issues
- Style regressions
- Component rendering problems
- Unexpected UI changes

## Adding New Tests

To add new tests:

1. Create page objects in `pages/` directory if needed
2. Add test fixtures in `fixtures/` directory if needed
3. Create a new test file or add tests to existing files
4. Run the tests to verify they work

## Troubleshooting

- If tests fail with "Cannot connect to browser" errors, try reinstalling Playwright browsers:
  ```bash
  npx playwright install --with-deps
  ```

- If tests fail with "net::ERR_CONNECTION_REFUSED" or "Cannot connect to application" errors:
  1. Make sure the application is running at http://localhost:5173 (or the URL specified in `.env.test`)
  2. Start the application with `npm run dev` 
  3. Verify you can access the application in your browser at the specified URL
  4. Check if another service is using the same port (5173)
  5. If using Docker, ensure containers are running with `docker-compose ps`

- If visual tests are failing with small differences, try:
  1. Adjusting the `VISUAL_COMPARISON_THRESHOLD` value in `.env.test`
  2. Regenerating baseline screenshots by deleting the existing ones
  3. Setting `ENABLE_VISUAL_TESTING=false` temporarily if needed

- For authentication-related failures:
  1. Verify that `TEST_USER_EMAIL` and `TEST_USER_PASSWORD` in `.env.test` are valid
  2. Make sure the test user has appropriate permissions
  3. Try logging in manually to confirm credentials work

- For timing issues (tests failing due to elements not appearing quickly enough):
  1. Increase the timeout value in the test
  2. Check if the application is running slower than usual
  3. Consider adding explicit waits for specific conditions 