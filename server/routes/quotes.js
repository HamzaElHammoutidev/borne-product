
const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');
const { db } = require('../database/db');

// Helper function to get quote items
const getQuoteItems = (quoteId) => {
  return new Promise((resolve, reject) => {
    db.all('SELECT * FROM quote_items WHERE quoteId = ?', [quoteId], (err, rows) => {
      if (err) {
        reject(err);
        return;
      }
      resolve(rows);
    });
  });
};

// Get all quotes
router.get('/', (req, res) => {
  db.all('SELECT * FROM quotes', [], async (err, rows) => {
    if (err) {
      console.error('Error fetching quotes:', err);
      return res.status(500).json({ error: 'Error fetching quotes' });
    }
    
    try {
      // Get items for each quote
      const quotesWithItems = await Promise.all(
        rows.map(async (quote) => {
          const items = await getQuoteItems(quote.id);
          return { ...quote, items };
        })
      );
      
      res.json(quotesWithItems);
    } catch (itemsError) {
      console.error('Error fetching quote items:', itemsError);
      return res.status(500).json({ error: 'Error fetching quote items' });
    }
  });
});

// Get a specific quote
router.get('/:id', (req, res) => {
  const { id } = req.params;
  
  db.get('SELECT * FROM quotes WHERE id = ?', [id], async (err, row) => {
    if (err) {
      console.error('Error fetching quote:', err);
      return res.status(500).json({ error: 'Error fetching quote' });
    }
    
    if (!row) {
      return res.status(404).json({ error: 'Quote not found' });
    }
    
    try {
      // Get items for the quote
      const items = await getQuoteItems(id);
      const quoteWithItems = { ...row, items };
      
      res.json(quoteWithItems);
    } catch (itemsError) {
      console.error('Error fetching quote items:', itemsError);
      return res.status(500).json({ error: 'Error fetching quote items' });
    }
  });
});

// Add a new quote
router.post('/', (req, res) => {
  const { 
    date, 
    clientId,
    number,
    items, 
    notes, 
    status, 
    totalHT, 
    totalTTC, 
    validUntil 
  } = req.body;
  
  // Validate required fields
  if (!date || !clientId || !items || !status || totalHT === undefined || totalTTC === undefined || !validUntil) {
    return res.status(400).json({ error: 'Missing required fields' });
  }
  
  // Check if items array is valid
  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: 'Items must be a non-empty array' });
  }
  
  // Generate a quote number (simplified)
  //const quoteNumber = `DEV-${new Date().getFullYear()}-${Math.floor(Math.random() * 10000).toString().padStart(4, '0')}`;
  
  const id = uuidv4();
  const createdAt = new Date().toISOString();
  
  // Begin transaction
  db.serialize(() => {
    db.run('BEGIN TRANSACTION');
    
    db.run(
      'INSERT INTO quotes (id, number, date, clientId, notes, status, totalHT, totalTTC, createdAt, validUntil) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [id, number, date, clientId, notes || '', status, totalHT, totalTTC, createdAt, validUntil],
      function(err) {
        if (err) {
          console.error('Error adding quote:', err);
          db.run('ROLLBACK');
          return res.status(500).json({ error: 'Error adding quote' });
        }
        
        // Insert quote items
        let itemsInserted = 0;
        const itemsToInsert = items.length;
        
        items.forEach(item => {
          const itemId = uuidv4();
          
          db.run(
            'INSERT INTO quote_items (id, quoteId, description, quantity, unitPrice, taxRate) VALUES (?, ?, ?, ?, ?, ?)',
            [itemId, id, item.description, item.quantity, item.unitPrice, item.taxRate],
            function(itemErr) {
              if (itemErr) {
                console.error('Error adding quote item:', itemErr);
                db.run('ROLLBACK');
                return res.status(500).json({ error: 'Error adding quote item' });
              }
              
              itemsInserted++;
              
              // If all items have been inserted, commit and send response
              if (itemsInserted === itemsToInsert) {
                db.run('COMMIT', err => {
                  if (err) {
                    console.error('Error committing transaction:', err);
                    db.run('ROLLBACK');
                    return res.status(500).json({ error: 'Error creating quote' });
                  }
                  
                  const newQuote = {
                    id,
                    number: number,
                    date,
                    clientId,
                    items: items.map((item, index) => ({
                      id: uuidv4(), // Simplified; in reality should match the IDs used when inserting
                      quoteId: id,
                      description: item.description,
                      quantity: item.quantity,
                      unitPrice: item.unitPrice,
                      taxRate: item.taxRate
                    })),
                    notes: notes || '',
                    status,
                    totalHT,
                    totalTTC,
                    createdAt,
                    validUntil
                  };
                  
                  res.status(201).json(newQuote);
                });
              }
            }
          );
        });
      }
    );
  });
});

