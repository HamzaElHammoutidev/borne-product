
const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const Database = require('better-sqlite3');
const path = require('path');
const crypto = require('crypto');

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(bodyParser.json());

// Initialize database
const db = new Database('facturation.db');

// Create tables if they don't exist
function initializeDatabase() {
  // Users table
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Businesses table - linked to users
  db.exec(`
    CREATE TABLE IF NOT EXISTS businesses (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      name TEXT NOT NULL,
      email TEXT,
      address TEXT,
      ice TEXT,
      rc TEXT,
      cnss TEXT,
      if_number TEXT,
      patent TEXT,
      logo_url TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id)
    )
  `);

  // Clients table
  db.exec(`
    CREATE TABLE IF NOT EXISTS clients (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      name TEXT NOT NULL,
      email TEXT,
      phone TEXT,
      address TEXT,
      ice TEXT,
      rc TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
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
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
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
      quantity REAL NOT NULL,
      unit_price REAL NOT NULL,
      tax_rate REAL NOT NULL,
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
      due_date TEXT,
      client_id TEXT NOT NULL,
      quote_id TEXT,
      notes TEXT,
      status TEXT NOT NULL,
      total_ht REAL NOT NULL,
      total_ttc REAL NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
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
      quantity REAL NOT NULL,
      unit_price REAL NOT NULL,
      tax_rate REAL NOT NULL,
      FOREIGN KEY (invoice_id) REFERENCES invoices(id) ON DELETE CASCADE
    )
  `);

  // Numbering settings table
  db.exec(`
    CREATE TABLE IF NOT EXISTS numbering_settings (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      quote_prefix TEXT NOT NULL,
      quote_next_number INTEGER NOT NULL,
      invoice_prefix TEXT NOT NULL,
      invoice_next_number INTEGER NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id)
    )
  `);

  // Insert seed data
  seedData();
}

// Function to hash passwords
function hashPassword(password) {
  return crypto.createHash('sha256').update(password).digest('hex');
}

// Generate a unique ID
function generateId() {
  return crypto.randomUUID();
}

