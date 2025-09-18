const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');
const { db, addAuditLog } = require('../database/db');
const jwt = require('jsonwebtoken');

/**
 * Enterprise routes using shared types
 * Note: In a JavaScript file, we can't directly use the TypeScript types at runtime,
 * but we can document with JSDoc annotations.
 */

/**
 * @typedef {import('@bizsecure/shared').Enterprise} Enterprise
 * @typedef {import('@bizsecure/shared').CreateEnterpriseInput} CreateEnterpriseInput
 * @typedef {import('@bizsecure/shared').UpdateEnterpriseInput} UpdateEnterpriseInput
 * @typedef {import('@bizsecure/shared').User} User
 */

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

/**
 * Get all enterprises (superadmin only)
 * @returns {Enterprise[]} Array of enterprises
 */
router.get('/', verifyToken, checkRole(['superadmin']), (req, res) => {
  db.all('SELECT * FROM enterprises', (err, enterprises) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    
    res.json(enterprises);
  });
});

/**
 * Create enterprise (superadmin only)
 * @param {CreateEnterpriseInput} req.body - Enterprise data
 * @returns {Enterprise} Created enterprise
 */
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
      
      // Log enterprise creation
      if (req.user) {
        addAuditLog(
          'ENTERPRISE_CREATED',
          req.user.id,
          id,
          'ENTERPRISE',
          { name },
          req.ip
        );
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

/**
 * Get enterprise profile
 * @param {string} req.params.id - Enterprise ID
 * @returns {Enterprise} Enterprise details
 */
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

/**
 * Get users for an enterprise
 * @param {string} req.params.id - Enterprise ID
 * @returns {User[]} List of users belonging to the enterprise
 */
router.get('/:id/users', verifyToken, checkRole(['admin', 'superadmin']), (req, res) => {
  const { id: enterpriseId } = req.params;
  
  // Check if the admin is trying to access their own enterprise or if it's a superadmin
  if (req.user.role === 'admin' && req.user.enterpriseId !== enterpriseId) {
    return res.status(403).json({ message: 'Forbidden: You can only view users from your own enterprise' });
  }
  
  console.log(`Fetching users for enterprise ${enterpriseId}`);
  
  db.all('SELECT id, name, email, role, enterpriseId, createdAt FROM users WHERE enterpriseId = ?', [enterpriseId], (err, users) => {
    if (err) {
      console.error("Error fetching users for enterprise:", err);
      return res.status(500).json({ message: err.message });
    }
    
    console.log(`Found ${users.length} users for enterprise ${enterpriseId}`);
    res.json(users);
  });
});

/**
 * Create user for enterprise
 * @param {string} req.params.id - Enterprise ID
 * @param {Object} req.body - User data
 * @returns {User} Created user
 */
router.post('/:id/users', verifyToken, checkRole(['admin', 'superadmin']), async (req, res) => {
  const { id: enterpriseId } = req.params;
  const { name, email, password, role = 'user' } = req.body;
  
  // Check if admin can only create users for their own enterprise
  if (req.user.role === 'admin' && req.user.enterpriseId !== enterpriseId) {
    return res.status(403).json({ message: 'Forbidden: You can only create users for your own enterprise' });
  }
  
  // Check if enterprise exists
  db.get('SELECT * FROM enterprises WHERE id = ?', [enterpriseId], async (err, enterprise) => {
    if (err) {
      return res.status(500).json({ message: err.message });
    }
    
    if (!enterprise) {
      return res.status(404).json({ message: 'Enterprise not found' });
    }
    
    try {
      // Hash password
      const bcrypt = require('bcryptjs');
      const hashedPassword = await bcrypt.hash(password, 10);
      
      const id = uuidv4();
      const createdAt = new Date().toISOString();
      
      // Check if email already exists
      db.get('SELECT * FROM users WHERE email = ?', [email], (err, existingUser) => {
        if (err) {
          return res.status(500).json({ message: err.message });
        }
        
        if (existingUser) {
          return res.status(409).json({ message: 'Email already exists' });
        }
        
        // Determine the role - regular user by default
        const userRole = role || 'user';
        
        // Insert user
        db.run(
          'INSERT INTO users (id, name, email, password, role, enterpriseId, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?)',
          [id, name, email, hashedPassword, userRole, enterpriseId, createdAt],
          function(err) {
            if (err) {
              return res.status(500).json({ message: err.message });
            }
            
            // Log user creation
            addAuditLog(
              'USER_CREATED',
              req.user.id,
              id,
              'USER',
              { name, email, role: userRole, enterpriseId },
              req.ip
            );
            
            res.status(201).json({
              id,
              name,
              email,
              role: userRole,
              enterpriseId,
              createdAt
            });
          }
        );
      });
    } catch (error) {
      return res.status(500).json({ message: error.message });
    }
  });
});

/**
 * Update enterprise profile
 * @param {string} req.params.id - Enterprise ID
 * @param {UpdateEnterpriseInput} req.body - Updated enterprise data
 * @returns {Enterprise} Updated enterprise
 */
router.put('/:id', verifyToken, (req, res) => {
  const { id } = req.params;
  
  // Check permissions: superadmin can update any enterprise, admin can only update their own
  if (req.user.role !== 'superadmin' && req.user.enterpriseId !== id) {
    return res.status(403).json({ error: 'Forbidden: You can only update your own enterprise' });
  }
  
  const { name, address, phone, email, website, taxId, logo, ice, rc } = req.body;
  
  // Build dynamic update query based on provided fields
  const updateFields = [];
  const updateValues = [];
  
  if (name !== undefined) {
    updateFields.push('name = ?');
    updateValues.push(name);
  }
  
  if (address !== undefined) {
    updateFields.push('address = ?');
    updateValues.push(address);
  }
  
  if (phone !== undefined) {
    updateFields.push('phone = ?');
    updateValues.push(phone);
  }
  
  if (email !== undefined) {
    updateFields.push('email = ?');
    updateValues.push(email);
  }
  
  if (website !== undefined) {
    updateFields.push('website = ?');
    updateValues.push(website);
  }
  
  if (taxId !== undefined) {
    updateFields.push('taxId = ?');
    updateValues.push(taxId);
  }
  
  if (logo !== undefined) {
    updateFields.push('logo = ?');
    updateValues.push(logo);
  }
  
  if (ice !== undefined) {
    updateFields.push('ice = ?');
    updateValues.push(ice);
  }
  
  if (rc !== undefined) {
    updateFields.push('rc = ?');
    updateValues.push(rc);
  }
  
  // If no fields to update, return the enterprise as is
  if (updateFields.length === 0) {
    db.get('SELECT * FROM enterprises WHERE id = ?', [id], (err, enterprise) => {
      if (err) {
        return res.status(500).json({ error: err.message });
      }
      
      if (!enterprise) {
        return res.status(404).json({ error: 'Enterprise not found' });
      }
      
      res.json(enterprise);
    });
    return;
  }
  
  // Add the ID to the update values for the WHERE clause
  updateValues.push(id);
  
  const updateQuery = `UPDATE enterprises SET ${updateFields.join(', ')} WHERE id = ?`;
  
  db.run(updateQuery, updateValues, function(err) {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    
    // Log enterprise update
    if (req.user) {
      addAuditLog(
        'ENTERPRISE_UPDATED',
        req.user.id,
        id,
        'ENTERPRISE',
        req.body,
        req.ip
      );
    }
    
    // Get the updated enterprise
    db.get('SELECT * FROM enterprises WHERE id = ?', [id], (err, enterprise) => {
      if (err) {
        return res.status(500).json({ error: err.message });
      }
      
      if (!enterprise) {
        return res.status(404).json({ error: 'Enterprise not found' });
      }
      
      res.json(enterprise);
    });
  });
});

/**
 * Delete enterprise (superadmin only)
 * @param {string} req.params.id - Enterprise ID
 * @returns {Object} Success message
 */
router.delete('/:id', verifyToken, checkRole(['superadmin']), (req, res) => {
  const { id } = req.params;
  
  // Check if enterprise exists
  db.get('SELECT * FROM enterprises WHERE id = ?', [id], (err, enterprise) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    
    if (!enterprise) {
      return res.status(404).json({ error: 'Enterprise not found' });
    }
    
    // Delete enterprise
    db.run('DELETE FROM enterprises WHERE id = ?', [id], function(err) {
      if (err) {
        return res.status(500).json({ error: err.message });
      }
      
      // Log enterprise deletion
      addAuditLog(
        'ENTERPRISE_DELETED',
        req.user.id,
        id,
        'ENTERPRISE',
        { id, name: enterprise.name },
        req.ip
      );
      
      res.json({ message: 'Enterprise deleted successfully' });
    });
  });
});

module.exports = router;
