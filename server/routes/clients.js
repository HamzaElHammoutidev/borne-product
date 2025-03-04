
const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');
const { db } = require('../database/db');

// Get all clients
router.get('/', (req, res) => {
  db.all('SELECT * FROM clients', [], (err, rows) => {
    if (err) {
      console.error('Error fetching clients:', err);
      return res.status(500).json({ error: 'Error fetching clients' });
    }
    res.json(rows);
  });
});

// Get a specific client
router.get('/:id', (req, res) => {
  const { id } = req.params;
  
  db.get('SELECT * FROM clients WHERE id = ?', [id], (err, row) => {
    if (err) {
      console.error('Error fetching client:', err);
      return res.status(500).json({ error: 'Error fetching client' });
    }
    
    if (!row) {
      return res.status(404).json({ error: 'Client not found' });
    }
    
    res.json(row);
  });
});

// Add a new client
router.post('/', (req, res) => {
  const { name, ice, rc, address, email, phone } = req.body;
  
  if (!name) {
    return res.status(400).json({ error: 'Client name is required' });
  }
  
  const id = uuidv4();
  const createdAt = new Date().toISOString();
  
  db.run(
    'INSERT INTO clients (id, name, createdAt, ice, rc, address, email, phone) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    [id, name, createdAt, ice || '', rc || '', address || '', email || '', phone || ''],
    function(err) {
      if (err) {
        console.error('Error adding client:', err);
        return res.status(500).json({ error: 'Error adding client' });
      }
      
      const newClient = {
        id,
        name,
        createdAt,
        ice: ice || '',
        rc: rc || '',
        address: address || '',
        email: email || '',
        phone: phone || ''
      };
      
      res.status(201).json(newClient);
    }
  );
});

// Update a client
router.put('/:id', (req, res) => {
  const { id } = req.params;
  const { name, ice, rc, address, email, phone } = req.body;
  
  if (!name) {
    return res.status(400).json({ error: 'Client name is required' });
  }
  
  db.get('SELECT * FROM clients WHERE id = ?', [id], (err, row) => {
    if (err) {
      console.error('Error fetching client for update:', err);
      return res.status(500).json({ error: 'Error updating client' });
    }
    
    if (!row) {
      return res.status(404).json({ error: 'Client not found' });
    }
    
    db.run(
      'UPDATE clients SET name = ?, ice = ?, rc = ?, address = ?, email = ?, phone = ? WHERE id = ?',
      [name, ice || '', rc || '', address || '', email || '', phone || '', id],
      function(err) {
        if (err) {
          console.error('Error updating client:', err);
          return res.status(500).json({ error: 'Error updating client' });
        }
        
        const updatedClient = {
          id,
          name,
          createdAt: row.createdAt,
          ice: ice || '',
          rc: rc || '',
          address: address || '',
          email: email || '',
          phone: phone || ''
        };
        
        res.json(updatedClient);
      }
    );
  });
});

module.exports = router;
