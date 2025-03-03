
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

// Get all clients for a user
router.get('/', (req, res) => {
  const { userId } = req.query;
  
  if (!userId) {
    return res.status(400).json({ error: 'User ID is required' });
  }
  
  try {
    const clients = db.prepare('SELECT * FROM clients WHERE user_id = ?').all(userId);
    res.json({ data: clients });
  } catch (error) {
    console.error('Error fetching clients:', error);
    res.status(500).json({ error: 'Failed to fetch clients' });
  }
});

// Add a new client
router.post('/', (req, res) => {
  const { name, ice, rc, address, email, phone, user_id } = req.body;
  
  if (!name || !user_id) {
    return res.status(400).json({ error: 'Name and user_id are required' });
  }
  
  try {
    const clientId = generateId();
    const now = new Date().toISOString();
    
    db.prepare(`
      INSERT INTO clients (id, user_id, name, ice, rc, address, email, phone, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(clientId, user_id, name, ice || null, rc || null, address || null, email || null, phone || null, now);
    
    const newClient = db.prepare('SELECT * FROM clients WHERE id = ?').get(clientId);
    
    res.status(201).json({ data: newClient });
  } catch (error) {
    console.error('Error adding client:', error);
    res.status(500).json({ error: 'Failed to add client' });
  }
});

// Update a client
router.put('/:id', (req, res) => {
  const { id } = req.params;
  const { name, ice, rc, address, email, phone } = req.body;
  
  if (!id) {
    return res.status(400).json({ error: 'Client ID is required' });
  }
  
  try {
    // First check if client exists
    const existingClient = db.prepare('SELECT * FROM clients WHERE id = ?').get(id);
    
    if (!existingClient) {
      return res.status(404).json({ error: 'Client not found' });
    }
    
    // Update the client
    db.prepare(`
      UPDATE clients
      SET name = ?, ice = ?, rc = ?, address = ?, email = ?, phone = ?
      WHERE id = ?
    `).run(
      name || existingClient.name,
      ice !== undefined ? ice : existingClient.ice,
      rc !== undefined ? rc : existingClient.rc,
      address !== undefined ? address : existingClient.address,
      email !== undefined ? email : existingClient.email,
      phone !== undefined ? phone : existingClient.phone,
      id
    );
    
    const updatedClient = db.prepare('SELECT * FROM clients WHERE id = ?').get(id);
    
    res.json({ data: updatedClient });
  } catch (error) {
    console.error('Error updating client:', error);
    res.status(500).json({ error: 'Failed to update client' });
  }
});

export default router;
