// Script to create the user_enterprises table if it doesn't exist and test user-enterprise associations
const { db } = require('../database/db');
const path = require('path');

console.log('Starting user-enterprises table fix script...');

// Function to create the user_enterprises table
function createUserEnterprisesTable() {
  return new Promise((resolve, reject) => {
    console.log('Checking if user_enterprises table exists...');
    
    // Check if the table exists
    db.get("SELECT name FROM sqlite_master WHERE type='table' AND name='user_enterprises'", (err, table) => {
      if (err) {
        console.error('Error checking for user_enterprises table:', err);
        reject(err);
        return;
      }
      
      if (table) {
        console.log('user_enterprises table already exists');
        resolve(true);
        return;
      }
      
      console.log('Creating user_enterprises table...');
      
      // Create the table if it doesn't exist
      db.run(`
        CREATE TABLE IF NOT EXISTS user_enterprises (
          id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
          userId TEXT NOT NULL,
          enterpriseId TEXT NOT NULL,
          createdAt TEXT NOT NULL,
          FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE,
          FOREIGN KEY (enterpriseId) REFERENCES enterprises(id) ON DELETE CASCADE,
          UNIQUE(userId, enterpriseId)
        )
      `, (err) => {
        if (err) {
          console.error('Error creating user_enterprises table:', err);
          reject(err);
          return;
        }
        
        console.log('✅ user_enterprises table created successfully');
        resolve(true);
      });
    });
  });
}

// Function to test user-enterprise associations
async function testUserEnterpriseAssociations() {
  console.log('Testing user-enterprise associations...');
  
  try {
    // Check if there are any users
    const users = await new Promise((resolve, reject) => {
      db.all('SELECT id, email, role FROM users LIMIT 5', (err, rows) => {
        if (err) {
          reject(err);
          return;
        }
        resolve(rows);
      });
    });
    
    console.log(`Found ${users.length} users:`);
    users.forEach(user => console.log(`- ${user.email} (${user.role})`));
    
    // Check if there are any enterprises
    const enterprises = await new Promise((resolve, reject) => {
      db.all('SELECT id, name FROM enterprises LIMIT 5', (err, rows) => {
        if (err) {
          reject(err);
          return;
        }
        resolve(rows);
      });
    });
    
    console.log(`Found ${enterprises.length} enterprises:`);
    enterprises.forEach(enterprise => console.log(`- ${enterprise.name}`));
    
    // If we have both users and enterprises, try creating a test association
    if (users.length > 0 && enterprises.length > 0) {
      const testUser = users[0];
      const testEnterprise = enterprises[0];
      
      console.log(`Testing association between user ${testUser.email} and enterprise ${testEnterprise.name}...`);
      
      // Check if the association already exists
      const existing = await new Promise((resolve, reject) => {
        db.get(
          'SELECT * FROM user_enterprises WHERE userId = ? AND enterpriseId = ?',
          [testUser.id, testEnterprise.id],
          (err, row) => {
            if (err) {
              reject(err);
              return;
            }
            resolve(row);
          }
        );
      });
      
      if (existing) {
        console.log('✅ Association already exists');
      } else {
        // Create a test association
        await new Promise((resolve, reject) => {
          db.run(
            'INSERT INTO user_enterprises (userId, enterpriseId, createdAt) VALUES (?, ?, ?)',
            [testUser.id, testEnterprise.id, new Date().toISOString()],
            function(err) {
              if (err) {
                reject(err);
                return;
              }
              resolve(this.lastID);
            }
          );
        });
        
        console.log('✅ Test association created successfully');
      }
    } else {
      console.log('⚠️ Not enough users or enterprises to test associations');
    }
    
    return true;
  } catch (error) {
    console.error('❌ Error testing user-enterprise associations:', error);
    throw error;
  }
}

// Main function
async function main() {
  try {
    await createUserEnterprisesTable();
    await testUserEnterpriseAssociations();
    
    console.log('✅ All operations completed successfully');
    console.log('You can now try running the seed-demo-data.js script again');
    
    // Close the database connection
    db.close((err) => {
      if (err) {
        console.error('Error closing database:', err);
      } else {
        console.log('Database connection closed');
      }
    });
  } catch (error) {
    console.error('❌ Error in main function:', error);
    process.exit(1);
  }
}

// Run the main function
main(); 