
import express from 'express';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import Database from 'better-sqlite3';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Connect to the database
const dbPath = join(dirname(__dirname), 'database.sqlite');
const db = new Database(dbPath);

const router = express.Router();

// Get numbering settings for a user
router.get('/', (req, res) => {
  const { userId } = req.query;
  
  if (!userId) {
    return res.status(400).json({ error: 'User ID is required' });
  }
  
  try {
    const settings = db.prepare('SELECT * FROM numbering_settings WHERE user_id = ?').get(userId);
    
    if (!settings) {
      // If settings don't exist, create default ones
      const defaults = {
        user_id: userId,
        quote_prefix: 'DEV',
        invoice_prefix: 'FAC',
        next_quote_number: 1,
        next_invoice_number: 1
      };
      
      db.prepare(`
        INSERT INTO numbering_settings 
        (user_id, quote_prefix, invoice_prefix, next_quote_number, next_invoice_number) 
        VALUES (?, ?, ?, ?, ?)
      `).run(
        defaults.user_id,
        defaults.quote_prefix,
        defaults.invoice_prefix,
        defaults.next_quote_number,
        defaults.next_invoice_number
      );
      
      return res.json({ data: defaults });
    }
    
    res.json({ data: settings });
  } catch (error) {
    console.error('Error fetching numbering settings:', error);
    res.status(500).json({ error: 'Failed to fetch numbering settings' });
  }
});

// Update numbering settings
router.put('/', (req, res) => {
  const { user_id, quote_prefix, invoice_prefix, next_quote_number, next_invoice_number } = req.body;
  
  if (!user_id) {
    return res.status(400).json({ error: 'User ID is required' });
  }
  
  try {
    // Check if settings exist for this user
    const existingSettings = db.prepare('SELECT * FROM numbering_settings WHERE user_id = ?').get(user_id);
    
    if (!existingSettings) {
      // If settings don't exist, create them
      db.prepare(`
        INSERT INTO numbering_settings 
        (user_id, quote_prefix, invoice_prefix, next_quote_number, next_invoice_number) 
        VALUES (?, ?, ?, ?, ?)
      `).run(
        user_id,
        quote_prefix || 'DEV',
        invoice_prefix || 'FAC',
        next_quote_number || 1,
        next_invoice_number || 1
      );
    } else {
      // Update existing settings
      db.prepare(`
        UPDATE numbering_settings
        SET quote_prefix = ?, invoice_prefix = ?, next_quote_number = ?, next_invoice_number = ?
        WHERE user_id = ?
      `).run(
        quote_prefix !== undefined ? quote_prefix : existingSettings.quote_prefix,
        invoice_prefix !== undefined ? invoice_prefix : existingSettings.invoice_prefix,
        next_quote_number !== undefined ? next_quote_number : existingSettings.next_quote_number,
        next_invoice_number !== undefined ? next_invoice_number : existingSettings.next_invoice_number,
        user_id
      );
    }
    
    const updatedSettings = db.prepare('SELECT * FROM numbering_settings WHERE user_id = ?').get(user_id);
    
    res.json({ data: updatedSettings });
  } catch (error) {
    console.error('Error updating numbering settings:', error);
    res.status(500).json({ error: 'Failed to update numbering settings' });
  }
});

export default router;
