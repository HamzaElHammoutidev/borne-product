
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

// Get business info for a user
router.get('/', (req, res) => {
  const { userId } = req.query;
  
  if (!userId) {
    return res.status(400).json({ error: 'User ID is required' });
  }
  
  try {
    const business = db.prepare('SELECT * FROM business WHERE user_id = ?').get(userId);
    
    if (!business) {
      return res.json({ data: null });
    }
    
    res.json({ data: business });
  } catch (error) {
    console.error('Error fetching business info:', error);
    res.status(500).json({ error: 'Failed to fetch business info' });
  }
});

// Create or update business info
router.post('/', (req, res) => {
  const { user_id, name, address, phone, email, website } = req.body;
  
  if (!user_id || !name) {
    return res.status(400).json({ error: 'User ID and business name are required' });
  }
  
  try {
    // Check if business info exists for this user
    const existingBusiness = db.prepare('SELECT * FROM business WHERE user_id = ?').get(user_id);
    
    if (!existingBusiness) {
      // Create new business info
      db.prepare(`
        INSERT INTO business (user_id, name, address, phone, email, website)
        VALUES (?, ?, ?, ?, ?, ?)
      `).run(
        user_id,
        name,
        address || null,
        phone || null,
        email || null,
        website || null
      );
    } else {
      // Update existing business info
      db.prepare(`
        UPDATE business
        SET name = ?, address = ?, phone = ?, email = ?, website = ?
        WHERE user_id = ?
      `).run(
        name,
        address !== undefined ? address : existingBusiness.address,
        phone !== undefined ? phone : existingBusiness.phone,
        email !== undefined ? email : existingBusiness.email,
        website !== undefined ? website : existingBusiness.website,
        user_id
      );
    }
    
    const updatedBusiness = db.prepare('SELECT * FROM business WHERE user_id = ?').get(user_id);
    
    res.json({ data: updatedBusiness });
  } catch (error) {
    console.error('Error updating business info:', error);
    res.status(500).json({ error: 'Failed to update business info' });
  }
});

export default router;
