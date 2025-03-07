const { db } = require('../database/db');
const { v4: uuidv4 } = require('uuid');
const bcrypt = require('bcryptjs');
const readline = require('readline');

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

// Function to prompt for input
const prompt = (question) => {
  return new Promise((resolve) => {
    rl.question(question, (answer) => {
      resolve(answer);
    });
  });
};

// Main function to create a super admin
async function createSuperAdmin() {
  try {
    console.log('=== Create Super Admin User ===');
    
    // Get user input
    const name = await prompt('Enter name: ');
    const email = await prompt('Enter email: ');
    const password = await prompt('Enter password (min 6 characters): ');
    
    if (!name || !email || !password) {
      console.error('Error: All fields are required');
      rl.close();
      return;
    }
    
    if (password.length < 6) {
      console.error('Error: Password must be at least 6 characters');
      rl.close();
      return;
    }
    
    // Check if user already exists
    db.get('SELECT id FROM users WHERE email = ?', [email], async (err, existingUser) => {
      if (err) {
        console.error('Database error:', err.message);
        rl.close();
        return;
      }
      
      if (existingUser) {
        console.error('Error: User with this email already exists');
        rl.close();
        return;
      }
      
      // Hash password
      const hashedPassword = await bcrypt.hash(password, 10);
      
      const id = uuidv4();
      const createdAt = new Date().toISOString();
      const role = 'superadmin';
      
      // Insert super admin user
      db.run(
        'INSERT INTO users (id, name, email, password, createdAt, role) VALUES (?, ?, ?, ?, ?, ?)',
        [id, name, email, hashedPassword, createdAt, role],
        function(err) {
          if (err) {
            console.error('Error creating super admin:', err.message);
            rl.close();
            return;
          }
          
          console.log('Super admin created successfully!');
          console.log({
            id,
            name,
            email,
            role
          });
          
          rl.close();
        }
      );
    });
  } catch (error) {
    console.error('Error:', error.message);
    rl.close();
  }
}

// Run the function
createSuperAdmin(); 