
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

// Get all quotes for a user
router.get('/', (req, res) => {
  const { userId } = req.query;
  
  if (!userId) {
    return res.status(400).json({ error: 'User ID is required' });
  }
  
  try {
    const quotes = db.prepare('SELECT * FROM quotes WHERE user_id = ?').all(userId);
    res.json({ data: quotes });
  } catch (error) {
    console.error('Error fetching quotes:', error);
    res.status(500).json({ error: 'Failed to fetch quotes' });
  }
});

// Add a new quote
router.post('/', (req, res) => {
  const { user_id, client_id, number, date, expiry_date, status, notes, total } = req.body;
  
  if (!user_id || !client_id) {
    return res.status(400).json({ error: 'User ID and Client ID are required' });
  }
  
  try {
    const quoteId = generateId();
    const now = new Date().toISOString();
    
    db.prepare(`
      INSERT INTO quotes (id, user_id, client_id, number, date, expiry_date, status, notes, total, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      quoteId,
      user_id,
      client_id,
      number || '',
      date || now,
      expiry_date || null,
      status || 'draft',
      notes || '',
      total || 0,
      now
    );
    
    // Increment the next quote number
    if (number) {
      const settings = db.prepare('SELECT * FROM numbering_settings WHERE user_id = ?').get(user_id);
      if (settings) {
        const nextNumber = parseInt(number.replace(/\D/g, ''), 10) + 1;
        db.prepare('UPDATE numbering_settings SET next_quote_number = ? WHERE user_id = ?')
          .run(nextNumber, user_id);
      }
    }
    
    const newQuote = db.prepare('SELECT * FROM quotes WHERE id = ?').get(quoteId);
    
    res.status(201).json({ data: newQuote });
  } catch (error) {
    console.error('Error adding quote:', error);
    res.status(500).json({ error: 'Failed to add quote' });
  }
});

// Update a quote
router.put('/:id', (req, res) => {
  const { id } = req.params;
  const { client_id, number, date, expiry_date, status, notes, total } = req.body;
  
  if (!id) {
    return res.status(400).json({ error: 'Quote ID is required' });
  }
  
  try {
    // First check if quote exists
    const existingQuote = db.prepare('SELECT * FROM quotes WHERE id = ?').get(id);
    
    if (!existingQuote) {
      return res.status(404).json({ error: 'Quote not found' });
    }
    
    // Update the quote
    db.prepare(`
      UPDATE quotes
      SET client_id = ?, number = ?, date = ?, expiry_date = ?, status = ?, notes = ?, total = ?
      WHERE id = ?
    `).run(
      client_id || existingQuote.client_id,
      number || existingQuote.number,
      date || existingQuote.date,
      expiry_date !== undefined ? expiry_date : existingQuote.expiry_date,
      status || existingQuote.status,
      notes !== undefined ? notes : existingQuote.notes,
      total !== undefined ? total : existingQuote.total,
      id
    );
    
    const updatedQuote = db.prepare('SELECT * FROM quotes WHERE id = ?').get(id);
    
    res.json({ data: updatedQuote });
  } catch (error) {
    console.error('Error updating quote:', error);
    res.status(500).json({ error: 'Failed to update quote' });
  }
});

// Delete a quote
router.delete('/:id', (req, res) => {
  const { id } = req.params;
  
  if (!id) {
    return res.status(400).json({ error: 'Quote ID is required' });
  }
  
  try {
    // First check if quote exists
    const existingQuote = db.prepare('SELECT * FROM quotes WHERE id = ?').get(id);
    
    if (!existingQuote) {
      return res.status(404).json({ error: 'Quote not found' });
    }
    
    // Delete the quote
    db.prepare('DELETE FROM quotes WHERE id = ?').run(id);
    
    res.json({ message: 'Quote deleted successfully' });
  } catch (error) {
    console.error('Error deleting quote:', error);
    res.status(500).json({ error: 'Failed to delete quote' });
  }
});

export default router;
