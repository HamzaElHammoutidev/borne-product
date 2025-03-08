import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';

// Load environment variables from .env.test
const envPath = path.resolve(process.cwd(), '.env.test');
if (fs.existsSync(envPath)) {
  dotenv.config({ path: envPath });
}

const appUrl = process.env.E2E_TEST_URL || 'http://localhost:5173';

/**
 * Checks if the application is running at the specified URL
 * 
 * @returns Promise that resolves to true if app is running, false otherwise
 */
export async function isAppRunning(): Promise<boolean> {
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 5000);
    
    const response = await fetch(appUrl, { 
      method: 'GET',
      signal: controller.signal
    });
    
    clearTimeout(timeoutId);
    return response.status < 500; // Consider any non-server error as "running"
  } catch (error) {
    return false;
  }
}

/**
 * Validates that the application is running before tests start
 * Throws an error if the app is not running
 */
export async function validateAppIsRunning(): Promise<void> {
  if (!(await isAppRunning())) {
    console.error('\n');
    console.error('====================================');
    console.error(`Error: Application is not running at ${appUrl}`);
    console.error('Please start the application before running tests:');
    console.error('  npm run dev');
    console.error('Or for Docker:');
    console.error('  docker-compose up -d');
    console.error('====================================');
    console.error('\n');
    throw new Error(`Application not running at ${appUrl}`);
  }
  
  console.log(`✓ Application is running at ${appUrl}`);
}

// If this file is executed directly (not imported)
if (require.main === module) {
  validateAppIsRunning()
    .then(() => {
      process.exit(0);
    })
    .catch(() => {
      process.exit(1);
    });
} 