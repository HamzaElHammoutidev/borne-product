const { db } = require('../database/db');

console.log('=== Migrating Users: Adding Role Field ===');

// First, check if any users exist without a role
db.all('SELECT id, name, email FROM users WHERE role IS NULL', (err, users) => {
  if (err) {
    console.error('Error checking users:', err.message);
    process.exit(1);
  }
  
  if (users.length === 0) {
    console.log('No users found without a role. Migration not needed.');
    process.exit(0);
  }
  
  console.log(`Found ${users.length} users without a role. Updating...`);
  
  // Update all users without a role to have the 'user' role
  db.run('UPDATE users SET role = ? WHERE role IS NULL', ['user'], function(err) {
    if (err) {
      console.error('Error updating users:', err.message);
      process.exit(1);
    }
    
    console.log(`Successfully updated ${this.changes} users with default 'user' role.`);
    
    // List the updated users
    console.log('Updated users:');
    users.forEach(user => {
      console.log(`- ${user.name} (${user.email}): role set to 'user'`);
    });
    
    process.exit(0);
  });
}); 