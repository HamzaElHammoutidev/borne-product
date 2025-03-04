
const express = require('express');
const router = express.Router();
const db = require('../database/db');

// Get user profile
router.get('/:id', (req, res) => {
  db.get('SELECT id, name, email, enterpriseId FROM users WHERE id = ?', [req.params.id], (err, user) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    res.json(user);
  });
});

// Update user profile
router.put('/:id', (req, res) => {
  const { name, email, password } = req.body;
  
  if (!name && !email && !password) {
    return res.status(400).json({ error: 'At least one field is required' });
  }
  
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
    params.push(password);
  }
  
  query += updates.join(', ') + ' WHERE id = ?';
  params.push(req.params.id);
  
  db.run(query, params, function(err) {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    
    if (this.changes === 0) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    // Get the updated user
    db.get('SELECT id, name, email, enterpriseId FROM users WHERE id = ?', [req.params.id], (err, user) => {
      if (err) {
        return res.status(500).json({ error: err.message });
      }
      
      res.json(user);
    });
  });
});

module.exports = router;
