
const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');
const db = require('../database/db');

// Initialize users table
db.run(`
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    createdAt TEXT NOT NULL,
    enterpriseId TEXT,
    FOREIGN KEY (enterpriseId) REFERENCES enterprises(id)
  )
`);

// Initialize enterprises table
db.run(`
  CREATE TABLE IF NOT EXISTS enterprises (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    address TEXT,
    phone TEXT,
    email TEXT,
    website TEXT,
    taxId TEXT,
    logo TEXT,
    createdAt TEXT NOT NULL
  )
`);

// Login
router.post('/login', (req, res) => {
  const { email, password } = req.body;
  
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }
  
  db.get(
    'SELECT id, name, email, enterpriseId FROM users WHERE email = ? AND password = ?',
    [email, password],
    (err, user) => {
      if (err) {
        return res.status(500).json({ error: err.message });
      }
      
      if (!user) {
        return res.status(401).json({ error: 'Invalid credentials' });
      }
      
      res.json({
        id: user.id,
        name: user.name,
        email: user.email,
        enterpriseId: user.enterpriseId
      });
    }
  );
});

// Register user
router.post('/register', (req, res) => {
  const { name, email, password, enterpriseId } = req.body;
  
  if (!name || !email || !password || !enterpriseId) {
    return res.status(400).json({ error: 'All fields are required' });
  }
  
  // Check if enterprise exists
  db.get(
    'SELECT id FROM enterprises WHERE id = ?',
    [enterpriseId],
    (err, enterprise) => {
      if (err) {
        return res.status(500).json({ error: err.message });
      }
      
      if (!enterprise) {
        return res.status(404).json({ error: 'Enterprise not found' });
      }
      
      const id = uuidv4();
      const createdAt = new Date().toISOString();
      
      db.run(
        'INSERT INTO users (id, name, email, password, createdAt, enterpriseId) VALUES (?, ?, ?, ?, ?, ?)',
        [id, name, email, password, createdAt, enterpriseId],
        function(err) {
          if (err) {
            // Check for unique constraint error
            if (err.message.includes('UNIQUE constraint failed')) {
              return res.status(409).json({ error: 'Email already exists' });
            }
            return res.status(500).json({ error: err.message });
          }
          
          res.status(201).json({
            id,
            name,
            email,
            enterpriseId,
            createdAt
          });
        }
      );
    }
  );
});

// Register enterprise
router.post('/enterprises', (req, res) => {
  const { name, address, phone, email, website, taxId } = req.body;
  
  if (!name) {
    return res.status(400).json({ error: 'Name is required' });
  }
  
  const id = uuidv4();
  const createdAt = new Date().toISOString();
  
  db.run(
    'INSERT INTO enterprises (id, name, address, phone, email, website, taxId, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    [id, name, address || null, phone || null, email || null, website || null, taxId || null, createdAt],
    function(err) {
      if (err) {
        return res.status(500).json({ error: err.message });
      }
      
      res.status(201).json({
        id,
        name,
        address,
        phone,
        email,
        website,
        taxId,
        createdAt
      });
    }
  );
});

// Forgot password (mock)
router.post('/forgot-password', (req, res) => {
  const { email } = req.body;
  
  if (!email) {
    return res.status(400).json({ error: 'Email is required' });
  }
  
  // In a real app, you would send an email with a reset token
  // This is just a mock implementation
  res.json({ message: 'Password reset email sent' });
});

// Reset password (mock)
router.post('/reset-password', (req, res) => {
  const { token, password } = req.body;
  
  if (!token || !password) {
    return res.status(400).json({ error: 'Token and password are required' });
  }
  
  // In a real app, you would verify the token and update the password
  // This is just a mock implementation
  res.json({ message: 'Password reset successful' });
});

module.exports = router;
