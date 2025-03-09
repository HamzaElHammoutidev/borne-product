const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');
const { db } = require('../database/db');
const jwt = require('jsonwebtoken');

/**
 * Example using shared types in backend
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
  // Token verification code...
  next();
};

/**
 * Get all clients
 * @returns {Client[]} Array of clients
 */
router.get('/', verifyToken, (req, res) => {
  // Implementation using the structure defined in shared types
  db.all('SELECT * FROM clients', [], (err, rows) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    res.json(rows);
  });
});

/**
 * Create a new client
 * @param {CreateClientInput} req.body - Client data
 * @returns {Client} Created client
 */
router.post('/', verifyToken, (req, res) => {
  const { name, email, phone, address, city, postalCode, country, ice, rc, enterpriseId } = req.body;
  
  // Validate required fields as per shared types
  if (!name) {
    return res.status(400).json({ error: 'Name is required' });
  }

  if (!enterpriseId) {
    return res.status(400).json({ error: 'Enterprise ID is required' });
  }
  
  const id = uuidv4();
  const createdAt = new Date().toISOString();
  
  // Implementation follows the structure defined in shared types
  // ...
  
  res.status(201).json({
    id,
    name,
    email,
    phone,
    address,
    city,
    postalCode,
    country,
    ice,
    rc,
    enterpriseId,
    createdAt
  });
});

module.exports = router; 