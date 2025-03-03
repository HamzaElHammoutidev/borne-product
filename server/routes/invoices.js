
import express from 'express';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import Database from 'better-sqlite3';
import crypto from 'crypto';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Connect to the database
const dbPath = join(dirname(__dirname), 'database.sqlite');
const db = new Database(dbPath);

const router = express.Router();

// Generate a random ID
const generateId = () => crypto.randomBytes(16).toString('hex');

// Get all invoices for a user
router.get('/', (req, res) => {
  const { userId } = req.query;
  
  if (!userId) {
    return res.status(400).json({ error: 'User ID is required' });
  }
  
  try {
    const invoices = db.prepare('SELECT * FROM invoices WHERE user_id = ?').all(userId);
    res.json({ data: invoices });
  } catch (error) {
    console.error('Error fetching invoices:', error);
    res.status(500).json({ error: 'Failed to fetch invoices' });
  }
});

// Add a new invoice
router.post('/', (req, res) => {
  const { user_id, client_id, number, date, due_date, status, notes, total } = req.body;
  
  if (!user_id || !client_id) {
    return res.status(400).json({ error: 'User ID and Client ID are required' });
  }
  
  try {
    const invoiceId = generateId();
    const now = new Date().toISOString();
    
    db.prepare(`
      INSERT INTO invoices (id, user_id, client_id, number, date, due_date, status, notes, total, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      invoiceId,
      user_id,
      client_id,
      number || '',
      date || now,
      due_date || null,
      status || 'draft',
      notes || '',
      total || 0,
      now
    );
    
    // Increment the next invoice number
    if (number) {
      const settings = db.prepare('SELECT * FROM numbering_settings WHERE user_id = ?').get(user_id);
      if (settings) {
        const nextNumber = parseInt(number.replace(/\D/g, ''), 10) + 1;
        db.prepare('UPDATE numbering_settings SET next_invoice_number = ? WHERE user_id = ?')
          .run(nextNumber, user_id);
      }
    }
    
    const newInvoice = db.prepare('SELECT * FROM invoices WHERE id = ?').get(invoiceId);
    
    res.status(201).json({ data: newInvoice });
  } catch (error) {
    console.error('Error adding invoice:', error);
    res.status(500).json({ error: 'Failed to add invoice' });
  }
});

// Update an invoice
router.put('/:id', (req, res) => {
  const { id } = req.params;
  const { client_id, number, date, due_date, status, notes, total } = req.body;
  
  if (!id) {
    return res.status(400).json({ error: 'Invoice ID is required' });
  }
  
  try {
    // First check if invoice exists
    const existingInvoice = db.prepare('SELECT * FROM invoices WHERE id = ?').get(id);
    
    if (!existingInvoice) {
      return res.status(404).json({ error: 'Invoice not found' });
    }
    
    // Update the invoice
    db.prepare(`
      UPDATE invoices
      SET client_id = ?, number = ?, date = ?, due_date = ?, status = ?, notes = ?, total = ?
      WHERE id = ?
    `).run(
      client_id || existingInvoice.client_id,
      number || existingInvoice.number,
      date || existingInvoice.date,
      due_date !== undefined ? due_date : existingInvoice.due_date,
      status || existingInvoice.status,
      notes !== undefined ? notes : existingInvoice.notes,
      total !== undefined ? total : existingInvoice.total,
      id
    );
    
    const updatedInvoice = db.prepare('SELECT * FROM invoices WHERE id = ?').get(id);
    
    res.json({ data: updatedInvoice });
  } catch (error) {
    console.error('Error updating invoice:', error);
    res.status(500).json({ error: 'Failed to update invoice' });
  }
});

// Delete an invoice
router.delete('/:id', (req, res) => {
  const { id } = req.params;
  
  if (!id) {
    return res.status(400).json({ error: 'Invoice ID is required' });
  }
  
  try {
    // First check if invoice exists
    const existingInvoice = db.prepare('SELECT * FROM invoices WHERE id = ?').get(id);
    
    if (!existingInvoice) {
      return res.status(404).json({ error: 'Invoice not found' });
    }
    
    // Delete the invoice
    db.prepare('DELETE FROM invoices WHERE id = ?').run(id);
    
    res.json({ message: 'Invoice deleted successfully' });
  } catch (error) {
    console.error('Error deleting invoice:', error);
    res.status(500).json({ error: 'Failed to delete invoice' });
  }
});

export default router;
