
const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');
const { db } = require('../database/db');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';
const TOKEN_EXPIRY = '24h';

// Login
router.post('/login', (req, res) => {
  const { email, password } = req.body;
  
  if (!email || !password) {
    return res.status(400).json({ message: 'Email and password are required' });
  }
  
  db.get(
    'SELECT id, name, email, password, enterpriseId FROM users WHERE email = ?',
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
        { id: user.id, email: user.email }, 
        JWT_SECRET, 
        { expiresIn: TOKEN_EXPIRY }
      );
      
      res.json({
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          enterpriseId: user.enterpriseId
        },
        token
      });
    }
  );
});

// Register user
router.post('/register', async (req, res) => {
  const { name, email, password } = req.body;
  
  if (!name || !email || !password) {
    return res.status(400).json({ message: 'Name, email, and password are required' });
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
      
      // Insert new user
      db.run(
        'INSERT INTO users (id, name, email, password, createdAt) VALUES (?, ?, ?, ?, ?)',
        [id, name, email, hashedPassword, createdAt],
        function(err) {
          if (err) {
            return res.status(500).json({ message: err.message });
          }
          
          res.status(201).json({
            user: {
              id,
              name,
              email
            },
            token: jwt.sign({ id, email }, JWT_SECRET, { expiresIn: TOKEN_EXPIRY })
          });
        }
      );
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

// Forgot password (simplified for this example)
router.post('/forgot-password', (req, res) => {
  const { email } = req.body;
  
  if (!email) {
    return res.status(400).json({ message: 'Email is required' });
  }
  
  // Check if email exists
  db.get('SELECT id FROM users WHERE email = ?', [email], (err, user) => {
    if (err) {
      return res.status(500).json({ message: err.message });
    }
    
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    
    // For now, we'll just return a success message
    // In a real app, you would send an email with a reset token
    res.json({ message: 'Password reset email sent' });
  });
});

// Reset password
router.post('/reset-password', async (req, res) => {
  const { token, password } = req.body;
  
  if (!token || !password) {
    return res.status(400).json({ message: 'Token and password are required' });
  }
  
  try {
    // In a real app, you would verify the token and get the user ID
    // For now, we'll just return a success message
    res.json({ message: 'Password reset successful' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Middleware to verify token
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

// Get current user
router.get('/me', verifyToken, (req, res) => {
  db.get(
    'SELECT id, name, email, enterpriseId FROM users WHERE id = ?',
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

module.exports = router;
