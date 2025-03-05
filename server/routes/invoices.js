
const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');
const { db } = require('../database/db');

// Helper function to get invoice items
const getInvoiceItems = (invoiceId) => {
  return new Promise((resolve, reject) => {
    db.all('SELECT * FROM invoice_items WHERE invoiceId = ?', [invoiceId], (err, rows) => {
      if (err) {
        reject(err);
        return;
      }
      resolve(rows);
    });
  });
};

// Get all invoices
router.get('/', (req, res) => {
  db.all('SELECT * FROM invoices', [], async (err, rows) => {
    if (err) {
      console.error('Error fetching invoices:', err);
      return res.status(500).json({ error: 'Error fetching invoices' });
    }
    
    try {
      // Get items for each invoice
      const invoicesWithItems = await Promise.all(
        rows.map(async (invoice) => {
          const items = await getInvoiceItems(invoice.id);
          return { ...invoice, items };
        })
      );
      
      res.json(invoicesWithItems);
    } catch (itemsError) {
      console.error('Error fetching invoice items:', itemsError);
      return res.status(500).json({ error: 'Error fetching invoice items' });
    }
  });
});

// Get a specific invoice
router.get('/:id', (req, res) => {
  const { id } = req.params;
  
  db.get('SELECT * FROM invoices WHERE id = ?', [id], async (err, row) => {
    if (err) {
      console.error('Error fetching invoice:', err);
      return res.status(500).json({ error: 'Error fetching invoice' });
    }
    
    if (!row) {
      return res.status(404).json({ error: 'Invoice not found' });
    }
    
    try {
      // Get items for the invoice
      const items = await getInvoiceItems(id);
      const invoiceWithItems = { ...row, items };
      
      res.json(invoiceWithItems);
    } catch (itemsError) {
      console.error('Error fetching invoice items:', itemsError);
      return res.status(500).json({ error: 'Error fetching invoice items' });
    }
  });
});

