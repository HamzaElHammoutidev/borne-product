const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');
const { db } = require('../database/db');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';
const TOKEN_EXPIRY = '24h';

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

// Login
router.post('/login', (req, res) => {
  const { email, password } = req.body;
  
  if (!email || !password) {
    return res.status(400).json({ message: 'Email and password are required' });
  }
  
  db.get(
    'SELECT id, name, email, password, enterpriseId, role FROM users WHERE email = ?',
    [email],
    async (err, user) => {
      if (err) {
        return res.status(500).json({ message: err.message });
      }
      
      if (!user) {
        return res.status(401).json({ message: 'Invalid credentials' });
      }
      
      // Compare password
      const isPasswordValid = await bcrypt.compare(password, user.password);
      
      if (!isPasswordValid) {
        return res.status(401).json({ message: 'Invalid credentials' });
      }
      
      // Generate JWT token
      const token = jwt.sign(
        { id: user.id, email: user.email, role: user.role }, 
        JWT_SECRET, 
        { expiresIn: TOKEN_EXPIRY }
      );
      
      res.json({
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          enterpriseId: user.enterpriseId,
          role: user.role
        },
        token
      });
    }
  );
});

// Register user
router.post('/register', async (req, res) => {
  const { name, email, password, enterpriseId } = req.body;
  
  if (!name || !email || !password) {
    return res.status(400).json({ message: 'Name, email, and password are required' });
  }
  
  try {
    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);
    
    const id = uuidv4();
    const createdAt = new Date().toISOString();
    // Default role is 'user' if not specified
    const userRole = 'user';
    
    // Check if user already exists
    db.get('SELECT id FROM users WHERE email = ?', [email], (err, existingUser) => {
      if (err) {
        return res.status(500).json({ message: err.message });
      }
      
      if (existingUser) {
        return res.status(409).json({ message: 'Email already exists' });
      }
      
      // Insert new user
      const query = enterpriseId
        ? 'INSERT INTO users (id, name, email, password, createdAt, role, enterpriseId) VALUES (?, ?, ?, ?, ?, ?, ?)'
        : 'INSERT INTO users (id, name, email, password, createdAt, role) VALUES (?, ?, ?, ?, ?, ?)';
      
      const params = enterpriseId
        ? [id, name, email, hashedPassword, createdAt, userRole, enterpriseId]
        : [id, name, email, hashedPassword, createdAt, userRole];
      
      db.run(query, params, function(err) {
        if (err) {
          return res.status(500).json({ message: err.message });
        }
        
        res.status(201).json({
          user: {
            id,
            name,
            email,
            role: userRole,
            enterpriseId: enterpriseId || null
          },
          token: jwt.sign({ id, email, role: userRole }, JWT_SECRET, { expiresIn: TOKEN_EXPIRY })
        });
      });
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Register enterprise
router.post('/enterprises', (req, res) => {
  const { name, address, phone, email, ice, rc } = req.body;
  
  if (!name) {
    return res.status(400).json({ message: 'Enterprise name is required' });
  }
  
  const id = uuidv4();
  const createdAt = new Date().toISOString();
  
  db.run(
    'INSERT INTO enterprises (id, name, address, phone, email, ice, rc, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    [id, name, address || null, phone || null, email || null, ice || null, rc || null, createdAt],
    function(err) {
      if (err) {
        return res.status(500).json({ message: err.message });
      }
      
      res.status(201).json({
        enterpriseId: id
      });
    }
  );
});

// Forgot password
router.post('/forgot-password', (req, res) => {
  const { email } = req.body;
  
  if (!email) {
    return res.status(400).json({ message: 'Email is required' });
  }
  
  // In a real application, you would:
  // 1. Check if the email exists in your database
  // 2. Generate a password reset token
  // 3. Store the token in your database with an expiry time
  // 4. Send an email with a link containing the token
  
  // For this example, we'll just return a success message
  res.json({ message: 'If your email exists in our system, you will receive a password reset link shortly.' });
});

// Reset password
router.post('/reset-password', async (req, res) => {
  const { token, password } = req.body;
  
  if (!token || !password) {
    return res.status(400).json({ message: 'Token and password are required' });
  }
  
  // In a real application, you would:
  // 1. Verify the token from the database
  // 2. Check if the token is expired
  // 3. Update the user's password
  // 4. Remove the token from the database
  
  // For this example, we'll just return a success message
  res.json({ message: 'Password has been reset successfully.' });
});

// Get current user
router.get('/me', verifyToken, (req, res) => {
  db.get(
    'SELECT id, name, email, enterpriseId, role FROM users WHERE id = ?',
    [req.user.id],
    (err, user) => {
      if (err) {
        return res.status(500).json({ message: err.message });
      }
      
      if (!user) {
        return res.status(404).json({ message: 'User not found' });
      }
      
      res.json(user);
    }
  );
});

// Create admin user (super admin only)
router.post('/create-admin', verifyToken, checkRole(['superadmin']), async (req, res) => {
  const { name, email, password, role } = req.body;
  
  if (!name || !email || !password || !role) {
    return res.status(400).json({ message: 'Name, email, password, and role are required' });
  }
  
  if (!['admin', 'user'].includes(role)) {
    return res.status(400).json({ message: 'Invalid role' });
  }
  
  try {
    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);
    
    const id = uuidv4();
    const createdAt = new Date().toISOString();
    
    // Check if user already exists
    db.get('SELECT id FROM users WHERE email = ?', [email], (err, existingUser) => {
      if (err) {
        return res.status(500).json({ message: err.message });
      }
      
      if (existingUser) {
        return res.status(409).json({ message: 'Email already exists' });
      }
      
      // Insert new admin user
      db.run(
        'INSERT INTO users (id, name, email, password, createdAt, role) VALUES (?, ?, ?, ?, ?, ?)',
        [id, name, email, hashedPassword, createdAt, role],
        function(err) {
          if (err) {
            return res.status(500).json({ message: err.message });
          }
          
          res.status(201).json({
            user: {
              id,
              name,
              email,
              role
            }
          });
        }
      );
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get all users (only accessible by admins and super admins)
router.get('/users', verifyToken, checkRole(['admin', 'superadmin']), (req, res) => {
  // For superadmin, get all users
  // For admin, get only users from their enterprise
  const query = req.user.role === 'superadmin' 
    ? 'SELECT id, name, email, enterpriseId, role, createdAt FROM users'
    : 'SELECT id, name, email, enterpriseId, role, createdAt FROM users WHERE enterpriseId = ?';
  
  const params = req.user.role === 'superadmin' ? [] : [req.user.enterpriseId];
  
  db.all(query, params, (err, users) => {
    if (err) {
      return res.status(500).json({ message: err.message });
    }
    
    res.json(users);
  });
});

// Get users by enterprise (admin only)
router.get('/enterprises/:enterpriseId/users', verifyToken, checkRole(['admin', 'superadmin']), (req, res) => {
  const { enterpriseId } = req.params;
  
  // Check if admin is requesting users from their own enterprise
  if (req.user.role === 'admin' && req.user.enterpriseId !== enterpriseId) {
    return res.status(403).json({ message: 'Forbidden: You can only view users from your own enterprise' });
  }
  
  db.all(
    'SELECT id, name, email, enterpriseId, role, createdAt FROM users WHERE enterpriseId = ?',
    [enterpriseId],
    (err, users) => {
      if (err) {
        return res.status(500).json({ message: err.message });
      }
      
      res.json(users);
    }
  );
});

// Create user (admin and superadmin)
router.post('/users', verifyToken, checkRole(['admin', 'superadmin']), async (req, res) => {
  const { name, email, password, role, enterpriseId } = req.body;
  
  if (!name || !email || !password) {
    return res.status(400).json({ message: 'Name, email, and password are required' });
  }
  
  // Validate role
  const validRoles = req.user.role === 'superadmin' ? ['admin', 'user', 'superadmin'] : ['user'];
  if (role && !validRoles.includes(role)) {
    return res.status(400).json({ message: `Invalid role. You can only create: ${validRoles.join(', ')}` });
  }
  
  // Determine enterprise ID
  let targetEnterpriseId = enterpriseId;
  
  // If admin, can only create users for their own enterprise
  if (req.user.role === 'admin') {
    if (enterpriseId && enterpriseId !== req.user.enterpriseId) {
      return res.status(403).json({ message: 'Forbidden: You can only create users for your own enterprise' });
    }
    targetEnterpriseId = req.user.enterpriseId;
  }
  
  try {
    // Check if user limit reached for enterprise admins
    if (req.user.role === 'admin' && role === 'user') {
      db.get(
        'SELECT COUNT(*) as userCount FROM users WHERE enterpriseId = ? AND role = "user"',
        [req.user.enterpriseId],
        async (err, result) => {
          if (err) {
            return res.status(500).json({ message: err.message });
          }
          
          if (result.userCount >= 3) {
            return res.status(403).json({ message: 'User limit reached: Enterprise admins can create up to 3 users' });
          }
          
          // Continue with user creation
          createUser();
        }
      );
    } else {
      // No limit for superadmins
      createUser();
    }
    
    async function createUser() {
      // Hash password
      const hashedPassword = await bcrypt.hash(password, 10);
      
      const id = uuidv4();
      const createdAt = new Date().toISOString();
      const userRole = role || 'user';
      
      // Check if user already exists
      db.get('SELECT id FROM users WHERE email = ?', [email], (err, existingUser) => {
        if (err) {
          return res.status(500).json({ message: err.message });
        }
        
        if (existingUser) {
          return res.status(409).json({ message: 'Email already exists' });
        }
        
        // Insert new user
        const query = targetEnterpriseId
          ? 'INSERT INTO users (id, name, email, password, createdAt, role, enterpriseId) VALUES (?, ?, ?, ?, ?, ?, ?)'
          : 'INSERT INTO users (id, name, email, password, createdAt, role) VALUES (?, ?, ?, ?, ?, ?)';
        
        const params = targetEnterpriseId
          ? [id, name, email, hashedPassword, createdAt, userRole, targetEnterpriseId]
          : [id, name, email, hashedPassword, createdAt, userRole];
        
        db.run(query, params, function(err) {
          if (err) {
            return res.status(500).json({ message: err.message });
          }
          
          res.status(201).json({
            id,
            name,
            email,
            role: userRole,
            enterpriseId: targetEnterpriseId || null,
            createdAt
          });
        });
      });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Create user for enterprise (enterprise admin only)
router.post('/enterprises/:enterpriseId/users', verifyToken, checkRole(['admin', 'superadmin']), async (req, res) => {
  const { enterpriseId } = req.params;
  const { name, email, password, role } = req.body;
  
  if (!name || !email || !password) {
    return res.status(400).json({ message: 'Name, email, and password are required' });
  }
  
  // Check if admin is creating users for their own enterprise
  if (req.user.role === 'admin' && req.user.enterpriseId !== enterpriseId) {
    return res.status(403).json({ message: 'Forbidden: You can only create users for your own enterprise' });
  }
  
  // Validate role - enterprise admins can only create regular users
  const userRole = req.user.role === 'admin' ? 'user' : (role || 'user');
  if (req.user.role === 'admin' && role && role !== 'user') {
    return res.status(403).json({ message: 'Forbidden: Enterprise admins can only create regular users' });
  }
  
  try {
    // Check if user limit reached for enterprise admins
    if (req.user.role === 'admin') {
      db.get(
        'SELECT COUNT(*) as userCount FROM users WHERE enterpriseId = ? AND role = "user"',
        [enterpriseId],
        async (err, result) => {
          if (err) {
            return res.status(500).json({ message: err.message });
          }
          
          if (result.userCount >= 3) {
            return res.status(403).json({ message: 'User limit reached: Enterprise admins can create up to 3 users' });
          }
          
          // Continue with user creation
          createUser();
        }
      );
    } else {
      // No limit for superadmins
      createUser();
    }
    
    async function createUser() {
      // Hash password
      const hashedPassword = await bcrypt.hash(password, 10);
      
      const id = uuidv4();
      const createdAt = new Date().toISOString();
      
      // Check if user already exists
      db.get('SELECT id FROM users WHERE email = ?', [email], (err, existingUser) => {
        if (err) {
          return res.status(500).json({ message: err.message });
        }
        
        if (existingUser) {
          return res.status(409).json({ message: 'Email already exists' });
        }
        
        // Insert new user
        db.run(
          'INSERT INTO users (id, name, email, password, createdAt, role, enterpriseId) VALUES (?, ?, ?, ?, ?, ?, ?)',
          [id, name, email, hashedPassword, createdAt, userRole, enterpriseId],
          function(err) {
            if (err) {
              return res.status(500).json({ message: err.message });
            }
            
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
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Update user (admin and superadmin)
router.put('/users/:userId', verifyToken, checkRole(['admin', 'superadmin']), async (req, res) => {
  const { userId } = req.params;
  const { name, email, password, role, enterpriseId } = req.body;
  
  if (!name && !email && !password && !role && !enterpriseId) {
    return res.status(400).json({ message: 'At least one field is required' });
  }
  
  // Get the user to update
  db.get(
    'SELECT id, enterpriseId, role FROM users WHERE id = ?',
    [userId],
    async (err, user) => {
      if (err) {
        return res.status(500).json({ message: err.message });
      }
      
      if (!user) {
        return res.status(404).json({ message: 'User not found' });
      }
      
      // Check permissions
      if (req.user.role === 'admin') {
        // Enterprise admins can only update users from their enterprise
        if (user.enterpriseId !== req.user.enterpriseId) {
          return res.status(403).json({ message: 'Forbidden: You can only update users from your own enterprise' });
        }
        
        // Enterprise admins cannot change user roles to admin or superadmin
        if (role && role !== 'user') {
          return res.status(403).json({ message: 'Forbidden: Enterprise admins cannot change user roles to admin or superadmin' });
        }
        
        // Enterprise admins cannot change the enterprise of a user
        if (enterpriseId && enterpriseId !== req.user.enterpriseId) {
          return res.status(403).json({ message: 'Forbidden: Enterprise admins cannot change the enterprise of a user' });
        }
      }
      
      // Superadmins cannot downgrade other superadmins
      if (req.user.role === 'superadmin' && user.role === 'superadmin' && role && role !== 'superadmin' && userId !== req.user.id) {
        return res.status(403).json({ message: 'Forbidden: Superadmins cannot downgrade other superadmins' });
      }
      
      // Build update query
      let query = 'UPDATE users SET ';
      const params = [];
      const updates = [];
      
      if (name) {
        updates.push('name = ?');
        params.push(name);
      }
      
      if (email) {
        updates.push('email = ?');
        params.push(email);
      }
      
      if (password) {
        updates.push('password = ?');
        const hashedPassword = await bcrypt.hash(password, 10);
        params.push(hashedPassword);
      }
      
      if (role) {
        updates.push('role = ?');
        params.push(role);
      }
      
      if (enterpriseId) {
        updates.push('enterpriseId = ?');
        params.push(enterpriseId);
      }
      
      query += updates.join(', ') + ' WHERE id = ?';
      params.push(userId);
      
      // Execute update
      db.run(query, params, function(err) {
        if (err) {
          return res.status(500).json({ message: err.message });
        }
        
        // Get updated user
        db.get(
          'SELECT id, name, email, enterpriseId, role, createdAt FROM users WHERE id = ?',
          [userId],
          (err, updatedUser) => {
            if (err) {
              return res.status(500).json({ message: err.message });
            }
            
            res.json(updatedUser);
          }
        );
      });
    }
  );
});

// Delete user (admin and superadmin)
router.delete('/users/:userId', verifyToken, checkRole(['admin', 'superadmin']), (req, res) => {
  const { userId } = req.params;
  
  // Get the user to delete
  db.get(
    'SELECT id, enterpriseId, role FROM users WHERE id = ?',
    [userId],
    (err, user) => {
      if (err) {
        return res.status(500).json({ message: err.message });
      }
      
      if (!user) {
        return res.status(404).json({ message: 'User not found' });
      }
      
      // Check permissions
      if (req.user.role === 'admin') {
        // Enterprise admins can only delete users from their enterprise
        if (user.enterpriseId !== req.user.enterpriseId) {
          return res.status(403).json({ message: 'Forbidden: You can only delete users from your own enterprise' });
        }
        
        // Enterprise admins cannot delete admin users
        if (user.role !== 'user') {
          return res.status(403).json({ message: 'Forbidden: Enterprise admins cannot delete admin users' });
        }
      }
      
      // Superadmins cannot delete other superadmins
      if (req.user.role === 'superadmin' && user.role === 'superadmin' && userId !== req.user.id) {
        return res.status(403).json({ message: 'Forbidden: Superadmins cannot delete other superadmins' });
      }
      
      // Cannot delete yourself
      if (userId === req.user.id) {
        return res.status(403).json({ message: 'Forbidden: You cannot delete your own account' });
      }
      
      // Execute delete
      db.run('DELETE FROM users WHERE id = ?', [userId], function(err) {
        if (err) {
          return res.status(500).json({ message: err.message });
        }
        
        res.status(204).send();
      });
    }
  );
});

module.exports = router;