// Seed data function
function seedData() {
  // Check if we already have some users
  const userCount = db.prepare('SELECT COUNT(*) as count FROM users').get();
  
  if (userCount.count === 0) {
    // Insert a demo user
    const userId = generateId();
    const demoUser = {
      id: userId,
      email: 'demo@example.com',
      name: 'Demo User',
      password_hash: hashPassword('password123')
    };
    
    db.prepare(
      'INSERT INTO users (id, email, name, password_hash) VALUES (?, ?, ?, ?)'
    ).run(demoUser.id, demoUser.email, demoUser.name, demoUser.password_hash);
    
    // Create business for the user
    const businessId = generateId();
    db.prepare(`
      INSERT INTO businesses 
      (id, user_id, name, email, address, ice, rc, cnss, if_number, patent) 
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      businessId,
      userId,
      'Demo Enterprise',
      'contact@demo-enterprise.com',
      '123 Business Avenue, Casablanca',
      '001122334455',
      '12345',
      '8888999',
      '11223344',
      '12345678'
    );
    
    // Create some clients for the user
    const clients = [
      {
        id: generateId(),
        user_id: userId,
        name: 'ABC Corporation',
        email: 'contact@abc-corp.com',
        phone: '+212 522 123 456',
        address: '123 Business Ave, Casablanca',
        ice: '001122334455',
        rc: '12345'
      },
      {
        id: generateId(),
        user_id: userId,
        name: 'Maroc Digital',
        email: 'info@marocdigital.ma',
        phone: '+212 537 987 654',
        address: '456 Tech Street, Rabat',
        ice: '998877665544',
        rc: '54321'
      },
      {
        id: generateId(),
        user_id: userId,
        name: 'Atlas Services',
        email: 'service@atlas-services.ma',
        phone: '+212 524 567 890',
        address: '789 Mountain Road, Marrakech',
        ice: '123456789012',
        rc: '67890'
      }
    ];
    
    const insertClient = db.prepare(
      'INSERT INTO clients (id, user_id, name, email, phone, address, ice, rc) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
    );
    
    clients.forEach(client => {
      insertClient.run(
        client.id, 
        client.user_id,
        client.name, 
        client.email, 
        client.phone,
        client.address,
        client.ice,
        client.rc
      );
    });
    
    // Set up numbering settings
    db.prepare(`
      INSERT INTO numbering_settings 
      (id, user_id, quote_prefix, quote_next_number, invoice_prefix, invoice_next_number) 
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(
      generateId(),
      userId,
      'DEV-',
      1,
      'FACT-',
      1
    );
  }
}

// Initialize the database
initializeDatabase();

// API Routes

// User authentication
app.post('/api/auth/register', (req, res) => {
  try {
    const { email, password, name } = req.body;
    
    // Check if user already exists
    const existingUser = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
    if (existingUser) {
      return res.status(400).json({ error: 'User already exists' });
    }
    
    // Create new user
    const userId = generateId();
    const passwordHash = hashPassword(password);
    
    db.prepare(
      'INSERT INTO users (id, email, name, password_hash) VALUES (?, ?, ?, ?)'
    ).run(userId, email, name, passwordHash);
    
    // Create default numbering settings
    db.prepare(`
      INSERT INTO numbering_settings 
      (id, user_id, quote_prefix, quote_next_number, invoice_prefix, invoice_next_number) 
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(
      generateId(),
      userId,
      'DEV-',
      1,
      'FACT-',
      1
    );
    
    res.status(201).json({ message: 'User registered successfully' });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ error: 'Registration failed' });
  }
});

app.post('/api/auth/login', (req, res) => {
  try {
    const { email, password } = req.body;
    
    // Find user
    const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    // Verify password
    const passwordHash = hashPassword(password);
    if (user.password_hash !== passwordHash) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }
    
    // Return user without password
    const { password_hash, ...userWithoutPassword } = user;
    res.json({ user: userWithoutPassword });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Login failed' });
  }
});

// Business API
app.get('/api/business', (req, res) => {
  try {
    const { userId } = req.query;
    
    if (!userId) {
      return res.status(400).json({ error: 'User ID is required' });
    }
    
    const business = db.prepare('SELECT * FROM businesses WHERE user_id = ?').get(userId);
    
    if (!business) {
      return res.status(404).json({ error: 'Business not found' });
    }
    
    res.json(business);
  } catch (error) {
    console.error('Get business error:', error);
    res.status(500).json({ error: 'Failed to get business data' });
  }
});

app.post('/api/business', (req, res) => {
  try {
    const { id, user_id, name, email, address, ice, rc, cnss, if_number, patent, logo_url } = req.body;
    
    // Check if business already exists for user
    const existingBusiness = db.prepare('SELECT * FROM businesses WHERE user_id = ?').get(user_id);
    
    if (existingBusiness) {
      // Update existing business
      db.prepare(`
        UPDATE businesses SET
        name = ?, email = ?, address = ?, ice = ?, rc = ?, cnss = ?, if_number = ?, patent = ?
        ${logo_url ? ', logo_url = ?' : ''}
        WHERE user_id = ?
      `).run(
        name, email, address, ice, rc, cnss, if_number, patent,
        ...(logo_url ? [logo_url] : []),
        user_id
      );
      
      const updatedBusiness = db.prepare('SELECT * FROM businesses WHERE user_id = ?').get(user_id);
      res.json(updatedBusiness);
    } else {
      // Create new business
      const businessId = id || generateId();
      
      const insertBusiness = db.prepare(`
        INSERT INTO businesses 
        (id, user_id, name, email, address, ice, rc, cnss, if_number, patent, logo_url) 
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      
      insertBusiness.run(
        businessId, user_id, name, email, address, ice, rc, 
        cnss, if_number, patent, logo_url || null
      );
      
      const newBusiness = db.prepare('SELECT * FROM businesses WHERE id = ?').get(businessId);
      res.status(201).json(newBusiness);
    }
  } catch (error) {
    console.error('Update business error:', error);
    res.status(500).json({ error: 'Failed to update business data' });
  }
});

// Client API
app.get('/api/clients', (req, res) => {
  try {
    const { userId } = req.query;
    
    if (!userId) {
      return res.status(400).json({ error: 'User ID is required' });
    }
    
    const clients = db.prepare('SELECT * FROM clients WHERE user_id = ? ORDER BY name').all(userId);
    res.json(clients);
  } catch (error) {
    console.error('Get clients error:', error);
    res.status(500).json({ error: 'Failed to get clients' });
  }
});

app.post('/api/clients', (req, res) => {
  try {
    const { name, email, phone, address, ice, rc, user_id } = req.body;
    
    if (!user_id) {
      return res.status(400).json({ error: 'User ID is required' });
    }
    
    const clientId = generateId();
    
    db.prepare(`
      INSERT INTO clients (id, user_id, name, email, phone, address, ice, rc)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(clientId, user_id, name, email, phone, address, ice, rc);
    
    const newClient = db.prepare('SELECT * FROM clients WHERE id = ?').get(clientId);
    res.status(201).json(newClient);
  } catch (error) {
    console.error('Add client error:', error);
    res.status(500).json({ error: 'Failed to add client' });
  }
});

app.put('/api/clients/:id', (req, res) => {
  try {
    const { id } = req.params;
    const { name, email, phone, address, ice, rc } = req.body;
    
    db.prepare(`
      UPDATE clients 
      SET name = ?, email = ?, phone = ?, address = ?, ice = ?, rc = ?
      WHERE id = ?
    `).run(name, email, phone, address, ice, rc, id);
    
    const updatedClient = db.prepare('SELECT * FROM clients WHERE id = ?').get(id);
    
    if (!updatedClient) {
      return res.status(404).json({ error: 'Client not found' });
    }
    
    res.json(updatedClient);
  } catch (error) {
    console.error('Update client error:', error);
    res.status(500).json({ error: 'Failed to update client' });
  }
});

// Quote API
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
      ORDER BY q.date DESC
    `).all(userId);
    
    // For each quote, get its items
    const quotesWithItems = quotes.map(quote => {
      const items = db.prepare('SELECT * FROM quote_items WHERE quote_id = ?').all(quote.id);
      return { ...quote, items };
    });
    
    res.json(quotesWithItems);
  } catch (error) {
    console.error('Get quotes error:', error);
    res.status(500).json({ error: 'Failed to get quotes' });
  }
});

app.post('/api/quotes', (req, res) => {
  try {
    const { user_id, client_id, date, valid_until, notes, status, total_ht, total_ttc, items } = req.body;
    
    if (!user_id || !client_id) {
      return res.status(400).json({ error: 'User ID and Client ID are required' });
    }
    
    // Get next quote number
    const numberingSettings = db.prepare('SELECT * FROM numbering_settings WHERE user_id = ?').get(user_id);
    
    if (!numberingSettings) {
      return res.status(404).json({ error: 'Numbering settings not found' });
    }
    
    const quoteNumber = `${numberingSettings.quote_prefix}${numberingSettings.quote_next_number}`;
    
    // Begin transaction
    const transaction = db.transaction(() => {
      // Create quote
      const quoteId = generateId();
      
      db.prepare(`
        INSERT INTO quotes (id, user_id, number, date, valid_until, client_id, notes, status, total_ht, total_ttc)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        quoteId, user_id, quoteNumber, date, valid_until, client_id, notes, status, total_ht, total_ttc
      );
      
      // Add quote items
      const insertItem = db.prepare(`
        INSERT INTO quote_items (id, quote_id, description, quantity, unit_price, tax_rate)
        VALUES (?, ?, ?, ?, ?, ?)
      `);
      
      items.forEach(item => {
        insertItem.run(
          generateId(),
          quoteId,
          item.description,
          item.quantity,
          item.unitPrice,
          item.taxRate
        );
      });
      
      // Update next quote number
      db.prepare(`
        UPDATE numbering_settings 
        SET quote_next_number = quote_next_number + 1
        WHERE user_id = ?
      `).run(user_id);
      
      // Get created quote with items
      const quote = db.prepare('SELECT * FROM quotes WHERE id = ?').get(quoteId);
      const quoteItems = db.prepare('SELECT * FROM quote_items WHERE quote_id = ?').all(quoteId);
      
      return { ...quote, items: quoteItems };
    });
    
    const newQuote = transaction();
    res.status(201).json(newQuote);
  } catch (error) {
    console.error('Add quote error:', error);
    res.status(500).json({ error: 'Failed to add quote' });
  }
});

app.put('/api/quotes/:id', (req, res) => {
  try {
    const { id } = req.params;
    const { date, valid_until, client_id, notes, status, total_ht, total_ttc, items } = req.body;
    
    // Begin transaction
    const transaction = db.transaction(() => {
      // Update quote
      db.prepare(`
        UPDATE quotes 
        SET date = ?, valid_until = ?, client_id = ?, notes = ?, status = ?, total_ht = ?, total_ttc = ?
        WHERE id = ?
      `).run(date, valid_until, client_id, notes, status, total_ht, total_ttc, id);
      
      // Delete existing items
      db.prepare('DELETE FROM quote_items WHERE quote_id = ?').run(id);
      
      // Add new items
      const insertItem = db.prepare(`
        INSERT INTO quote_items (id, quote_id, description, quantity, unit_price, tax_rate)
        VALUES (?, ?, ?, ?, ?, ?)
      `);
      
      items.forEach(item => {
        insertItem.run(
          generateId(),
          id,
          item.description,
          item.quantity,
          item.unitPrice,
          item.taxRate
        );
      });
      
      // Get updated quote with items
      const quote = db.prepare('SELECT * FROM quotes WHERE id = ?').get(id);
      if (!quote) throw new Error('Quote not found');
      
      const quoteItems = db.prepare('SELECT * FROM quote_items WHERE quote_id = ?').all(id);
      
      return { ...quote, items: quoteItems };
    });
    
    const updatedQuote = transaction();
    res.json(updatedQuote);
  } catch (error) {
    console.error('Update quote error:', error);
    res.status(500).json({ error: 'Failed to update quote' });
  }
});

app.delete('/api/quotes/:id', (req, res) => {
  try {
    const { id } = req.params;
    
    // Begin transaction
    const transaction = db.transaction(() => {
      // First check if quote exists
      const quote = db.prepare('SELECT * FROM quotes WHERE id = ?').get(id);
      if (!quote) throw new Error('Quote not found');
      
      // Delete quote items
      db.prepare('DELETE FROM quote_items WHERE quote_id = ?').run(id);
      
      // Delete quote
      db.prepare('DELETE FROM quotes WHERE id = ?').run(id);
      
      return { success: true, deletedQuoteId: id };
    });
    
    const result = transaction();
    res.json(result);
  } catch (error) {
    console.error('Delete quote error:', error);
    res.status(500).json({ error: 'Failed to delete quote' });
  }
});

// Invoice API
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
      ORDER BY i.date DESC
    `).all(userId);
    
    // For each invoice, get its items
    const invoicesWithItems = invoices.map(invoice => {
      const items = db.prepare('SELECT * FROM invoice_items WHERE invoice_id = ?').all(invoice.id);
      return { ...invoice, items };
    });
    
    res.json(invoicesWithItems);
  } catch (error) {
    console.error('Get invoices error:', error);
    res.status(500).json({ error: 'Failed to get invoices' });
  }
});

app.post('/api/invoices', (req, res) => {
  try {
    const { user_id, client_id, quote_id, date, due_date, notes, status, total_ht, total_ttc, items } = req.body;
    
    if (!user_id || !client_id) {
      return res.status(400).json({ error: 'User ID and Client ID are required' });
    }
    
    // Get next invoice number
    const numberingSettings = db.prepare('SELECT * FROM numbering_settings WHERE user_id = ?').get(user_id);
    
    if (!numberingSettings) {
      return res.status(404).json({ error: 'Numbering settings not found' });
    }
    
    const invoiceNumber = `${numberingSettings.invoice_prefix}${numberingSettings.invoice_next_number}`;
    
    // Begin transaction
    const transaction = db.transaction(() => {
      // Create invoice
      const invoiceId = generateId();
      
      db.prepare(`
        INSERT INTO invoices (id, user_id, number, date, due_date, client_id, quote_id, notes, status, total_ht, total_ttc)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        invoiceId, user_id, invoiceNumber, date, due_date, client_id, quote_id, notes, status, total_ht, total_ttc
      );
      
      // Add invoice items
      const insertItem = db.prepare(`
        INSERT INTO invoice_items (id, invoice_id, description, quantity, unit_price, tax_rate)
        VALUES (?, ?, ?, ?, ?, ?)
      `);
      
      items.forEach(item => {
        insertItem.run(
          generateId(),
          invoiceId,
          item.description,
          item.quantity,
          item.unitPrice,
          item.taxRate
        );
      });
      
      // Update next invoice number
      db.prepare(`
        UPDATE numbering_settings 
        SET invoice_next_number = invoice_next_number + 1
        WHERE user_id = ?
      `).run(user_id);
      
      // Get created invoice with items
      const invoice = db.prepare('SELECT * FROM invoices WHERE id = ?').get(invoiceId);
      const invoiceItems = db.prepare('SELECT * FROM invoice_items WHERE invoice_id = ?').all(invoiceId);
      
      return { ...invoice, items: invoiceItems };
    });
    
    const newInvoice = transaction();
    res.status(201).json(newInvoice);
  } catch (error) {
    console.error('Add invoice error:', error);
    res.status(500).json({ error: 'Failed to add invoice' });
  }
});

app.put('/api/invoices/:id', (req, res) => {
  try {
    const { id } = req.params;
    const { date, due_date, client_id, quote_id, notes, status, total_ht, total_ttc, items } = req.body;
    
    // Begin transaction
    const transaction = db.transaction(() => {
      // Update invoice
      db.prepare(`
        UPDATE invoices 
        SET date = ?, due_date = ?, client_id = ?, quote_id = ?, notes = ?, status = ?, total_ht = ?, total_ttc = ?
        WHERE id = ?
      `).run(date, due_date, client_id, quote_id, notes, status, total_ht, total_ttc, id);
      
      // Delete existing items
      db.prepare('DELETE FROM invoice_items WHERE invoice_id = ?').run(id);
      
      // Add new items
      const insertItem = db.prepare(`
        INSERT INTO invoice_items (id, invoice_id, description, quantity, unit_price, tax_rate)
        VALUES (?, ?, ?, ?, ?, ?)
      `);
      
      items.forEach(item => {
        insertItem.run(
          generateId(),
          id,
          item.description,
          item.quantity,
          item.unitPrice,
          item.taxRate
        );
      });
      
      // Get updated invoice with items
      const invoice = db.prepare('SELECT * FROM invoices WHERE id = ?').get(id);
      if (!invoice) throw new Error('Invoice not found');
      
      const invoiceItems = db.prepare('SELECT * FROM invoice_items WHERE invoice_id = ?').all(id);
      
      return { ...invoice, items: invoiceItems };
    });
    
    const updatedInvoice = transaction();
    res.json(updatedInvoice);
  } catch (error) {
    console.error('Update invoice error:', error);
    res.status(500).json({ error: 'Failed to update invoice' });
  }
});

app.delete('/api/invoices/:id', (req, res) => {
  try {
    const { id } = req.params;
    
    // Begin transaction
    const transaction = db.transaction(() => {
      // First check if invoice exists
      const invoice = db.prepare('SELECT * FROM invoices WHERE id = ?').get(id);
      if (!invoice) throw new Error('Invoice not found');
      
      // Delete invoice items
      db.prepare('DELETE FROM invoice_items WHERE invoice_id = ?').run(id);
      
      // Delete invoice
      db.prepare('DELETE FROM invoices WHERE id = ?').run(id);
      
      return { success: true, deletedInvoiceId: id };
    });
    
    const result = transaction();
    res.json(result);
  } catch (error) {
    console.error('Delete invoice error:', error);
    res.status(500).json({ error: 'Failed to delete invoice' });
  }
});

// Numbering settings API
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
    res.status(500).json({ error: 'Failed to get numbering settings' });
  }
});

app.put('/api/numbering-settings', (req, res) => {
  try {
    const { user_id, quote_prefix, quote_next_number, invoice_prefix, invoice_next_number } = req.body;
    
    if (!user_id) {
      return res.status(400).json({ error: 'User ID is required' });
    }
    
    // Check if settings exist
    const existingSettings = db.prepare('SELECT * FROM numbering_settings WHERE user_id = ?').get(user_id);
    
    if (!existingSettings) {
      // Create new settings
      const settingsId = generateId();
      
      db.prepare(`
        INSERT INTO numbering_settings 
        (id, user_id, quote_prefix, quote_next_number, invoice_prefix, invoice_next_number)
        VALUES (?, ?, ?, ?, ?, ?)
      `).run(
        settingsId, user_id, quote_prefix, quote_next_number, invoice_prefix, invoice_next_number
      );
    } else {
      // Update existing settings
      db.prepare(`
        UPDATE numbering_settings 
        SET quote_prefix = ?, quote_next_number = ?, invoice_prefix = ?, invoice_next_number = ?
        WHERE user_id = ?
      `).run(
        quote_prefix, quote_next_number, invoice_prefix, invoice_next_number, user_id
      );
    }
    
    const updatedSettings = db.prepare('SELECT * FROM numbering_settings WHERE user_id = ?').get(user_id);
    res.json(updatedSettings);
  } catch (error) {
    console.error('Update numbering settings error:', error);
    res.status(500).json({ error: 'Failed to update numbering settings' });
  }
});

// Start server
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
