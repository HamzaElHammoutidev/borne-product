const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');
const { db, addAuditLog } = require('../database/db');
const jwt = require('jsonwebtoken');

// Middleware to verify JWT token
const verifyToken = (req, res, next) => {
  const authHeader = req.headers.authorization;
  
  if (!authHeader) {
    return res.status(401).json({ message: 'No token provided' });
  }
  
  const token = authHeader.split(' ')[1];
  
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key');
    req.user = decoded;
    next();
  } catch (error) {
    return res.status(401).json({ message: 'Invalid token' });
  }
};

// Get all clients (filtered by enterprise for non-superadmins)
router.get('/', verifyToken, (req, res) => {
  // Check if user is superadmin (can see all clients) or regular user/admin (can only see their enterprise's clients)
  const query = req.user.role === 'superadmin'
    ? 'SELECT * FROM clients'
    : 'SELECT * FROM clients WHERE enterpriseId = ?';
  
  const params = req.user.role === 'superadmin' ? [] : [req.user.enterpriseId];
  
  db.all(query, params, (err, rows) => {
    if (err) {
      console.error('Error fetching clients:', err);
      return res.status(500).json({ error: 'Error fetching clients' });
    }
    res.json(rows);
  });
});

// Get a specific client (with enterprise check)
router.get('/:id', verifyToken, (req, res) => {
  const { id } = req.params;
  
  // Build query based on user role
  const query = req.user.role === 'superadmin'
    ? 'SELECT * FROM clients WHERE id = ?'
    : 'SELECT * FROM clients WHERE id = ? AND enterpriseId = ?';
  
  const params = req.user.role === 'superadmin'
    ? [id]
    : [id, req.user.enterpriseId];
  
  db.get(query, params, (err, row) => {
    if (err) {
      console.error('Error fetching client:', err);
      return res.status(500).json({ error: 'Error fetching client' });
    }
    
    if (!row) {
      return res.status(404).json({ error: 'Client not found or access denied' });
    }
    
    res.json(row);
  });
});

// Add a new client (with enterprise association)
router.post('/', verifyToken, (req, res) => {
  const { name, ice, rc, address, email, phone } = req.body;
  
  if (!name) {
    return res.status(400).json({ error: 'Client name is required' });
  }
  
  // Always associate the client with the user's enterprise (except for superadmin who must specify)
  const enterpriseId = req.user.role === 'superadmin' 
    ? (req.body.enterpriseId || null) 
    : req.user.enterpriseId;
  
  // Superadmin must specify an enterprise for the client
  if (req.user.role === 'superadmin' && !enterpriseId) {
    return res.status(400).json({ error: 'Enterprise ID is required for super admin' });
  }
  
  const id = uuidv4();
  const createdAt = new Date().toISOString();
  
  db.run(
    'INSERT INTO clients (id, name, createdAt, ice, rc, address, email, phone, enterpriseId) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [id, name, createdAt, ice || '', rc || '', address || '', email || '', phone || '', enterpriseId],
    function(err) {
      if (err) {
        console.error('Error adding client:', err);
        return res.status(500).json({ error: 'Error adding client' });
      }
      
      // Log client creation
      addAuditLog(
        'CLIENT_CREATED',
        req.user.id,
        id,
        'CLIENT',
        { name, enterpriseId },
        req.ip
      );
      
      const newClient = {
        id,
        name,
        createdAt,
        ice: ice || '',
        rc: rc || '',
        address: address || '',
        email: email || '',
        phone: phone || '',
        enterpriseId
      };
      
      res.status(201).json(newClient);
    }
  );
});

// Update a client (with enterprise check)
router.put('/:id', verifyToken, (req, res) => {
  const { id } = req.params;
  const { name, ice, rc, address, email, phone } = req.body;
  
  if (!name) {
    return res.status(400).json({ error: 'Client name is required' });
  }
  
  // First check if the client exists and belongs to user's enterprise (for non-superadmins)
  const checkQuery = req.user.role === 'superadmin'
    ? 'SELECT * FROM clients WHERE id = ?'
    : 'SELECT * FROM clients WHERE id = ? AND enterpriseId = ?';
  
  const checkParams = req.user.role === 'superadmin'
    ? [id]
    : [id, req.user.enterpriseId];
  
  db.get(checkQuery, checkParams, (err, row) => {
    if (err) {
      console.error('Error fetching client for update:', err);
      return res.status(500).json({ error: 'Error updating client' });
    }
    
    if (!row) {
      return res.status(404).json({ error: 'Client not found or access denied' });
    }
    
    // For superadmins, allow changing the enterpriseId
    const enterpriseId = req.user.role === 'superadmin' && req.body.enterpriseId
      ? req.body.enterpriseId
      : row.enterpriseId;
    
    db.run(
      'UPDATE clients SET name = ?, ice = ?, rc = ?, address = ?, email = ?, phone = ?, enterpriseId = ? WHERE id = ?',
      [name, ice || '', rc || '', address || '', email || '', phone || '', enterpriseId, id],
      function(err) {
        if (err) {
          console.error('Error updating client:', err);
          return res.status(500).json({ error: 'Error updating client' });
        }
        
        // Log client update
        addAuditLog(
          'CLIENT_UPDATED',
          req.user.id,
          id,
          'CLIENT',
          { name, enterpriseId },
          req.ip
        );
        
        const updatedClient = {
          id,
          name,
          createdAt: row.createdAt,
          ice: ice || '',
          rc: rc || '',
          address: address || '',
          email: email || '',
          phone: phone || '',
          enterpriseId
        };
        
        res.json(updatedClient);
      }
    );
  });
});

// Delete a client (with enterprise check)
router.delete('/:id', verifyToken, (req, res) => {
  const { id } = req.params;
  
  // First check if the client exists and belongs to user's enterprise (for non-superadmins)
  const checkQuery = req.user.role === 'superadmin'
    ? 'SELECT * FROM clients WHERE id = ?'
    : 'SELECT * FROM clients WHERE id = ? AND enterpriseId = ?';
  
  const checkParams = req.user.role === 'superadmin'
    ? [id]
    : [id, req.user.enterpriseId];
  
  db.get(checkQuery, checkParams, (err, row) => {
    if (err) {
      console.error('Error fetching client for deletion:', err);
      return res.status(500).json({ error: 'Error deleting client' });
    }
    
    if (!row) {
      return res.status(404).json({ error: 'Client not found or access denied' });
    }
    
    db.run('DELETE FROM clients WHERE id = ?', [id], function(err) {
      if (err) {
        console.error('Error deleting client:', err);
        return res.status(500).json({ error: 'Error deleting client' });
      }
      
      // Log client deletion
      addAuditLog(
        'CLIENT_DELETED',
        req.user.id,
        id,
        'CLIENT',
        { name: row.name, enterpriseId: row.enterpriseId },
        req.ip
      );
      
      res.json({ message: 'Client deleted successfully' });
    });
  });
});

module.exports = router;
