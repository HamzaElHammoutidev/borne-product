/**
 * Manual Super Admin Creation Script
 * 
 * This script creates a super admin user with access to all enterprises.
 * It uses a more basic approach to accommodate older database schemas.
 */

const sqlite3 = require('sqlite3').verbose();
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const path = require('path');

// Super admin credentials
const SUPER_ADMIN = {
  email: 'superadmin@bizsecure.com',
  password: 'superadmin123', // This will be hashed
  name: 'Super Admin',
  role: 'superadmin'
};

// Connect to the database
const dbPath = path.join(__dirname, 'data', 'database.sqlite');
const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error(`Error connecting to database at ${dbPath}:`, err);
    process.exit(1);
  }
  console.log(`Connected to SQLite database at ${dbPath}`);
});

async function createSuperAdmin() {
  console.log('====================================');
  console.log('CREATING SUPER ADMIN USER');
  console.log('====================================');

  try {
    // Check if super admin already exists
    db.get('SELECT * FROM users WHERE email = ?', [SUPER_ADMIN.email], async (err, existingUser) => {
      if (err) {
        console.error('Error checking for existing user:', err);
        db.close();
        return;
      }
      
      if (existingUser) {
        console.log(`\nSuper admin with email ${SUPER_ADMIN.email} already exists.`);
        console.log('If you need to reset the password, delete the user first from the database.');
        db.close();
        return;
      }
      
      try {
        // Hash the password
        const hashedPassword = await bcrypt.hash(SUPER_ADMIN.password, 10);
        
        // Get all enterprises
        db.all('SELECT * FROM enterprises', async (err, enterprises) => {
          if (err) {
            console.error('Error retrieving enterprises:', err);
            db.close();
            return;
          }
          
          if (enterprises.length === 0) {
            console.log('\nNo enterprises found in the database. Please run seed data script first.');
            db.close();
            return;
          }
          
          // Create the super admin user
          const userId = uuidv4();
          db.run(
            'INSERT INTO users (id, name, email, password, role, createdAt) VALUES (?, ?, ?, ?, ?, ?)',
            [
              userId,
              SUPER_ADMIN.name,
              SUPER_ADMIN.email,
              hashedPassword,
              SUPER_ADMIN.role,
              new Date().toISOString()
            ],
            function(err) {
              if (err) {
                console.error('Error creating super admin user:', err);
                db.close();
                return;
              }
              
              console.log('\nSuper admin user created successfully!');
              
              // Set up user-enterprise associations
              let completedAssociations = 0;
              
              for (const enterprise of enterprises) {
                db.run(
                  'INSERT INTO user_enterprises (userId, enterpriseId, createdAt) VALUES (?, ?, ?)',
                  [
                    userId,
                    enterprise.id,
                    new Date().toISOString()
                  ],
                  function(err) {
                    if (err) {
                      console.error(`Error associating with enterprise ${enterprise.name}:`, err);
                    } else {
                      console.log(`- Added access to enterprise: ${enterprise.name}`);
                    }
                    
                    completedAssociations++;
                    
                    if (completedAssociations === enterprises.length) {
                      console.log('\n====================================');
                      console.log('SUPER ADMIN CREATION COMPLETE');
                      console.log('====================================');
                      console.log('\nSuper Admin Login Details:');
                      console.log(`Email: ${SUPER_ADMIN.email}`);
                      console.log(`Password: ${SUPER_ADMIN.password}`);
                      console.log('====================================');
                      
                      db.close();
                    }
                  }
                );
              }
            }
          );
        });
      } catch (hashError) {
        console.error('Error hashing password:', hashError);
        db.close();
      }
    });
  } catch (error) {
    console.error('Error creating super admin:', error);
    db.close();
  }
}

// Run the function
createSuperAdmin(); 