
const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');

const dbPath = path.resolve(__dirname, 'facturation.db');
const db = new sqlite3.Database(dbPath);

function initializeDatabase() {
  console.log('Initializing database...');
  
  // Create directory if it doesn't exist
  const dir = path.dirname(dbPath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  db.serialize(() => {
    // Clients table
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

    // Quote items table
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

    // Quotes table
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

    // Invoice items table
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

    // Invoices table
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

    console.log('Database initialized successfully');
  });
}

module.exports = {
  db,
  initializeDatabase
};
