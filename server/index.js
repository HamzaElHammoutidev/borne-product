
const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const path = require('path');
const Database = require('better-sqlite3');

// Initialize express app
const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(bodyParser.json());

// Initialize database
const dbPath = path.join(__dirname, 'database.sqlite');
const db = new Database(dbPath);

// Create tables if they don't exist
const initDb = () => {
  // Users table
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      name TEXT NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Business table
  db.exec(`
    CREATE TABLE IF NOT EXISTS business (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      name TEXT NOT NULL,
      address TEXT,
      email TEXT,
      phone TEXT,
      ice TEXT,
      rc TEXT,
      logo TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id)
    )
  `);

  // Clients table
  db.exec(`
    CREATE TABLE IF NOT EXISTS clients (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      name TEXT NOT NULL,
      address TEXT,
      email TEXT,
      phone TEXT,
      ice TEXT,
      rc TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id)
    )
  `);

  // Quotes table
  db.exec(`
    CREATE TABLE IF NOT EXISTS quotes (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      number TEXT NOT NULL,
      date TEXT NOT NULL,
      valid_until TEXT,
      client_id TEXT NOT NULL,
      notes TEXT,
      status TEXT NOT NULL,
      total_ht REAL NOT NULL,
      total_ttc REAL NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id),
      FOREIGN KEY (client_id) REFERENCES clients(id)
    )
  `);

  // Quote items table
  db.exec(`
    CREATE TABLE IF NOT EXISTS quote_items (
      id TEXT PRIMARY KEY,
      quote_id TEXT NOT NULL,
      description TEXT NOT NULL,
      quantity INTEGER NOT NULL,
      unit_price REAL NOT NULL,
      tax_rate REAL NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (quote_id) REFERENCES quotes(id) ON DELETE CASCADE
    )
  `);

  // Invoices table
  db.exec(`
    CREATE TABLE IF NOT EXISTS invoices (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      number TEXT NOT NULL,
      date TEXT NOT NULL,
      due_date TEXT NOT NULL,
      client_id TEXT NOT NULL,
      notes TEXT,
      status TEXT NOT NULL,
      total_ht REAL NOT NULL,
      total_ttc REAL NOT NULL,
      quote_id TEXT,
      payment_method TEXT,
      payment_date TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id),
      FOREIGN KEY (client_id) REFERENCES clients(id),
      FOREIGN KEY (quote_id) REFERENCES quotes(id)
    )
  `);

  // Invoice items table
  db.exec(`
    CREATE TABLE IF NOT EXISTS invoice_items (
      id TEXT PRIMARY KEY,
      invoice_id TEXT NOT NULL,
      description TEXT NOT NULL,
      quantity INTEGER NOT NULL,
      unit_price REAL NOT NULL,
      tax_rate REAL NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (invoice_id) REFERENCES invoices(id) ON DELETE CASCADE
    )
  `);

  // Numbering settings table
  db.exec(`
    CREATE TABLE IF NOT EXISTS numbering_settings (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      quote_prefix TEXT,
      quote_suffix TEXT,
      quote_next_number INTEGER NOT NULL DEFAULT 1,
      invoice_prefix TEXT,
      invoice_suffix TEXT,
      invoice_next_number INTEGER NOT NULL DEFAULT 1,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id)
    )
  `);

  console.log('Database initialized');
};

// Initialize database
initDb();

