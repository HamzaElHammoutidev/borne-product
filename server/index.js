// Since package.json has "type": "module", we need to use ES module imports
import express from 'express';
import cors from 'cors';
import bodyParser from 'body-parser';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import Database from 'better-sqlite3';

// Get the directory path
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Set up database
const db = new Database(join(__dirname, 'database.sqlite'));

// Initialize express app
const app = express();
const PORT = 3001;

// Middleware
app.use(cors());
app.use(bodyParser.json());

// Create tables if they don't exist
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    name TEXT,
    email TEXT UNIQUE,
    password TEXT
  );

  CREATE TABLE IF NOT EXISTS clients (
    id TEXT PRIMARY KEY,
    user_id TEXT,
    name TEXT,
    ice TEXT,
    rc TEXT,
    address TEXT,
    email TEXT,
    phone TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS quotes (
    id TEXT PRIMARY KEY,
    user_id TEXT,
    client_id TEXT,
    number TEXT,
    date TEXT,
    expiry_date TEXT,
    status TEXT,
    notes TEXT,
    total REAL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id),
    FOREIGN KEY (client_id) REFERENCES clients(id)
  );

  CREATE TABLE IF NOT EXISTS invoices (
    id TEXT PRIMARY KEY,
    user_id TEXT,
    client_id TEXT,
    number TEXT,
    date TEXT,
    due_date TEXT,
    status TEXT,
    notes TEXT,
    total REAL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id),
    FOREIGN KEY (client_id) REFERENCES clients(id)
  );

  CREATE TABLE IF NOT EXISTS numbering_settings (
    user_id TEXT PRIMARY KEY,
    quote_prefix TEXT,
    invoice_prefix TEXT,
    next_quote_number INTEGER,
    next_invoice_number INTEGER,
    FOREIGN KEY (user_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS business (
    user_id TEXT PRIMARY KEY,
    name TEXT,
    address TEXT,
    phone TEXT,
    email TEXT,
    website TEXT,
    FOREIGN KEY (user_id) REFERENCES users(id)
  );
`);

// API endpoints
// Auth routes
import authRoutes from './routes/auth.js';
app.use('/api/auth', authRoutes);

// Client routes
import clientRoutes from './routes/clients.js';
app.use('/api/clients', clientRoutes);

// Quote routes
import quoteRoutes from './routes/quotes.js';
app.use('/api/quotes', quoteRoutes);

// Invoice routes
import invoiceRoutes from './routes/invoices.js';
app.use('/api/invoices', invoiceRoutes);

// Numbering settings routes
import numberingSettingsRoutes from './routes/numberingSettings.js';
app.use('/api/numbering-settings', numberingSettingsRoutes);

// Business routes
import businessRoutes from './routes/business.js';
app.use('/api/business', businessRoutes);

// Start the server
app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
