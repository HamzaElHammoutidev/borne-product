#!/bin/bash

# Script to run end-to-end tests against a Docker deployment

# Load environment variables from .env.test
if [ -f .env.test ]; then
  export $(grep -v '^#' .env.test | xargs)
fi

# Default Docker URL if not set in .env.test
DOCKER_URL=${E2E_TEST_URL:-http://localhost:5173}
echo "Running tests against: $DOCKER_URL"

# Check if Docker container is running
echo "Checking if application is running..."
curl -s -o /dev/null -w "%{http_code}" $DOCKER_URL > /dev/null
if [ $? -ne 0 ]; then
  echo "Error: Cannot connect to $DOCKER_URL"
  echo "Make sure your Docker container is running and the application is accessible."
  exit 1
fi

# Install Playwright browsers if needed
echo "Installing Playwright browsers if needed..."
npx playwright install --with-deps chromium

# Run the tests
echo "Running end-to-end tests..."
E2E_TEST_URL=$DOCKER_URL npx playwright test

# Show the report
echo "Tests completed. Opening report..."
npx playwright show-report 