// API Routes
// Auth routes
app.post('/api/auth/register', (req, res) => {
  try {
    const { email, password, name } = req.body;
    
    // Check if user already exists
    const existingUser = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
    if (existingUser) {
      return res.status(400).json({ error: 'User already exists' });
    }
    
    // Create user
    const userId = Date.now().toString();
    db.prepare('INSERT INTO users (id, email, password, name) VALUES (?, ?, ?, ?)')
      .run(userId, email, password, name);
    
    // Create default numbering settings for user
    db.prepare(`
      INSERT INTO numbering_settings 
      (id, user_id, quote_prefix, quote_suffix, quote_next_number, invoice_prefix, invoice_suffix, invoice_next_number) 
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      Date.now().toString(),
      userId,
      'DEV-',
      '',
      1,
      'FACT-',
      '',
      1
    );
    
    res.status(201).json({ message: 'User registered successfully' });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

app.post('/api/auth/login', (req, res) => {
  try {
    const { email, password } = req.body;
    
    // Find user
    const user = db.prepare('SELECT id, email, name FROM users WHERE email = ? AND password = ?')
      .get(email, password);
    
    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }
    
    res.json({ user });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Client routes
app.get('/api/clients', (req, res) => {
  try {
    const { userId } = req.query;
    
    if (!userId) {
      return res.status(400).json({ error: 'User ID is required' });
    }
    
    const clients = db.prepare('SELECT * FROM clients WHERE user_id = ? ORDER BY created_at DESC')
      .all(userId);
    
    res.json(clients);
  } catch (error) {
    console.error('Get clients error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

app.post('/api/clients', (req, res) => {
  try {
    const { userId, name, address, email, phone, ice, rc } = req.body;
    
    if (!userId || !name) {
      return res.status(400).json({ error: 'User ID and name are required' });
    }
    
    const clientId = Date.now().toString();
    db.prepare(`
      INSERT INTO clients (id, user_id, name, address, email, phone, ice, rc)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(clientId, userId, name, address || null, email || null, phone || null, ice || null, rc || null);
    
    const client = db.prepare('SELECT * FROM clients WHERE id = ?').get(clientId);
    
    res.status(201).json(client);
  } catch (error) {
    console.error('Add client error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

app.put('/api/clients/:id', (req, res) => {
  try {
    const { id } = req.params;
    const { name, address, email, phone, ice, rc } = req.body;
    
    if (!name) {
      return res.status(400).json({ error: 'Name is required' });
    }
    
    db.prepare(`
      UPDATE clients
      SET name = ?, address = ?, email = ?, phone = ?, ice = ?, rc = ?
      WHERE id = ?
    `).run(name, address || null, email || null, phone || null, ice || null, rc || null, id);
    
    const client = db.prepare('SELECT * FROM clients WHERE id = ?').get(id);
    
    res.json(client);
  } catch (error) {
    console.error('Update client error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Quote routes
app.get('/api/quotes', (req, res) => {
  try {
    const { userId } = req.query;
    
    if (!userId) {
      return res.status(400).json({ error: 'User ID is required' });
    }
    
    const quotes = db.prepare(`
      SELECT q.*, c.name as client_name
      FROM quotes q
      JOIN clients c ON q.client_id = c.id
      WHERE q.user_id = ?
      ORDER BY q.created_at DESC
    `).all(userId);
    
    // Get items for each quote
    for (const quote of quotes) {
      const items = db.prepare('SELECT * FROM quote_items WHERE quote_id = ?').all(quote.id);
      quote.items = items;
    }
    
    res.json(quotes);
  } catch (error) {
    console.error('Get quotes error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

app.post('/api/quotes', (req, res) => {
  try {
    const { userId, clientId, date, validUntil, notes, status, items, totalHT, totalTTC } = req.body;
    
    if (!userId || !clientId || !date || !status || !items) {
      return res.status(400).json({ error: 'Missing required fields' });
    }
    
    // Get next quote number
    const numberingSettings = db.prepare('SELECT * FROM numbering_settings WHERE user_id = ?').get(userId);
    
    if (!numberingSettings) {
      return res.status(400).json({ error: 'Numbering settings not found' });
    }
    
    const quoteNumber = `${numberingSettings.quote_prefix || ''}${numberingSettings.quote_next_number}${numberingSettings.quote_suffix || ''}`;
    
    // Update next quote number
    db.prepare('UPDATE numbering_settings SET quote_next_number = ? WHERE id = ?')
      .run(numberingSettings.quote_next_number + 1, numberingSettings.id);
    
    // Create quote
    const quoteId = Date.now().toString();
    db.prepare(`
      INSERT INTO quotes (id, user_id, number, date, valid_until, client_id, notes, status, total_ht, total_ttc)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      quoteId,
      userId,
      quoteNumber,
      date,
      validUntil || null,
      clientId,
      notes || null,
      status,
      totalHT,
      totalTTC
    );
    
    // Create quote items
    const insertItem = db.prepare(`
      INSERT INTO quote_items (id, quote_id, description, quantity, unit_price, tax_rate)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    
    for (const item of items) {
      insertItem.run(
        Date.now().toString() + Math.random().toString().substring(2, 8),
        quoteId,
        item.description,
        item.quantity,
        item.unitPrice,
        item.taxRate
      );
    }
    
    // Get the created quote with items
    const quote = db.prepare('SELECT * FROM quotes WHERE id = ?').get(quoteId);
    quote.items = db.prepare('SELECT * FROM quote_items WHERE quote_id = ?').all(quoteId);
    
    res.status(201).json(quote);
  } catch (error) {
    console.error('Create quote error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

app.put('/api/quotes/:id', (req, res) => {
  try {
    const { id } = req.params;
    const { clientId, date, validUntil, notes, status, items, totalHT, totalTTC } = req.body;
    
    if (!clientId || !date || !status || !items) {
      return res.status(400).json({ error: 'Missing required fields' });
    }
    
    // Update quote
    db.prepare(`
      UPDATE quotes
      SET client_id = ?, date = ?, valid_until = ?, notes = ?, status = ?, total_ht = ?, total_ttc = ?
      WHERE id = ?
    `).run(
      clientId,
      date,
      validUntil || null,
      notes || null,
      status,
      totalHT,
      totalTTC,
      id
    );
    
    // Delete existing items
    db.prepare('DELETE FROM quote_items WHERE quote_id = ?').run(id);
    
    // Create new quote items
    const insertItem = db.prepare(`
      INSERT INTO quote_items (id, quote_id, description, quantity, unit_price, tax_rate)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    
    for (const item of items) {
      insertItem.run(
        Date.now().toString() + Math.random().toString().substring(2, 8),
        id,
        item.description,
        item.quantity,
        item.unitPrice,
        item.taxRate
      );
    }
    
    // Get the updated quote with items
    const quote = db.prepare('SELECT * FROM quotes WHERE id = ?').get(id);
    quote.items = db.prepare('SELECT * FROM quote_items WHERE quote_id = ?').all(id);
    
    res.json(quote);
  } catch (error) {
    console.error('Update quote error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

app.delete('/api/quotes/:id', (req, res) => {
  try {
    const { id } = req.params;
    
    // Delete quote items
    db.prepare('DELETE FROM quote_items WHERE quote_id = ?').run(id);
    
    // Delete quote
    db.prepare('DELETE FROM quotes WHERE id = ?').run(id);
    
    res.json({ message: 'Quote deleted successfully' });
  } catch (error) {
    console.error('Delete quote error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Invoice routes
app.get('/api/invoices', (req, res) => {
  try {
    const { userId } = req.query;
    
    if (!userId) {
      return res.status(400).json({ error: 'User ID is required' });
    }
    
    const invoices = db.prepare(`
      SELECT i.*, c.name as client_name
      FROM invoices i
      JOIN clients c ON i.client_id = c.id
      WHERE i.user_id = ?
      ORDER BY i.created_at DESC
    `).all(userId);
    
    // Get items for each invoice
    for (const invoice of invoices) {
      const items = db.prepare('SELECT * FROM invoice_items WHERE invoice_id = ?').all(invoice.id);
      invoice.items = items;
    }
    
    res.json(invoices);
  } catch (error) {
    console.error('Get invoices error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

app.post('/api/invoices', (req, res) => {
  try {
    const { userId, clientId, date, dueDate, notes, status, items, totalHT, totalTTC, quoteId, paymentMethod, paymentDate } = req.body;
    
    if (!userId || !clientId || !date || !dueDate || !status || !items) {
      return res.status(400).json({ error: 'Missing required fields' });
    }
    
    // Get next invoice number
    const numberingSettings = db.prepare('SELECT * FROM numbering_settings WHERE user_id = ?').get(userId);
    
    if (!numberingSettings) {
      return res.status(400).json({ error: 'Numbering settings not found' });
    }
    
    const invoiceNumber = `${numberingSettings.invoice_prefix || ''}${numberingSettings.invoice_next_number}${numberingSettings.invoice_suffix || ''}`;
    
    // Update next invoice number
    db.prepare('UPDATE numbering_settings SET invoice_next_number = ? WHERE id = ?')
      .run(numberingSettings.invoice_next_number + 1, numberingSettings.id);
    
    // Create invoice
    const invoiceId = Date.now().toString();
    db.prepare(`
      INSERT INTO invoices (id, user_id, number, date, due_date, client_id, notes, status, total_ht, total_ttc, quote_id, payment_method, payment_date)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      invoiceId,
      userId,
      invoiceNumber,
      date,
      dueDate,
      clientId,
      notes || null,
      status,
      totalHT,
      totalTTC,
      quoteId || null,
      paymentMethod || null,
      paymentDate || null
    );
    
    // Create invoice items
    const insertItem = db.prepare(`
      INSERT INTO invoice_items (id, invoice_id, description, quantity, unit_price, tax_rate)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    
    for (const item of items) {
      insertItem.run(
        Date.now().toString() + Math.random().toString().substring(2, 8),
        invoiceId,
        item.description,
        item.quantity,
        item.unitPrice,
        item.taxRate
      );
    }
    
    // Update quote status if created from quote
    if (quoteId) {
      db.prepare('UPDATE quotes SET status = ? WHERE id = ?').run('accepted', quoteId);
    }
    
    // Get the created invoice with items
    const invoice = db.prepare('SELECT * FROM invoices WHERE id = ?').get(invoiceId);
    invoice.items = db.prepare('SELECT * FROM invoice_items WHERE invoice_id = ?').all(invoiceId);
    
    res.status(201).json(invoice);
  } catch (error) {
    console.error('Create invoice error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

app.put('/api/invoices/:id', (req, res) => {
  try {
    const { id } = req.params;
    const { clientId, date, dueDate, notes, status, items, totalHT, totalTTC, paymentMethod, paymentDate } = req.body;
    
    if (!clientId || !date || !dueDate || !status || !items) {
      return res.status(400).json({ error: 'Missing required fields' });
    }
    
    // Update invoice
    db.prepare(`
      UPDATE invoices
      SET client_id = ?, date = ?, due_date = ?, notes = ?, status = ?, total_ht = ?, total_ttc = ?, payment_method = ?, payment_date = ?
      WHERE id = ?
    `).run(
      clientId,
      date,
      dueDate,
      notes || null,
      status,
      totalHT,
      totalTTC,
      paymentMethod || null,
      paymentDate || null,
      id
    );
    
    // Delete existing items
    db.prepare('DELETE FROM invoice_items WHERE invoice_id = ?').run(id);
    
    // Create new invoice items
    const insertItem = db.prepare(`
      INSERT INTO invoice_items (id, invoice_id, description, quantity, unit_price, tax_rate)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    
    for (const item of items) {
      insertItem.run(
        Date.now().toString() + Math.random().toString().substring(2, 8),
        id,
        item.description,
        item.quantity,
        item.unitPrice,
        item.taxRate
      );
    }
    
    // Get the updated invoice with items
    const invoice = db.prepare('SELECT * FROM invoices WHERE id = ?').get(id);
    invoice.items = db.prepare('SELECT * FROM invoice_items WHERE invoice_id = ?').all(id);
    
    res.json(invoice);
  } catch (error) {
    console.error('Update invoice error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

app.delete('/api/invoices/:id', (req, res) => {
  try {
    const { id } = req.params;
    
    // Delete invoice items
    db.prepare('DELETE FROM invoice_items WHERE invoice_id = ?').run(id);
    
    // Delete invoice
    db.prepare('DELETE FROM invoices WHERE id = ?').run(id);
    
    res.json({ message: 'Invoice deleted successfully' });
  } catch (error) {
    console.error('Delete invoice error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Numbering routes
app.get('/api/numbering-settings', (req, res) => {
  try {
    const { userId } = req.query;
    
    if (!userId) {
      return res.status(400).json({ error: 'User ID is required' });
    }
    
    const settings = db.prepare('SELECT * FROM numbering_settings WHERE user_id = ?').get(userId);
    
    if (!settings) {
      return res.status(404).json({ error: 'Numbering settings not found' });
    }
    
    res.json(settings);
  } catch (error) {
    console.error('Get numbering settings error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

app.put('/api/numbering-settings', (req, res) => {
  try {
    const { userId, quotePrefix, quoteSuffix, quoteNextNumber, invoicePrefix, invoiceSuffix, invoiceNextNumber } = req.body;
    
    if (!userId) {
      return res.status(400).json({ error: 'User ID is required' });
    }
    
    // Check if settings exist
    let settings = db.prepare('SELECT * FROM numbering_settings WHERE user_id = ?').get(userId);
    
    if (!settings) {
      // Create settings if they don't exist
      const settingsId = Date.now().toString();
      db.prepare(`
        INSERT INTO numbering_settings 
        (id, user_id, quote_prefix, quote_suffix, quote_next_number, invoice_prefix, invoice_suffix, invoice_next_number) 
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        settingsId,
        userId,
        quotePrefix || '',
        quoteSuffix || '',
        quoteNextNumber || 1,
        invoicePrefix || '',
        invoiceSuffix || '',
        invoiceNextNumber || 1
      );
      
      settings = db.prepare('SELECT * FROM numbering_settings WHERE id = ?').get(settingsId);
    } else {
      // Update existing settings
      db.prepare(`
        UPDATE numbering_settings
        SET quote_prefix = ?, quote_suffix = ?, quote_next_number = ?, invoice_prefix = ?, invoice_suffix = ?, invoice_next_number = ?
        WHERE id = ?
      `).run(
        quotePrefix || '',
        quoteSuffix || '',
        quoteNextNumber || 1,
        invoicePrefix || '',
        invoiceSuffix || '',
        invoiceNextNumber || 1,
        settings.id
      );
      
      settings = db.prepare('SELECT * FROM numbering_settings WHERE id = ?').get(settings.id);
    }
    
    res.json(settings);
  } catch (error) {
    console.error('Update numbering settings error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Business settings routes
app.get('/api/business', (req, res) => {
  try {
    const { userId } = req.query;
    
    if (!userId) {
      return res.status(400).json({ error: 'User ID is required' });
    }
    
    const business = db.prepare('SELECT * FROM business WHERE user_id = ?').get(userId);
    
    if (!business) {
      return res.status(404).json({ error: 'Business not found' });
    }
    
    res.json(business);
  } catch (error) {
    console.error('Get business error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

app.post('/api/business', (req, res) => {
  try {
    const { userId, name, address, email, phone, ice, rc, logo } = req.body;
    
    if (!userId || !name) {
      return res.status(400).json({ error: 'User ID and name are required' });
    }
    
    // Check if business already exists
    const existingBusiness = db.prepare('SELECT * FROM business WHERE user_id = ?').get(userId);
    
    if (existingBusiness) {
      // Update existing business
      db.prepare(`
        UPDATE business
        SET name = ?, address = ?, email = ?, phone = ?, ice = ?, rc = ?, logo = ?
        WHERE id = ?
      `).run(
        name,
        address || null,
        email || null,
        phone || null,
        ice || null,
        rc || null,
        logo || null,
        existingBusiness.id
      );
      
      const business = db.prepare('SELECT * FROM business WHERE id = ?').get(existingBusiness.id);
      
      return res.json(business);
    }
    
    // Create new business
    const businessId = Date.now().toString();
    db.prepare(`
      INSERT INTO business (id, user_id, name, address, email, phone, ice, rc, logo)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      businessId,
      userId,
      name,
      address || null,
      email || null,
      phone || null,
      ice || null,
      rc || null,
      logo || null
    );
    
    const business = db.prepare('SELECT * FROM business WHERE id = ?').get(businessId);
    
    res.status(201).json(business);
  } catch (error) {
    console.error('Create business error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Start server
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
