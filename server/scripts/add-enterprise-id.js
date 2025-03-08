const { db } = require('../database/db');

async function addEnterpriseIdToTables() {
  console.log('Starting database migration to add enterpriseId to tables...');
  
  return new Promise((resolve, reject) => {
    db.serialize(() => {
      // Check if clients table needs enterpriseId column
      db.get("PRAGMA table_info(clients)", [], (err, rows) => {
        if (err) {
          console.error('Error checking clients table schema:', err);
          reject(err);
          return;
        }
        
        // Start transaction for safety
        db.run('BEGIN TRANSACTION', (err) => {
          if (err) {
            console.error('Error starting transaction:', err);
            reject(err);
            return;
          }
          
          // Add enterpriseId to clients table if it doesn't exist
          console.log('Adding enterpriseId to clients table...');
          db.run(`
            ALTER TABLE clients 
            ADD COLUMN enterpriseId TEXT REFERENCES enterprises(id)
          `, (err) => {
            if (err && !err.message.includes('duplicate column')) {
              console.error('Error adding enterpriseId to clients table:', err);
              db.run('ROLLBACK');
              reject(err);
              return;
            }
            
            // Add enterpriseId to quotes table if it doesn't exist
            console.log('Adding enterpriseId to quotes table...');
            db.run(`
              ALTER TABLE quotes 
              ADD COLUMN enterpriseId TEXT REFERENCES enterprises(id)
            `, (err) => {
              if (err && !err.message.includes('duplicate column')) {
                console.error('Error adding enterpriseId to quotes table:', err);
                db.run('ROLLBACK');
                reject(err);
                return;
              }
              
              // Add enterpriseId to invoices table if it doesn't exist
              console.log('Adding enterpriseId to invoices table...');
              db.run(`
                ALTER TABLE invoices 
                ADD COLUMN enterpriseId TEXT REFERENCES enterprises(id)
              `, (err) => {
                if (err && !err.message.includes('duplicate column')) {
                  console.error('Error adding enterpriseId to invoices table:', err);
                  db.run('ROLLBACK');
                  reject(err);
                  return;
                }
                
                // Add enterpriseId to numbering_sequences table if it doesn't exist
                console.log('Adding enterpriseId to numbering_sequences table...');
                db.run(`
                  ALTER TABLE numbering_sequences 
                  ADD COLUMN enterpriseId TEXT REFERENCES enterprises(id)
                `, (err) => {
                  if (err && !err.message.includes('duplicate column')) {
                    console.error('Error adding enterpriseId to numbering_sequences table:', err);
                    db.run('ROLLBACK');
                    reject(err);
                    return;
                  }
                  
                  // After adding all columns, commit the transaction
                  db.run('COMMIT', (err) => {
                    if (err) {
                      console.error('Error committing transaction:', err);
                      db.run('ROLLBACK');
                      reject(err);
                      return;
                    }
                    
                    console.log('✅ Migration completed successfully!');
                    resolve();
                  });
                });
              });
            });
          });
        });
      });
    });
  });
}

// Run the migration
addEnterpriseIdToTables()
  .then(() => {
    console.log('All tables updated successfully. The application is ready for enterprise-based filtering.');
    process.exit(0);
  })
  .catch(error => {
    console.error('❌ Migration failed:', error);
    process.exit(1);
  }); 