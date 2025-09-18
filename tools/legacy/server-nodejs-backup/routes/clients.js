const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');
const { db, addAuditLog } = require('../database/db');
const jwt = require('jsonwebtoken');

/**
 * Client routes using shared types
 * Note: In a JavaScript file, we can't directly use the TypeScript types at runtime,
 * but we can document with JSDoc to get type checking in editors that support it.
 */

/**
 * @typedef {import('@bizsecure/shared').Client} Client
 * @typedef {import('@bizsecure/shared').CreateClientInput} CreateClientInput
 * @typedef {import('@bizsecure/shared').UpdateClientInput} UpdateClientInput
 */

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

/**
 * Get all clients (filtered by enterprise for non-superadmins)
 * @returns {Client[]} Array of clients
 */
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

/**
 * Get a specific client (with enterprise check)
 * @param {string} req.params.id - Client ID
 * @returns {Client} Client details
 */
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

/**
 * Add a new client (with enterprise association)
 * @param {CreateClientInput} req.body - Client data
 * @returns {Client} Created client
 */
router.post('/', verifyToken, (req, res) => {
  const { name, ice, rc, address, email, phone, city, postalCode, country } = req.body;
  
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
    'INSERT INTO clients (id, name, createdAt, ice, rc, address, email, phone, city, postalCode, country, enterpriseId) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [id, name, createdAt, ice || '', rc || '', address || '', email || '', phone || '', city || '', postalCode || '', country || '', enterpriseId],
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
      
      /** @type {Client} */
      const newClient = {
        id,
        name,
        createdAt,
        ice: ice || '',
        rc: rc || '',
        address: address || '',
        email: email || '',
        phone: phone || '',
        city: city || '',
        postalCode: postalCode || '',
        country: country || '',
        enterpriseId
      };
      
      res.status(201).json(newClient);
    }
  );
});

/**
 * Update a client
 * @param {string} req.params.id - Client ID
 * @param {UpdateClientInput} req.body - Updated client data
 * @returns {Client} Updated client
 */
router.put('/:id', verifyToken, (req, res) => {
  const { id } = req.params;
  const { name, ice, rc, address, email, phone, city, postalCode, country } = req.body;
  
  // Check if the client exists and belongs to user's enterprise
  const query = req.user.role === 'superadmin'
    ? 'SELECT * FROM clients WHERE id = ?'
    : 'SELECT * FROM clients WHERE id = ? AND enterpriseId = ?';
  
  const params = req.user.role === 'superadmin'
    ? [id]
    : [id, req.user.enterpriseId];
  
  db.get(query, params, (err, client) => {
    if (err) {
      console.error('Error checking client:', err);
      return res.status(500).json({ error: 'Error checking client' });
    }
    
    if (!client) {
      return res.status(404).json({ error: 'Client not found or access denied' });
    }
    
    // Build update query dynamically based on provided fields
    const updateFields = [];
    const updateValues = [];
    
    if (name !== undefined) {
      updateFields.push('name = ?');
      updateValues.push(name);
    }
    
    if (ice !== undefined) {
      updateFields.push('ice = ?');
      updateValues.push(ice);
    }
    
    if (rc !== undefined) {
      updateFields.push('rc = ?');
      updateValues.push(rc);
    }
    
    if (address !== undefined) {
      updateFields.push('address = ?');
      updateValues.push(address);
    }
    
    if (email !== undefined) {
      updateFields.push('email = ?');
      updateValues.push(email);
    }
    
    if (phone !== undefined) {
      updateFields.push('phone = ?');
      updateValues.push(phone);
    }
    
    if (city !== undefined) {
      updateFields.push('city = ?');
      updateValues.push(city);
    }
    
    if (postalCode !== undefined) {
      updateFields.push('postalCode = ?');
      updateValues.push(postalCode);
    }
    
    if (country !== undefined) {
      updateFields.push('country = ?');
      updateValues.push(country);
    }
    
    // If no fields to update, return the client as is
    if (updateFields.length === 0) {
      return res.json(client);
    }
    
    // Add the ID to the update values for the WHERE clause
    updateValues.push(id);
    
    const updateQuery = `UPDATE clients SET ${updateFields.join(', ')} WHERE id = ?`;
    
    db.run(updateQuery, updateValues, function(err) {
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
        req.body,
        req.ip
      );
      
      // Get the updated client
      db.get('SELECT * FROM clients WHERE id = ?', [id], (err, updatedClient) => {
        if (err) {
          console.error('Error fetching updated client:', err);
          return res.status(500).json({ error: 'Error fetching updated client' });
        }
        
        res.json(updatedClient);
      });
    });
  });
});

/**
 * Delete a client
 * @param {string} req.params.id - Client ID
 * @returns {Object} Success message
 */
router.delete('/:id', verifyToken, (req, res) => {
  const { id } = req.params;
  
  // Check if the client exists and belongs to user's enterprise
  const query = req.user.role === 'superadmin'
    ? 'SELECT * FROM clients WHERE id = ?'
    : 'SELECT * FROM clients WHERE id = ? AND enterpriseId = ?';
  
  const params = req.user.role === 'superadmin'
    ? [id]
    : [id, req.user.enterpriseId];
  
  db.get(query, params, (err, client) => {
    if (err) {
      console.error('Error checking client:', err);
      return res.status(500).json({ error: 'Error checking client' });
    }
    
    if (!client) {
      return res.status(404).json({ error: 'Client not found or access denied' });
    }
    
    // Delete the client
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
        { id },
        req.ip
      );
      
      res.json({ message: 'Client deleted successfully' });
    });
  });
});

module.exports = router;
