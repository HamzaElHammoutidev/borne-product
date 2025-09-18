const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');
const { v4: uuidv4 } = require('uuid');

// Create database directory if it doesn't exist
const dbDir = process.env.NODE_ENV === 'production' 
  ? path.resolve(__dirname, '../data')  // Docker environment
  : path.resolve(__dirname, '../data'); // Local environment

if (!fs.existsSync(dbDir)) {
  console.log(`Creating database directory: ${dbDir}`);
  fs.mkdirSync(dbDir, { recursive: true });
}

const dbPath = path.join(dbDir, 'database.sqlite');
console.log(`Database path: ${dbPath}`);

const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('Error opening database:', err);
  } else {
    console.log('Connected to SQLite database');
  }
});

function initializeDatabase() {
  console.log('Initializing database...');
  
  db.serialize(() => {
    // Create enterprises table if it doesn't exist
    db.run(`
      CREATE TABLE IF NOT EXISTS enterprises (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        address TEXT,
        phone TEXT,
        email TEXT,
        website TEXT,
        taxId TEXT,
        logo TEXT,
        ice TEXT,
        rc TEXT,
        createdAt TEXT NOT NULL
      )
    `);

    // Create users table if it doesn't exist
    db.run(`
      CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        email TEXT NOT NULL UNIQUE,
        password TEXT NOT NULL,
        role TEXT DEFAULT 'user',
        enterpriseId TEXT,
        createdAt TEXT NOT NULL,
        FOREIGN KEY (enterpriseId) REFERENCES enterprises(id)
      )
    `);
    
    // Create user_enterprises junction table if it doesn't exist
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
    `);
    
    // Create clients table if it doesn't exist
    db.run(`
      CREATE TABLE IF NOT EXISTS clients (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        ice TEXT,
        rc TEXT,
        address TEXT,
        email TEXT,
        phone TEXT,
        enterpriseId TEXT NOT NULL,
        createdAt TEXT NOT NULL,
        FOREIGN KEY (enterpriseId) REFERENCES enterprises(id)
      )
    `);
    
    // Create quotes table with enterprise association
    db.run(`
      CREATE TABLE IF NOT EXISTS quotes (
        id TEXT PRIMARY KEY,
        number TEXT NOT NULL,
        clientId TEXT NOT NULL,
        date TEXT NOT NULL,
        validUntil TEXT,
        status TEXT DEFAULT 'draft',
        subtotal REAL DEFAULT 0,
        tax REAL DEFAULT 0,
        total REAL DEFAULT 0,
        notes TEXT,
        terms TEXT,
        enterpriseId TEXT NOT NULL,
        createdAt TEXT NOT NULL,
        FOREIGN KEY (clientId) REFERENCES clients(id),
        FOREIGN KEY (enterpriseId) REFERENCES enterprises(id)
      )
    `);
    
    // Create quote_items table
    db.run(`
      CREATE TABLE IF NOT EXISTS quote_items (
        id TEXT PRIMARY KEY,
        quoteId TEXT NOT NULL,
        description TEXT NOT NULL,
        quantity REAL DEFAULT 1,
        unitPrice REAL DEFAULT 0,
        tax REAL DEFAULT 0,
        amount REAL DEFAULT 0,
        FOREIGN KEY (quoteId) REFERENCES quotes(id) ON DELETE CASCADE
      )
    `);
    
    // Create invoices table with enterprise association
    db.run(`
      CREATE TABLE IF NOT EXISTS invoices (
        id TEXT PRIMARY KEY,
        number TEXT NOT NULL,
        clientId TEXT NOT NULL,
        date TEXT NOT NULL,
        dueDate TEXT,
        status TEXT DEFAULT 'draft',
        subtotal REAL DEFAULT 0,
        tax REAL DEFAULT 0,
        total REAL DEFAULT 0,
        notes TEXT,
        terms TEXT,
        quoteId TEXT,
        enterpriseId TEXT NOT NULL,
        createdAt TEXT NOT NULL,
        paymentMethod TEXT,
        paymentDate TEXT,
        FOREIGN KEY (clientId) REFERENCES clients(id),
        FOREIGN KEY (quoteId) REFERENCES quotes(id),
        FOREIGN KEY (enterpriseId) REFERENCES enterprises(id)
      )
    `);
    
    // Create invoice_items table
    db.run(`
      CREATE TABLE IF NOT EXISTS invoice_items (
        id TEXT PRIMARY KEY,
        invoiceId TEXT NOT NULL,
        description TEXT NOT NULL,
        quantity REAL DEFAULT 1,
        unitPrice REAL DEFAULT 0,
        tax REAL DEFAULT 0,
        amount REAL DEFAULT 0,
        FOREIGN KEY (invoiceId) REFERENCES invoices(id) ON DELETE CASCADE
      )
    `);
    
    // Create numbering_sequences table with enterprise association
    db.run(`
      CREATE TABLE IF NOT EXISTS numbering_sequences (
        id TEXT PRIMARY KEY,
        type TEXT NOT NULL,  -- 'invoice' or 'quote'
        prefix TEXT,
        separator TEXT DEFAULT '-',
        nextNumber INTEGER DEFAULT 1,
        paddingZeros INTEGER DEFAULT 5,
        resetYearly BOOLEAN DEFAULT false,
        enterpriseId TEXT NOT NULL,
        createdAt TEXT NOT NULL,
        FOREIGN KEY (enterpriseId) REFERENCES enterprises(id),
        UNIQUE(type, enterpriseId)
      )
    `);
    
    // Create audit_logs table if it doesn't exist
    db.run(`
      CREATE TABLE IF NOT EXISTS audit_logs (
        id TEXT PRIMARY KEY,
        action TEXT NOT NULL,
        userId TEXT,
        targetId TEXT,
        targetType TEXT,
        details TEXT,
        ipAddress TEXT,
        timestamp TEXT NOT NULL,
        FOREIGN KEY (userId) REFERENCES users(id)
      )
    `);
    
    console.log('Database initialized successfully');
  });
}

// Run database initialization on module import
initializeDatabase();

// Function to add an audit log entry
const addAuditLog = (action, userId, targetId, targetType, details, ipAddress) => {
  const id = uuidv4();
  const timestamp = new Date().toISOString();
  
  db.run(
    'INSERT INTO audit_logs (id, action, userId, targetId, targetType, details, ipAddress, timestamp) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    [id, action, userId, targetId, targetType, JSON.stringify(details), ipAddress, timestamp],
    (err) => {
      if (err) {
        console.error('Error adding audit log:', err);
      }
    }
  );
};

module.exports = {
  db,
  initializeDatabase,
  addAuditLog
};
