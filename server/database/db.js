
const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');

// Create database directory if it doesn't exist
const dbDir = path.dirname(path.resolve(__dirname, 'facturation.db'));
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

// Initialize database connection
const db = new sqlite3.Database(path.resolve(__dirname, 'facturation.db'));

function initializeDatabase() {
  console.log('Initializing database...');
  
  db.serialize(() => {
    // Users table with role field
    db.run(`
      CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        email TEXT UNIQUE NOT NULL,
        password TEXT NOT NULL,
        createdAt TEXT NOT NULL,
        enterpriseId TEXT,
        role TEXT DEFAULT 'user' CHECK(role IN ('superadmin', 'admin', 'user')),
        FOREIGN KEY (enterpriseId) REFERENCES enterprises(id)
      )
    `);

    // Enterprises table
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

    // Continue with other tables...
    db.run(`
      CREATE TABLE IF NOT EXISTS clients (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        createdAt TEXT NOT NULL,
        ice TEXT,
        rc TEXT,
        address TEXT,
        email TEXT,
        phone TEXT
      )
    `);

    db.run(`
      CREATE TABLE IF NOT EXISTS quotes (
        id TEXT PRIMARY KEY,
        number TEXT NOT NULL,
        date TEXT NOT NULL,
        clientId TEXT NOT NULL,
        notes TEXT,
        status TEXT NOT NULL,
        totalHT REAL NOT NULL,
        totalTTC REAL NOT NULL,
        createdAt TEXT NOT NULL,
        validUntil TEXT NOT NULL,
        FOREIGN KEY (clientId) REFERENCES clients (id)
      )
    `);

    db.run(`
      CREATE TABLE IF NOT EXISTS quote_items (
        id TEXT PRIMARY KEY,
        quoteId TEXT NOT NULL,
        description TEXT NOT NULL,
        quantity REAL NOT NULL,
        unitPrice REAL NOT NULL,
        taxRate REAL NOT NULL,
        FOREIGN KEY (quoteId) REFERENCES quotes (id) ON DELETE CASCADE
      )
    `);

    db.run(`
      CREATE TABLE IF NOT EXISTS invoices (
        id TEXT PRIMARY KEY,
        number TEXT NOT NULL,
        date TEXT NOT NULL,
        dueDate TEXT NOT NULL,
        clientId TEXT NOT NULL,
        notes TEXT,
        status TEXT NOT NULL,
        totalHT REAL NOT NULL,
        totalTTC REAL NOT NULL,
        createdAt TEXT NOT NULL,
        quoteId TEXT,
        paymentMethod TEXT,
        paymentDate TEXT,
        FOREIGN KEY (clientId) REFERENCES clients (id),
        FOREIGN KEY (quoteId) REFERENCES quotes (id)
      )
    `);

    db.run(`
      CREATE TABLE IF NOT EXISTS invoice_items (
        id TEXT PRIMARY KEY,
        invoiceId TEXT NOT NULL,
        description TEXT NOT NULL,
        quantity REAL NOT NULL,
        unitPrice REAL NOT NULL,
        taxRate REAL NOT NULL,
        FOREIGN KEY (invoiceId) REFERENCES invoices (id) ON DELETE CASCADE
      )
    `);

    console.log('Database initialized successfully');
  });
}

// Run database initialization on module import
initializeDatabase();

module.exports = {
  db,
  initializeDatabase
};
