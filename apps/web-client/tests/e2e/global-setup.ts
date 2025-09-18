import { FullConfig } from '@playwright/test';
import { validateAppIsRunning } from './utils/check-app-status';

/**
 * Global setup function for Playwright tests
 * Runs before any tests are executed
 */
async function globalSetup(config: FullConfig): Promise<void> {
  console.log('🚀 Starting global setup...');
  
  // Skip app validation in CI environments if needed
  if (process.env.CI && process.env.SKIP_APP_CHECK === 'true') {
    console.log('Skipping app validation in CI environment');
    return;
  }
  
  try {
    // Verify that the application is running before proceeding with tests
    await validateAppIsRunning();
  } catch (error) {
    console.error('❌ Global setup failed!');
    throw error;
  }
  
  console.log('✅ Global setup completed successfully');
}

export default globalSetup; 