/**
 * Docker environment check script
 * 
 * This script checks if all required files and directories exist in the Docker container
 * and reports any issues that might cause the setup to fail.
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

console.log('=============================================');
console.log('DOCKER ENVIRONMENT CHECK');
console.log('=============================================');

// Check directories
const dirsToCheck = [
  './data',
  './scripts',
  './database'
];

console.log('\nChecking directories:');
dirsToCheck.forEach(dir => {
  const exists = fs.existsSync(dir);
  console.log(`${dir}: ${exists ? '✅ Exists' : '❌ Missing'}`);
  if (exists) {
    try {
      const stats = fs.statSync(dir);
      console.log(`  - Permissions: ${stats.mode.toString(8)}`);
    } catch (err) {
      console.log(`  - Error getting stats: ${err.message}`);
    }
  }
});

// Check files
const filesToCheck = [
  './docker-setup.sh',
  './scripts/add-enterprise-id.js',
  './scripts/seed-demo-data.js',
  './scripts/verify-enterprise-setup.js',
  './database/db.js',
  './server.js'
];

console.log('\nChecking files:');
filesToCheck.forEach(file => {
  const exists = fs.existsSync(file);
  console.log(`${file}: ${exists ? '✅ Exists' : '❌ Missing'}`);
  if (exists) {
    try {
      const stats = fs.statSync(file);
      console.log(`  - Size: ${stats.size} bytes`);
      console.log(`  - Permissions: ${stats.mode.toString(8)}`);
    } catch (err) {
      console.log(`  - Error getting stats: ${err.message}`);
    }
  }
});

// Check environment
console.log('\nEnvironment variables:');
console.log(`NODE_ENV: ${process.env.NODE_ENV || 'not set'}`);
console.log(`PORT: ${process.env.PORT || 'not set'}`);

// Check node modules
console.log('\nRequired npm packages:');
const requiredPackages = ['sqlite3', 'uuid', 'bcryptjs'];
requiredPackages.forEach(pkg => {
  try {
    require.resolve(pkg);
    console.log(`${pkg}: ✅ Installed`);
  } catch (err) {
    console.log(`${pkg}: ❌ Not installed`);
  }
});

// Check shell and filesystem type
console.log('\nSystem info:');
try {
  const shell = execSync('echo $SHELL').toString().trim();
  console.log(`Shell: ${shell}`);
} catch (err) {
  console.log(`Shell check error: ${err.message}`);
}

try {
  const fileSystem = execSync('df -T /app | tail -1 | awk \'{print $2}\'').toString().trim();
  console.log(`Filesystem type: ${fileSystem}`);
} catch (err) {
  console.log(`Filesystem check error: ${err.message}`);
}

console.log('\n=============================================');
console.log('Environment check complete');
console.log('============================================='); 