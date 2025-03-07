const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');
const { db } = require('../database/db');
const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';

// Middleware to verify JWT token
const verifyToken = (req, res, next) => {
  const authHeader = req.headers.authorization;
  
  if (!authHeader) {
    return res.status(401).json({ message: 'No token provided' });
  }
  
  const token = authHeader.split(' ')[1];
  
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch (error) {
    return res.status(401).json({ message: 'Invalid token' });
  }
};

// Middleware to check user role
const checkRole = (roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ message: 'Unauthorized' });
    }
    
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ message: 'Forbidden: Insufficient permissions' });
    }
    
    next();
  };
};

// Get all enterprises (superadmin only)
router.get('/', verifyToken, checkRole(['superadmin']), (req, res) => {
  db.all('SELECT * FROM enterprises', (err, enterprises) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    
    res.json(enterprises);
  });
});

// Create enterprise (superadmin only)
router.post('/', verifyToken, checkRole(['superadmin']), (req, res) => {
  const { name, address, phone, email, website, taxId, logo, ice, rc } = req.body;
  
  if (!name) {
    return res.status(400).json({ error: 'Enterprise name is required' });
  }
  
  const id = uuidv4();
  const createdAt = new Date().toISOString();
  
  db.run(
    'INSERT INTO enterprises (id, name, address, phone, email, website, taxId, logo, ice, rc, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [id, name, address || null, phone || null, email || null, website || null, taxId || null, logo || null, ice || null, rc || null, createdAt],
    function(err) {
      if (err) {
        return res.status(500).json({ error: err.message });
      }
      
      // Get the created enterprise
      db.get('SELECT * FROM enterprises WHERE id = ?', [id], (err, enterprise) => {
        if (err) {
          return res.status(500).json({ error: err.message });
        }
        
        res.status(201).json(enterprise);
      });
    }
  );
});

// Get enterprise profile
router.get('/:id', verifyToken, (req, res) => {
  // Check permissions: superadmin can access any enterprise, admin/user can only access their own
  if (req.user.role !== 'superadmin' && req.user.enterpriseId !== req.params.id) {
    return res.status(403).json({ error: 'Forbidden: You can only access your own enterprise' });
  }
  
  db.get('SELECT * FROM enterprises WHERE id = ?', [req.params.id], (err, enterprise) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    
    if (!enterprise) {
      return res.status(404).json({ error: 'Enterprise not found' });
    }
    
    res.json(enterprise);
  });
});

// Update enterprise profile
router.put('/:id', verifyToken, (req, res) => {
  // Check permissions: superadmin can update any enterprise, admin can only update their own
  if (req.user.role !== 'superadmin' && (req.user.role !== 'admin' || req.user.enterpriseId !== req.params.id)) {
    return res.status(403).json({ error: 'Forbidden: You can only update your own enterprise' });
  }
  
  const { name, address, phone, email, website, taxId, logo, ice, rc } = req.body;
  
  if (!name && !address && !phone && !email && !website && !taxId && !logo && !ice && !rc) {
    return res.status(400).json({ error: 'At least one field is required' });
  }
  
  let query = 'UPDATE enterprises SET ';
  const params = [];
  const updates = [];
  
  if (name) {
    updates.push('name = ?');
    params.push(name);
  }
  
  if (address !== undefined) {
    updates.push('address = ?');
    params.push(address);
  }
  
  if (phone !== undefined) {
    updates.push('phone = ?');
    params.push(phone);
  }
  
  if (email !== undefined) {
    updates.push('email = ?');
    params.push(email);
  }
  
  if (website !== undefined) {
    updates.push('website = ?');
    params.push(website);
  }
  
  if (taxId !== undefined) {
    updates.push('taxId = ?');
    params.push(taxId);
  }
  
  if (logo !== undefined) {
    updates.push('logo = ?');
    params.push(logo);
  }
  
  if (ice !== undefined) {
    updates.push('ice = ?');
    params.push(ice);
  }
  
  if (rc !== undefined) {
    updates.push('rc = ?');
    params.push(rc);
  }
  
  query += updates.join(', ') + ' WHERE id = ?';
  params.push(req.params.id);
  
  db.run(query, params, function(err) {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    
    if (this.changes === 0) {
      return res.status(404).json({ error: 'Enterprise not found' });
    }
    
    // Get the updated enterprise
    db.get('SELECT * FROM enterprises WHERE id = ?', [req.params.id], (err, enterprise) => {
      if (err) {
        return res.status(500).json({ error: err.message });
      }
      
      res.json(enterprise);
    });
  });
});

// Delete enterprise (superadmin only)
router.delete('/:id', verifyToken, checkRole(['superadmin']), (req, res) => {
  const { id } = req.params;
  
  // Check if enterprise has associated users
  db.get('SELECT COUNT(*) as userCount FROM users WHERE enterpriseId = ?', [id], (err, result) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    
    if (result.userCount > 0) {
      return res.status(400).json({ error: 'Cannot delete enterprise with associated users. Delete users first.' });
    }
    
    // Delete enterprise
    db.run('DELETE FROM enterprises WHERE id = ?', [id], function(err) {
      if (err) {
        return res.status(500).json({ error: err.message });
      }
      
      if (this.changes === 0) {
        return res.status(404).json({ error: 'Enterprise not found' });
      }
      
      res.status(204).send();
    });
  });
});

module.exports = router;
