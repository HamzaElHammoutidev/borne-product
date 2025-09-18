const express = require('express');
const router = express.Router();
const { db, addAuditLog } = require('../database/db');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');

/**
 * User routes using shared types
 * Note: In a JavaScript file, we can't directly use the TypeScript types at runtime,
 * but we can document with JSDoc to get type checking in editors that support it.
 */

/**
 * @typedef {import('@bizsecure/shared').User} User
 * @typedef {import('@bizsecure/shared').UpdateUserInput} UpdateUserInput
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

/**
 * Get all users (superadmin only)
 * @returns {User[]} List of all users
 */
router.get('/', verifyToken, (req, res) => {
  // Only superadmin can access all users
  if (req.user.role !== 'superadmin') {
    return res.status(403).json({ error: 'Forbidden: Only superadmins can access all users' });
  }
  
  // For superadmin, return all users
  db.all('SELECT id, name, email, role, enterpriseId, createdAt FROM users', [], (err, users) => {
    if (err) {
      console.error('Error fetching all users:', err);
      return res.status(500).json({ error: err.message });
    }
    
    res.json(users);
  });
});

/**
 * Get user profile
 * @param {string} req.params.id - User ID
 * @returns {User} User details
 */
router.get('/:id', verifyToken, (req, res) => {
  // Users can only access their own profile unless they're an admin/superadmin
  if (req.user.id !== req.params.id && req.user.role !== 'admin' && req.user.role !== 'superadmin') {
    return res.status(403).json({ error: 'Forbidden: You can only access your own profile' });
  }
  
  // If admin, they can only view users in their enterprise
  if (req.user.role === 'admin') {
    db.get('SELECT enterpriseId FROM users WHERE id = ?', [req.params.id], (err, targetUser) => {
      if (err) {
        return res.status(500).json({ error: err.message });
      }
      
      if (!targetUser || targetUser.enterpriseId !== req.user.enterpriseId) {
        return res.status(403).json({ error: 'Forbidden: You can only access users in your enterprise' });
      }
      
      fetchUserProfile();
    });
  } else {
    fetchUserProfile();
  }
  
  function fetchUserProfile() {
    db.get('SELECT id, name, email, role, enterpriseId, createdAt FROM users WHERE id = ?', [req.params.id], (err, user) => {
      if (err) {
        return res.status(500).json({ error: err.message });
      }
      
      if (!user) {
        return res.status(404).json({ error: 'User not found' });
      }
      
      res.json(user);
    });
  }
});

/**
 * Update user profile
 * @param {string} req.params.id - User ID
 * @param {UpdateUserInput} req.body - Updated user data
 * @returns {User} Updated user
 */
router.put('/:id', verifyToken, async (req, res) => {
  // Users can only update their own profile unless they're an admin/superadmin
  if (req.user.id !== req.params.id && req.user.role !== 'admin' && req.user.role !== 'superadmin') {
    return res.status(403).json({ error: 'Forbidden: You can only update your own profile' });
  }
  
  // If admin, they can only update users in their enterprise
  if (req.user.role === 'admin') {
    db.get('SELECT enterpriseId FROM users WHERE id = ?', [req.params.id], (err, targetUser) => {
      if (err) {
        return res.status(500).json({ error: err.message });
      }
      
      if (!targetUser || targetUser.enterpriseId !== req.user.enterpriseId) {
        return res.status(403).json({ error: 'Forbidden: You can only update users in your enterprise' });
      }
      
      updateUserProfile();
    });
  } else {
    updateUserProfile();
  }
  
  async function updateUserProfile() {
    const { name, email, password } = req.body;
    
    // Build update query dynamically based on provided fields
    const updateFields = [];
    const updateValues = [];
    
    if (name !== undefined) {
      updateFields.push('name = ?');
      updateValues.push(name);
    }
    
    if (email !== undefined) {
      updateFields.push('email = ?');
      updateValues.push(email);
    }
    
    if (password !== undefined) {
      try {
        const hashedPassword = await bcrypt.hash(password, 10);
        updateFields.push('password = ?');
        updateValues.push(hashedPassword);
      } catch (error) {
        return res.status(500).json({ error: 'Error hashing password' });
      }
    }
    
    // If no fields to update, return the user as is
    if (updateFields.length === 0) {
      db.get('SELECT id, name, email, role, enterpriseId, createdAt FROM users WHERE id = ?', [req.params.id], (err, user) => {
        if (err) {
          return res.status(500).json({ error: err.message });
        }
        
        if (!user) {
          return res.status(404).json({ error: 'User not found' });
        }
        
        res.json(user);
      });
      return;
    }
    
    // Add the ID to the update values for the WHERE clause
    updateValues.push(req.params.id);
    
    const updateQuery = `UPDATE users SET ${updateFields.join(', ')} WHERE id = ?`;
    
    db.run(updateQuery, updateValues, function(err) {
      if (err) {
        return res.status(500).json({ error: err.message });
      }
      
      // Log user update
      addAuditLog(
        'USER_UPDATED',
        req.user.id,
        req.params.id,
        'USER',
        req.body,
        req.ip
      );
      
      // Get the updated user
      db.get('SELECT id, name, email, role, enterpriseId, createdAt FROM users WHERE id = ?', [req.params.id], (err, user) => {
        if (err) {
          return res.status(500).json({ error: err.message });
        }
        
        if (!user) {
          return res.status(404).json({ error: 'User not found' });
        }
        
        res.json(user);
      });
    });
  }
});

