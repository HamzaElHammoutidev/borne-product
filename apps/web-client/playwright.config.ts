import { defineConfig, devices } from '@playwright/test';
import dotenv from 'dotenv';
import path from 'path';

// Load environment variables from .env.test
dotenv.config({ path: '.env.test' });

// Docker configuration
const dockerUrl = process.env.E2E_TEST_URL || 'http://localhost:5173';

// Visual testing configuration
const enableVisualTesting = process.env.ENABLE_VISUAL_TESTING === 'true';
const visualComparisonThreshold = parseFloat(process.env.VISUAL_COMPARISON_THRESHOLD || '0.2');

/**
 * See https://playwright.dev/docs/test-configuration
 */
export default defineConfig({
  testDir: './tests/e2e',
  timeout: 60 * 1000, // 60 seconds timeout
  expect: {
    timeout: 10 * 1000, // 10 seconds timeout for expect operations
    
    // Configure visual comparison options
    toHaveScreenshot: {
      // Only generate screenshots if visual testing is enabled
      maxDiffPixelRatio: enableVisualTesting ? visualComparisonThreshold : 1.0,
      threshold: enableVisualTesting ? visualComparisonThreshold : 1.0,
    },
    toMatchSnapshot: {
      // Only perform snapshot comparison if visual testing is enabled
      threshold: enableVisualTesting ? visualComparisonThreshold : 1.0,
    },
  },
  fullyParallel: false, // Run tests sequentially to avoid state conflicts
  forbidOnly: !!process.env.CI, // Fail if test.only is encountered in CI
  retries: process.env.CI ? 2 : 0, // Retry on CI only
  workers: process.env.CI ? 1 : 1, // Run tests sequentially
  reporter: [
    ['html'],
    ['list']
  ],
  
  // Global setup to check if the app is running before tests start
  globalSetup: path.join(__dirname, './tests/e2e/global-setup.ts'),
  
  use: {
    baseURL: dockerUrl,
    trace: 'on-first-retry',
    video: 'on-first-retry',
    screenshot: 'only-on-failure',
    // Viewport dimensions for desktop testing
    viewport: { width: 1280, height: 720 },
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
    // Optional: Add other browsers for more thorough testing
    // {
    //   name: 'firefox',
    //   use: { ...devices['Desktop Firefox'] },
    // },
  ],
}); 