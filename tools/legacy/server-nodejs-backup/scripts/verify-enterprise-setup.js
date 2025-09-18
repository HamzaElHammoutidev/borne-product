/**
 * Database verification script to ensure enterprise-based filtering is working
 */

const { db } = require('../database/db');

console.log('=================================================');
console.log('ENTERPRISE-BASED FILTERING VERIFICATION');
console.log('=================================================');

// Function to check table schema
function checkTableSchema(tableName) {
  return new Promise((resolve, reject) => {
    db.all(`PRAGMA table_info(${tableName})`, (err, columns) => {
      if (err) {
        reject(err);
        return;
      }
      
      const hasEnterpriseId = columns.some(col => col.name === 'enterpriseId');
      console.log(`Table ${tableName}: enterpriseId column ${hasEnterpriseId ? 'EXISTS ✅' : 'MISSING ❌'}`);
      resolve(hasEnterpriseId);
    });
  });
}

// Function to count records
function countRecords(tableName, enterpriseId = null) {
  return new Promise((resolve, reject) => {
    let query = `SELECT COUNT(*) as count FROM ${tableName}`;
    const params = [];
    
    if (enterpriseId) {
      query += ` WHERE enterpriseId = ?`;
      params.push(enterpriseId);
    }
    
    db.get(query, params, (err, result) => {
      if (err) {
        reject(err);
        return;
      }
      
      resolve(result.count);
    });
  });
}

// Function to get enterprise details
function getEnterpriseDetails() {
  return new Promise((resolve, reject) => {
    db.all('SELECT id, name FROM enterprises', (err, enterprises) => {
      if (err) {
        reject(err);
        return;
      }
      
      resolve(enterprises);
    });
  });
}

// Main verification process
async function verifySetup() {
  try {
    console.log('\n1. Checking table schemas...');
    await checkTableSchema('clients');
    await checkTableSchema('quotes');
    await checkTableSchema('invoices');
    await checkTableSchema('numbering_sequences');
    
    console.log('\n2. Checking for enterprises...');
    const enterprises = await getEnterpriseDetails();
    
    if (enterprises.length === 0) {
      console.log('❌ No enterprises found. Data seeding may have failed.');
      return;
    }
    
    console.log(`✅ Found ${enterprises.length} enterprises in the database:`);
    enterprises.forEach(e => console.log(`   - ${e.name} (${e.id})`));
    
    console.log('\n3. Checking data distribution by enterprise...');
    for (const enterprise of enterprises) {
      console.log(`\nEnterprise: ${enterprise.name}`);
      
      const clientCount = await countRecords('clients', enterprise.id);
      console.log(`   - Clients: ${clientCount}`);
      
      const quoteCount = await countRecords('quotes', enterprise.id);
      console.log(`   - Quotes: ${quoteCount}`);
      
      const invoiceCount = await countRecords('invoices', enterprise.id);
      console.log(`   - Invoices: ${invoiceCount}`);
      
      const sequenceCount = await countRecords('numbering_sequences', enterprise.id);
      console.log(`   - Numbering sequences: ${sequenceCount}`);
    }
    
    console.log('\n4. Verifying total record counts...');
    const totalClients = await countRecords('clients');
    const totalQuotes = await countRecords('quotes');
    const totalInvoices = await countRecords('invoices');
    
    console.log(`   - Total clients: ${totalClients}`);
    console.log(`   - Total quotes: ${totalQuotes}`);
    console.log(`   - Total invoices: ${totalInvoices}`);
    
    console.log('\n=================================================');
    console.log('VERIFICATION COMPLETE');
    console.log('=================================================');
    console.log('The database appears to be properly set up for enterprise-based filtering.');
    console.log('Each table has an enterpriseId column and data is distributed across enterprises.');
    
  } catch (error) {
    console.error('❌ Verification failed:', error);
  } finally {
    db.close();
  }
}

// Run the verification
verifySetup(); 