/**
 * Super Admin Creation Script
 * 
 * This script creates a super admin user with access to all enterprises
 * Run this script with: node scripts/create-super-admin.js
 */

const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const { initializeDatabase, getConnection } = require('../database/db');

// Super admin credentials - you can change these
const SUPER_ADMIN = {
  email: 'superadmin@bizsecure.com',
  password: 'superadmin123', // This will be hashed
  name: 'Super Admin',
  role: 'superadmin'
};

async function createSuperAdmin() {
  console.log('====================================');
  console.log('CREATING SUPER ADMIN USER');
  console.log('====================================');

  try {
    // Initialize database
    console.log('Initializing database...');
    await initializeDatabase();
    
    const db = getConnection();
    
    // Check if super admin already exists
    const existingUser = await db.get('SELECT * FROM users WHERE email = ?', [SUPER_ADMIN.email]);
    
    if (existingUser) {
      console.log(`\nSuper admin with email ${SUPER_ADMIN.email} already exists.`);
      console.log('If you need to reset the password, delete the user first from the database.');
      return;
    }
    
    // Hash the password
    const hashedPassword = await bcrypt.hash(SUPER_ADMIN.password, 10);
    
    // Get all enterprises
    const enterprises = await db.all('SELECT * FROM enterprises');
    
    if (enterprises.length === 0) {
      console.log('\nNo enterprises found in the database. Please run seed-demo-data.js first.');
      return;
    }
    
    // Create the super admin user
    const userId = uuidv4();
    await db.run(
      'INSERT INTO users (id, email, password, name, role, createdAt) VALUES (?, ?, ?, ?, ?, ?)',
      [
        userId,
        SUPER_ADMIN.email,
        hashedPassword,
        SUPER_ADMIN.name,
        SUPER_ADMIN.role,
        new Date().toISOString()
      ]
    );
    
    console.log('\nSuper admin user created successfully!');
    
    // Create enterprise associations for super admin - this gives access to all enterprises
    for (const enterprise of enterprises) {
      await db.run(
        'INSERT INTO user_enterprises (userId, enterpriseId, createdAt, updatedAt) VALUES (?, ?, ?, ?)',
        [
          userId,
          enterprise.id,
          new Date().toISOString(),
          new Date().toISOString()
        ]
      );
      console.log(`- Added access to enterprise: ${enterprise.name}`);
    }
    
    console.log('\n====================================');
    console.log('SUPER ADMIN CREATION COMPLETE');
    console.log('====================================');
    console.log('\nSuper Admin Login Details:');
    console.log(`Email: ${SUPER_ADMIN.email}`);
    console.log(`Password: ${SUPER_ADMIN.password}`);
    console.log('====================================');
    
  } catch (error) {
    console.error('Error creating super admin:', error);
  }
}

// Run the function
createSuperAdmin(); 