
const express = require('express');
const router = express.Router();
const db = require('../database/db');

// Get enterprise profile
router.get('/:id', (req, res) => {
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
router.put('/:id', (req, res) => {
  const { name, address, phone, email, website, taxId, logo } = req.body;
  
  if (!name && !address && !phone && !email && !website && !taxId && !logo) {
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

module.exports = router;
