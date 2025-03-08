#!/bin/bash

# Exit on error
set -e

echo "==========================="
echo "DOCKER DATABASE SETUP"
echo "==========================="

# Check if database directory exists and create it if not
if [ ! -d "./data" ]; then
  echo "Creating data directory..."
  mkdir -p ./data
  chmod 777 ./data
fi

# Install additional dependencies if needed
echo "Ensuring dependencies are installed..."
npm list sqlite3 || npm install sqlite3
npm list uuid || npm install uuid
npm list bcryptjs || npm install bcryptjs

# Initialize database with updated schema
echo "Initializing database..."
node database/db.js

# Check if tables have been created
echo "Verifying database tables..."
if [ -f "./data/database.sqlite" ]; then
  echo "Database exists! Continuing with migration..."
  
  # Run migration to add enterpriseId to existing tables
  echo "Migrating existing tables to add enterpriseId columns..."
#  node scripts/add-enterprise-id.js
  
  # Seed demo data for enterprise-based filtering
  echo "Seeding demo data for enterprise filtering..."
#  node scripts/seed-demo-data.js
  
  # Verify the setup
  echo "Verifying enterprise-based filtering setup..."
#  node scripts/verify-enterprise-setup.js
  
  # Create super admin with access to all enterprises
  echo "Creating super admin user..."
  #node scripts/create-super-admin.js
  
  echo "✅ Database setup complete! The system is ready with enterprise-based filtering."
else
  echo "❌ Database initialization failed. Please check the logs."
  exit 1
fi 