// Add a new invoice
router.post('/', (req, res) => {
  const { 
    date, 
    dueDate,
    clientId, 
    items, 
    notes, 
    status, 
    totalHT, 
    totalTTC,
    quoteId,
    paymentMethod,
    paymentDate
  } = req.body;
  
  // Validate required fields
  if (!date || !dueDate || !clientId || !items || !status || totalHT === undefined || totalTTC === undefined) {
    return res.status(400).json({ error: 'Missing required fields' });
  }
  
  // Check if items array is valid
  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: 'Items must be a non-empty array' });
  }
  
  // Generate an invoice number (simplified)
  const invoiceNumber = `FACT-${new Date().getFullYear()}-${Math.floor(Math.random() * 10000).toString().padStart(4, '0')}`;
  
  const id = uuidv4();
  const createdAt = new Date().toISOString();
  
  // Begin transaction
  db.serialize(() => {
    db.run('BEGIN TRANSACTION');
    
    db.run(
      'INSERT INTO invoices (id, number, date, dueDate, clientId, notes, status, totalHT, totalTTC, createdAt, quoteId, paymentMethod, paymentDate) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [id, invoiceNumber, date, dueDate, clientId, notes || '', status, totalHT, totalTTC, createdAt, quoteId || null, paymentMethod || null, paymentDate || null],
      function(err) {
        if (err) {
          console.error('Error adding invoice:', err);
          db.run('ROLLBACK');
          return res.status(500).json({ error: 'Error adding invoice' });
        }
        
        // Insert invoice items
        let itemsInserted = 0;
        const itemsToInsert = items.length;
        
        items.forEach(item => {
          const itemId = uuidv4();
          
          db.run(
            'INSERT INTO invoice_items (id, invoiceId, description, quantity, unitPrice, taxRate) VALUES (?, ?, ?, ?, ?, ?)',
            [itemId, id, item.description, item.quantity, item.unitPrice, item.taxRate],
            function(itemErr) {
              if (itemErr) {
                console.error('Error adding invoice item:', itemErr);
                db.run('ROLLBACK');
                return res.status(500).json({ error: 'Error adding invoice item' });
              }
              
              itemsInserted++;
              
              // If all items have been inserted, commit and send response
              if (itemsInserted === itemsToInsert) {
                // If this invoice was created from a quote, update the quote's status
                const updateQuotePromise = quoteId
                  ? new Promise((resolve, reject) => {
                      db.run('UPDATE quotes SET status = ? WHERE id = ?', ['accepted', quoteId], function(quoteErr) {
                        if (quoteErr) {
                          reject(quoteErr);
                        } else {
                          resolve();
                        }
                      });
                    })
                  : Promise.resolve();
                
                updateQuotePromise
                  .then(() => {
                    db.run('COMMIT', err => {
                      if (err) {
                        console.error('Error committing transaction:', err);
                        db.run('ROLLBACK');
                        return res.status(500).json({ error: 'Error creating invoice' });
                      }
                      
                      const newInvoice = {
                        id,
                        number: invoiceNumber,
                        date,
                        dueDate,
                        clientId,
                        items: items.map(item => ({
                          id: uuidv4(), // Simplified; in reality should match the IDs used when inserting
                          invoiceId: id,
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
                        quoteId: quoteId || null,
                        paymentMethod: paymentMethod || null,
                        paymentDate: paymentDate || null
                      };
                      
                      res.status(201).json(newInvoice);
                    });
                  })
                  .catch(quoteUpdateErr => {
                    console.error('Error updating quote status:', quoteUpdateErr);
                    db.run('ROLLBACK');
                    return res.status(500).json({ error: 'Error updating quote status' });
                  });
              }
            }
          );
        });
      }
    );
  });
});

// Update an invoice
router.put('/:id', (req, res) => {
  const { id } = req.params;
  const { 
    date, 
    dueDate,
    clientId, 
    items, 
    notes, 
    status, 
    totalHT, 
    totalTTC,
    paymentMethod,
    paymentDate
  } = req.body;
  
  // Validate required fields
  if (!date || !dueDate || !clientId || !items || !status || totalHT === undefined || totalTTC === undefined) {
    return res.status(400).json({ error: 'Missing required fields' });
  }
  
  // Check if invoice exists
  db.get('SELECT * FROM invoices WHERE id = ?', [id], (err, row) => {
    if (err) {
      console.error('Error fetching invoice for update:', err);
      return res.status(500).json({ error: 'Error updating invoice' });
    }
    
    if (!row) {
      return res.status(404).json({ error: 'Invoice not found' });
    }
    
    // Begin transaction
    db.serialize(() => {
      db.run('BEGIN TRANSACTION');
      
      // Update invoice
      db.run(
        'UPDATE invoices SET date = ?, dueDate = ?, clientId = ?, notes = ?, status = ?, totalHT = ?, totalTTC = ?, paymentMethod = ?, paymentDate = ? WHERE id = ?',
        [date, dueDate, clientId, notes || '', status, totalHT, totalTTC, paymentMethod || null, paymentDate || null, id],
        function(updateErr) {
          if (updateErr) {
            console.error('Error updating invoice:', updateErr);
            db.run('ROLLBACK');
            return res.status(500).json({ error: 'Error updating invoice' });
          }
          
          // Delete existing items
          db.run('DELETE FROM invoice_items WHERE invoiceId = ?', [id], function(deleteErr) {
            if (deleteErr) {
              console.error('Error deleting existing invoice items:', deleteErr);
              db.run('ROLLBACK');
              return res.status(500).json({ error: 'Error updating invoice items' });
            }
            
            // Insert new items
            let itemsInserted = 0;
            const itemsToInsert = items.length;
            
            items.forEach(item => {
              const itemId = uuidv4();
              
              db.run(
                'INSERT INTO invoice_items (id, invoiceId, description, quantity, unitPrice, taxRate) VALUES (?, ?, ?, ?, ?, ?)',
                [itemId, id, item.description, item.quantity, item.unitPrice, item.taxRate],
                function(itemErr) {
                  if (itemErr) {
                    console.error('Error adding invoice item during update:', itemErr);
                    db.run('ROLLBACK');
                    return res.status(500).json({ error: 'Error updating invoice items' });
                  }
                  
                  itemsInserted++;
                  
                  // If all items have been inserted, commit and send response
                  if (itemsInserted === itemsToInsert) {
                    db.run('COMMIT', err => {
                      if (err) {
                        console.error('Error committing transaction:', err);
                        db.run('ROLLBACK');
                        return res.status(500).json({ error: 'Error updating invoice' });
                      }
                      
                      const updatedInvoice = {
                        id,
                        number: row.number,
                        date,
                        dueDate,
                        clientId,
                        items: items.map(item => ({
                          id: uuidv4(), // Simplified
                          invoiceId: id,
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
                        quoteId: row.quoteId,
                        paymentMethod: paymentMethod || null,
                        paymentDate: paymentDate || null
                      };
                      
                      res.json(updatedInvoice);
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

// Delete an invoice
router.delete('/:id', (req, res) => {
  const { id } = req.params;
  
  // Check if invoice exists
  db.get('SELECT * FROM invoices WHERE id = ?', [id], (err, row) => {
    if (err) {
      console.error('Error fetching invoice for deletion:', err);
      return res.status(500).json({ error: 'Error deleting invoice' });
    }
    
    if (!row) {
      return res.status(404).json({ error: 'Invoice not found' });
    }
    
    // Begin transaction
    db.serialize(() => {
      db.run('BEGIN TRANSACTION');
      
      // Delete invoice items first (foreign key constraint)
      db.run('DELETE FROM invoice_items WHERE invoiceId = ?', [id], function(deleteItemsErr) {
        if (deleteItemsErr) {
          console.error('Error deleting invoice items:', deleteItemsErr);
          db.run('ROLLBACK');
          return res.status(500).json({ error: 'Error deleting invoice' });
        }
        
        // Delete invoice
        db.run('DELETE FROM invoices WHERE id = ?', [id], function(deleteInvoiceErr) {
          if (deleteInvoiceErr) {
            console.error('Error deleting invoice:', deleteInvoiceErr);
            db.run('ROLLBACK');
            return res.status(500).json({ error: 'Error deleting invoice' });
          }
          
          db.run('COMMIT', commitErr => {
            if (commitErr) {
              console.error('Error committing transaction:', commitErr);
              db.run('ROLLBACK');
              return res.status(500).json({ error: 'Error deleting invoice' });
            }
            
            res.status(204).send();
          });
        });
      });
    });
  });
});

// Create invoice from quote
router.post('/from-quote/:quoteId', (req, res) => {
  const { quoteId } = req.params;
  const { dueDate } = req.body;
  
  if (!dueDate) {
    return res.status(400).json({ error: 'Due date is required' });
  }
  
  // Get quote details
  db.get('SELECT * FROM quotes WHERE id = ?', [quoteId], async (err, quote) => {
    if (err) {
      console.error('Error fetching quote:', err);
      return res.status(500).json({ error: 'Error fetching quote' });
    }
    
    if (!quote) {
      return res.status(404).json({ error: 'Quote not found' });
    }
    
    try {
      // Get quote items
      const quoteItems = await getQuoteItems(quoteId);
      
      // Generate invoice data
      const invoiceData = {
        date: new Date().toISOString().split('T')[0],
        dueDate,
        clientId: quote.clientId,
        items: quoteItems.map(item => ({
          description: item.description,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          taxRate: item.taxRate
        })),
        notes: quote.notes,
        status: 'draft',
        totalHT: quote.totalHT,
        totalTTC: quote.totalTTC,
        quoteId
      };
      
      // Add invoice
      const id = uuidv4();
      const invoiceNumber = `FACT-${new Date().getFullYear()}-${Math.floor(Math.random() * 10000).toString().padStart(4, '0')}`;
      const createdAt = new Date().toISOString();
      
      // Begin transaction
      db.serialize(() => {
        db.run('BEGIN TRANSACTION');
        
        // Insert invoice
        db.run(
          'INSERT INTO invoices (id, number, date, dueDate, clientId, notes, status, totalHT, totalTTC, createdAt, quoteId) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
          [id, invoiceNumber, invoiceData.date, dueDate, quote.clientId, quote.notes, 'draft', quote.totalHT, quote.totalTTC, createdAt, quoteId],
          function(err) {
            if (err) {
              console.error('Error adding invoice from quote:', err);
              db.run('ROLLBACK');
              return res.status(500).json({ error: 'Error creating invoice from quote' });
            }
            
            // Insert invoice items
            let itemsInserted = 0;
            const itemsToInsert = quoteItems.length;
            
            quoteItems.forEach(item => {
              const itemId = uuidv4();
              
              db.run(
                'INSERT INTO invoice_items (id, invoiceId, description, quantity, unitPrice, taxRate) VALUES (?, ?, ?, ?, ?, ?)',
                [itemId, id, item.description, item.quantity, item.unitPrice, item.taxRate],
                function(itemErr) {
                  if (itemErr) {
                    console.error('Error adding invoice item:', itemErr);
                    db.run('ROLLBACK');
                    return res.status(500).json({ error: 'Error adding invoice item' });
                  }
                  
                  itemsInserted++;
                  
                  // If all items have been inserted, update quote status and send response
                  if (itemsInserted === itemsToInsert) {
                    // Update quote status to accepted
                    db.run('UPDATE quotes SET status = ? WHERE id = ?', ['accepted', quoteId], function(quoteErr) {
                      if (quoteErr) {
                        console.error('Error updating quote status:', quoteErr);
                        db.run('ROLLBACK');
                        return res.status(500).json({ error: 'Error updating quote status' });
                      }
                      
                      db.run('COMMIT', commitErr => {
                        if (commitErr) {
                          console.error('Error committing transaction:', commitErr);
                          db.run('ROLLBACK');
                          return res.status(500).json({ error: 'Error creating invoice from quote' });
                        }
                        
                        const newInvoice = {
                          id,
                          number: invoiceNumber,
                          date: invoiceData.date,
                          dueDate,
                          clientId: quote.clientId,
                          items: quoteItems.map(item => ({
                            id: uuidv4(), // Simplified
                            invoiceId: id,
                            description: item.description,
                            quantity: item.quantity,
                            unitPrice: item.unitPrice,
                            taxRate: item.taxRate
                          })),
                          notes: quote.notes,
                          status: 'draft',
                          totalHT: quote.totalHT,
                          totalTTC: quote.totalTTC,
                          createdAt,
                          quoteId
                        };
                        
                        res.status(201).json(newInvoice);
                      });
                    });
                  }
                }
              );
            });
          }
        );
      });
    } catch (error) {
      console.error('Error creating invoice from quote:', error);
      return res.status(500).json({ error: 'Error creating invoice from quote' });
    }
  });
});

module.exports = router;