// Update a quote
router.put('/:id', (req, res) => {
  const { id } = req.params;
  const { 
    date, 
    clientId, 
    items, 
    notes, 
    status, 
    totalHT, 
    totalTTC, 
    validUntil 
  } = req.body;
  
  // Validate required fields
  if (!date || !clientId || !items || !status || totalHT === undefined || totalTTC === undefined || !validUntil) {
    return res.status(400).json({ error: 'Missing required fields' });
  }
  
  // Check if quote exists
  db.get('SELECT * FROM quotes WHERE id = ?', [id], (err, row) => {
    if (err) {
      console.error('Error fetching quote for update:', err);
      return res.status(500).json({ error: 'Error updating quote' });
    }
    
    if (!row) {
      return res.status(404).json({ error: 'Quote not found' });
    }
    
    // Begin transaction
    db.serialize(() => {
      db.run('BEGIN TRANSACTION');
      
      // Update quote
      db.run(
        'UPDATE quotes SET date = ?, clientId = ?, notes = ?, status = ?, totalHT = ?, totalTTC = ?, validUntil = ? WHERE id = ?',
        [date, clientId, notes || '', status, totalHT, totalTTC, validUntil, id],
        function(updateErr) {
          if (updateErr) {
            console.error('Error updating quote:', updateErr);
            db.run('ROLLBACK');
            return res.status(500).json({ error: 'Error updating quote' });
          }
          
          // Delete existing items
          db.run('DELETE FROM quote_items WHERE quoteId = ?', [id], function(deleteErr) {
            if (deleteErr) {
              console.error('Error deleting existing quote items:', deleteErr);
              db.run('ROLLBACK');
              return res.status(500).json({ error: 'Error updating quote items' });
            }
            
            // Insert new items
            let itemsInserted = 0;
            const itemsToInsert = items.length;
            
            items.forEach(item => {
              const itemId = uuidv4();
              
              db.run(
                'INSERT INTO quote_items (id, quoteId, description, quantity, unitPrice, taxRate) VALUES (?, ?, ?, ?, ?, ?)',
                [itemId, id, item.description, item.quantity, item.unitPrice, item.taxRate],
                function(itemErr) {
                  if (itemErr) {
                    console.error('Error adding quote item during update:', itemErr);
                    db.run('ROLLBACK');
                    return res.status(500).json({ error: 'Error updating quote items' });
                  }
                  
                  itemsInserted++;
                  
                  // If all items have been inserted, commit and send response
                  if (itemsInserted === itemsToInsert) {
                    db.run('COMMIT', err => {
                      if (err) {
                        console.error('Error committing transaction:', err);
                        db.run('ROLLBACK');
                        return res.status(500).json({ error: 'Error updating quote' });
                      }
                      
                      const updatedQuote = {
                        id,
                        number: row.number,
                        date,
                        clientId,
                        items: items.map((item, index) => ({
                          id: uuidv4(), // Simplified
                          quoteId: id,
                          description: item.description,
                          quantity: item.quantity,
                          unitPrice: item.unitPrice,
                          taxRate: item.taxRate
                        })),
                        notes: notes || '',
                        status,
                        totalHT,
                        totalTTC,
                        createdAt: row.createdAt,
                        validUntil
                      };
                      
                      res.json(updatedQuote);
                    });
                  }
                }
              );
            });
          });
        }
      );
    });
  });
});

// Delete a quote
router.delete('/:id', (req, res) => {
  const { id } = req.params;
  
  // Check if quote exists
  db.get('SELECT * FROM quotes WHERE id = ?', [id], (err, row) => {
    if (err) {
      console.error('Error fetching quote for deletion:', err);
      return res.status(500).json({ error: 'Error deleting quote' });
    }
    
    if (!row) {
      return res.status(404).json({ error: 'Quote not found' });
    }
    
    // Begin transaction
    db.serialize(() => {
      db.run('BEGIN TRANSACTION');
      
      // Delete quote items first (foreign key constraint)
      db.run('DELETE FROM quote_items WHERE quoteId = ?', [id], function(deleteItemsErr) {
        if (deleteItemsErr) {
          console.error('Error deleting quote items:', deleteItemsErr);
          db.run('ROLLBACK');
          return res.status(500).json({ error: 'Error deleting quote' });
        }
        
        // Delete quote
        db.run('DELETE FROM quotes WHERE id = ?', [id], function(deleteQuoteErr) {
          if (deleteQuoteErr) {
            console.error('Error deleting quote:', deleteQuoteErr);
            db.run('ROLLBACK');
            return res.status(500).json({ error: 'Error deleting quote' });
          }
          
          db.run('COMMIT', commitErr => {
            if (commitErr) {
              console.error('Error committing transaction:', commitErr);
              db.run('ROLLBACK');
              return res.status(500).json({ error: 'Error deleting quote' });
            }
            
            res.status(204).send();
          });
        });
      });
    });
  });
});

module.exports = router;