/**
 * Delete user
 * @param {string} req.params.id - User ID
 * @returns {Object} Success message
 */
router.delete('/:id', verifyToken, (req, res) => {
  // Only admin and superadmin can delete users
  if (req.user.role !== 'admin' && req.user.role !== 'superadmin') {
    return res.status(403).json({ error: 'Forbidden: Only admins can delete users' });
  }
  
  // Check if user exists and admin has permission to delete
  const query = req.user.role === 'superadmin'
    ? 'SELECT * FROM users WHERE id = ?'
    : 'SELECT * FROM users WHERE id = ? AND enterpriseId = ?';
  
  const params = req.user.role === 'superadmin'
    ? [req.params.id]
    : [req.params.id, req.user.enterpriseId];
  
  db.get(query, params, (err, user) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    
    if (!user) {
      return res.status(404).json({ error: 'User not found or access denied' });
    }
    
    // Can't delete yourself
    if (req.user.id === req.params.id) {
      return res.status(400).json({ error: 'You cannot delete your own account' });
    }
    
    // Delete the user
    db.run('DELETE FROM users WHERE id = ?', [req.params.id], function(err) {
      if (err) {
        return res.status(500).json({ error: err.message });
      }
      
      // Log user deletion
      addAuditLog(
        'USER_DELETED',
        req.user.id,
        req.params.id,
        'USER',
        { id: req.params.id, name: user.name },
        req.ip
      );
      
      res.json({ message: 'User deleted successfully' });
    });
  });
});

/**
 * Update a user's enterprise (superadmin only)
 * @param {string} req.params.id - User ID
 * @param {Object} req.body - Request body containing enterpriseId
 * @param {string} req.body.enterpriseId - Enterprise ID to assign to user
 * @returns {User} Updated user
 */
router.put('/:id/enterprise', verifyToken, async (req, res) => {
  // Only superadmin can change a user's enterprise
  if (req.user.role !== 'superadmin') {
    return res.status(403).json({ error: 'Forbidden: Only superadmins can change a user\'s enterprise' });
  }
  
  const { id } = req.params;
  const { enterpriseId } = req.body;
  
  if (!enterpriseId) {
    return res.status(400).json({ error: 'Enterprise ID is required' });
  }
  
  // Check if the user exists
  db.get('SELECT * FROM users WHERE id = ?', [id], (err, user) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    // Check if the enterprise exists
    db.get('SELECT * FROM enterprises WHERE id = ?', [enterpriseId], (err, enterprise) => {
      if (err) {
        return res.status(500).json({ error: err.message });
      }
      
      if (!enterprise) {
        return res.status(404).json({ error: 'Enterprise not found' });
      }
      
      // Update the user's enterprise
      db.run('UPDATE users SET enterpriseId = ? WHERE id = ?', [enterpriseId, id], function(err) {
        if (err) {
          return res.status(500).json({ error: err.message });
        }
        
        // Log user update
        addAuditLog(
          'USER_ENTERPRISE_UPDATED',
          req.user.id,
          id,
          'USER',
          { enterpriseId, previousEnterpriseId: user.enterpriseId },
          req.ip
        );
        
        // Get the updated user
        db.get('SELECT id, name, email, role, enterpriseId, createdAt FROM users WHERE id = ?', [id], (err, updatedUser) => {
          if (err) {
            return res.status(500).json({ error: err.message });
          }
          
          res.json(updatedUser);
        });
      });
    });
  });
});

module.exports = router;
