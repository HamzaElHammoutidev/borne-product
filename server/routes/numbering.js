
const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');
const { db, initializeDatabase } = require('../database/db');

// Initialize numbering table
function initializeNumberingTable() {
  db.serialize(() => {
    db.run(`
      CREATE TABLE IF NOT EXISTS numbering_formats (
        id TEXT PRIMARY KEY,
        docType TEXT NOT NULL,
        year INTEGER NOT NULL,
        prefix TEXT,
        startNumber INTEGER NOT NULL,
        currentNumber INTEGER NOT NULL,
        format TEXT NOT NULL,
        createdAt TEXT NOT NULL
      )
    `);
  });
}

// Initialize the numbering table
initializeNumberingTable();

// Get all numbering formats
router.get('/', (req, res) => {
  db.all('SELECT * FROM numbering_formats', [], (err, formats) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    res.json(formats);
  });
});

// Get a specific numbering format
router.get('/:id', (req, res) => {
  db.get('SELECT * FROM numbering_formats WHERE id = ?', [req.params.id], (err, format) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    if (!format) {
      return res.status(404).json({ error: 'Numbering format not found' });
    }
    res.json(format);
  });
});

// Create a new numbering format
router.post('/', (req, res) => {
  const { docType, year, prefix, startNumber, format } = req.body;
  
  if (!docType || !year || !format || startNumber === undefined) {
    return res.status(400).json({ error: 'docType, year, startNumber, and format are required' });
  }
  
  // First check if a format for this docType already exists
  db.get('SELECT * FROM numbering_formats WHERE docType = ?', [docType], (err, existingFormat) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    
    // If a format for this docType already exists, return an error
    if (existingFormat) {
      return res.status(409).json({ 
        error: `A numbering format for docType '${docType}' already exists. Use PUT to update it.`,
        existingFormat
      });
    }
    
    // If no existing format, create a new one
    const id = uuidv4();
    const createdAt = new Date().toISOString();
    
    db.run(
      'INSERT INTO numbering_formats (id, docType, year, prefix, startNumber, currentNumber, format, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [id, docType, year, prefix || null, startNumber, startNumber, format, createdAt],
      function(err) {
        if (err) {
          return res.status(500).json({ error: err.message });
        }
        
        res.status(201).json({
          id,
          docType,
          year,
          prefix,
          startNumber,
          currentNumber: startNumber,
          format,
          createdAt
        });
      }
    );
  });
});

// Update a numbering format
router.put('/:id', (req, res) => {
  const { docType, year, prefix, startNumber, format } = req.body;
  
  if (!docType && !year && !format && startNumber === undefined && prefix === undefined) {
    return res.status(400).json({ error: 'At least one field is required' });
  }
  
  // First get the current format
  db.get('SELECT * FROM numbering_formats WHERE id = ?', [req.params.id], (err, existingFormat) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    
    if (!existingFormat) {
      return res.status(404).json({ error: 'Numbering format not found' });
    }
    
    // Only update the currentNumber if the startNumber has changed
    const currentNumber = (startNumber !== undefined && startNumber !== existingFormat.startNumber) 
      ? startNumber 
      : existingFormat.currentNumber;
    
    db.run(
      `UPDATE numbering_formats SET
        docType = COALESCE(?, docType),
        year = COALESCE(?, year),
        prefix = ?,
        startNumber = COALESCE(?, startNumber),
        currentNumber = ?,
        format = COALESCE(?, format)
      WHERE id = ?`,
      [
        docType || null,
        year || null,
        prefix !== undefined ? prefix : existingFormat.prefix,
        startNumber || null,
        currentNumber,
        format || null,
        req.params.id
      ],
      function(err) {
        if (err) {
          return res.status(500).json({ error: err.message });
        }
        
        if (this.changes === 0) {
          return res.status(404).json({ error: 'Numbering format not found' });
        }
        
        // Get the updated format
        db.get('SELECT * FROM numbering_formats WHERE id = ?', [req.params.id], (err, updatedFormat) => {
          if (err) {
            return res.status(500).json({ error: err.message });
          }
          
          res.json(updatedFormat);
        });
      }
    );
  });
});

// Delete a numbering format
router.delete('/:id', (req, res) => {
  db.run('DELETE FROM numbering_formats WHERE id = ?', [req.params.id], function(err) {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    
    if (this.changes === 0) {
      return res.status(404).json({ error: 'Numbering format not found' });
    }
    
    res.status(204).send();
  });
});

// Generate a number for a document
router.post('/generate', (req, res) => {
  const { docType } = req.body;
  
  if (!docType) {
    return res.status(400).json({ error: 'docType is required' });
  }
  
  // Be more lenient with case sensitivity
  const normalizedDocType = docType.charAt(0).toUpperCase() + docType.slice(1).toLowerCase();
  
  db.get('SELECT * FROM numbering_formats WHERE docType = ? OR docType = ?', 
    [docType, normalizedDocType], (err, format) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    
    if (!format) {
      // Let's check all formats and log them to help debugging
      db.all('SELECT docType FROM numbering_formats', [], (err, formats) => {
        if (err) {
          console.error('Error querying formats:', err);
        } else {
          console.log('Available formats:', formats.map(f => f.docType));
          console.log('Requested format:', docType);
        }
      });
      
      return res.status(404).json({ error: 'Numbering format not found for this document type' });
    }
    
    // Generate the number using the format
    let result = format.format;
    
    // Replace year
    result = result.replace("{year}", format.year.toString());
    
    // Replace prefix
    result = result.replace("{prefix}", format.prefix || '');
    
    // Replace number with padding
    const numberMatch = result.match(/{number:(\d+)}/);
    if (numberMatch) {
      const padding = parseInt(numberMatch[1], 10);
      const numberStr = format.currentNumber.toString().padStart(padding, "0");
      result = result.replace(numberMatch[0], numberStr);
    } else {
      result = result.replace("{number}", format.currentNumber.toString());
    }
    
    // Increment the current number
    db.run(
      'UPDATE numbering_formats SET currentNumber = ? WHERE id = ?',
      [format.currentNumber + 1, format.id],
      function(err) {
        if (err) {
          return res.status(500).json({ error: err.message });
        }
        
        // Get updated format to return
        db.get('SELECT * FROM numbering_formats WHERE id = ?', [format.id], (err, updatedFormat) => {
          if (err) {
            return res.status(500).json({ error: err.message });
          }
        
          res.json({ 
            number: result, 
            format: updatedFormat || format 
          });
        });
      }
    );
  });
});

// Debug endpoint to show all formats
router.get('/debug/all', (req, res) => {
  db.all('SELECT * FROM numbering_formats', [], (err, formats) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    res.json({
      count: formats.length,
      formats: formats
    });
  });
});

module.exports = router;
