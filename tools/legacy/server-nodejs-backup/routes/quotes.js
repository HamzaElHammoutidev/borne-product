const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');
const { db, addAuditLog } = require('../database/db');
const jwt = require('jsonwebtoken');

/**
 * Quote routes using shared types
 * Note: In a JavaScript file, we can't directly use the TypeScript types at runtime,
 * but we can document with JSDoc to get type checking in editors that support it.
 */

/**
 * @typedef {import('@bizsecure/shared').Quote} Quote
 * @typedef {import('@bizsecure/shared').QuoteItem} QuoteItem
 */

// Define JWT secret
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

/**
 * Get all quotes (filtered by enterprise for non-superadmins)
 * @returns {Quote[]} List of quotes
 */
router.get('/', verifyToken, async (req, res) => {
  // First, determine if we're filtering by enterprise
  const queriedEnterpriseId = req.query.enterpriseId;
  
  // Logic for different user roles
  let sql;
  let params = [];
  
  if (req.user.role === 'superadmin') {
    // Superadmin: can see all or filter by enterprise
    if (queriedEnterpriseId) {
      // Filter by specific enterprise if requested
      sql = `
        SELECT 
          q.*,
          c.name as clientName 
        FROM 
          quotes q
        LEFT JOIN 
          clients c ON q.clientId = c.id
        WHERE 
          q.enterpriseId = ?
        ORDER BY 
          q.date DESC
      `;
      params = [queriedEnterpriseId];
      console.log('Superadmin filtering quotes by enterpriseId:', queriedEnterpriseId);
    } else {
      // No filter - get ALL quotes for superadmin
      sql = `
        SELECT 
          q.*,
          c.name as clientName 
        FROM 
          quotes q
        LEFT JOIN 
          clients c ON q.clientId = c.id
        ORDER BY 
          q.date DESC
      `;
      console.log('Superadmin getting all quotes');
    }
  } else {
    // Regular user or admin: must filter by their enterprise
    sql = `
      SELECT 
        q.*,
        c.name as clientName 
      FROM 
        quotes q
      LEFT JOIN 
        clients c ON q.clientId = c.id
      WHERE 
        q.enterpriseId = ?
      ORDER BY 
        q.date DESC
    `;
    params = [req.user.enterpriseId];
    console.log('User/Admin filtering quotes by their enterpriseId:', req.user.enterpriseId);
  }
  
  db.all(sql, params, async (err, rows) => {
    if (err) {
      console.error('Error fetching quotes:', err);
      return res.status(500).json({ error: 'Error fetching quotes' });
    }
    
    console.log(`Found ${rows.length} quotes matching criteria`);
    
    try {
      // Get items for each quote
      const quotesWithItems = await Promise.all(
        rows.map(async (quote) => {
          const items = await getQuoteItems(quote.id);
          
          // Add compatibility fields for frontend
          return { 
            ...quote,
            items,
            // Make sure we have both naming conventions
            totalHT: quote.totalHT || quote.subtotal || 0,
            totalTTC: quote.totalTTC || quote.total || 0,
            subtotal: quote.subtotal || quote.totalHT || 0,
            total: quote.total || quote.totalTTC || 0
          };
        })
      );
      
      res.json(quotesWithItems);
    } catch (error) {
      console.error('Error fetching quote items:', error);
      return res.status(500).json({ error: 'Error fetching quote items' });
    }
  });
});

// Get a specific quote (with enterprise check)
router.get('/:id', verifyToken, (req, res) => {
  const { id } = req.params;
  // Allow explicit enterpriseId from query params to override user's enterpriseId (for superadmins)
  const enterpriseIdFromQuery = req.query.enterpriseId;
  const enterpriseIdFromUser = req.user.role !== 'superadmin' ? req.user.enterpriseId : null;
  const enterpriseIdFilter = enterpriseIdFromQuery || enterpriseIdFromUser;
  
  console.log(`GET /quotes/${id} - Enterprise ID from query:`, enterpriseIdFromQuery);
  console.log(`GET /quotes/${id} - User's enterpriseId:`, enterpriseIdFromUser);
  console.log(`GET /quotes/${id} - Final enterpriseId filter:`, enterpriseIdFilter);
  
  let sql = 'SELECT * FROM quotes WHERE id = ?';
  let params = [id];
  
  // If enterpriseId is provided, add it to the filter for security
  if (enterpriseIdFilter) {
    sql += ' AND enterpriseId = ?';
    params.push(enterpriseIdFilter);
    console.log('Filtering quote by enterpriseId:', enterpriseIdFilter);
  } else if (req.user.role !== 'superadmin') {
    // If user is not superadmin and has no enterpriseId, deny access
    console.error('Non-superadmin user without enterpriseId tried to access quote');
    return res.status(403).json({ error: 'Not authorized to access this quote' });
  } else {
    console.log('No enterpriseId filter for superadmin');
  }
  
  db.get(sql, params, async (err, row) => {
    if (err) {
      console.error('Error fetching quote:', err);
      return res.status(500).json({ error: 'Error fetching quote' });
    }
    
    if (!row) {
      console.log(`Quote not found with ID ${id}${enterpriseIdFilter ? ` and enterpriseId ${enterpriseIdFilter}` : ''}`);
      return res.status(404).json({ error: 'Quote not found or access denied' });
    }
    
    console.log(`Found quote ${id}`);
    
    try {
      const items = await getQuoteItems(id);
      
      // Add compatibility fields for frontend
      const quote = { 
        ...row, 
        items,
        // Make sure we have both naming conventions
        totalHT: row.subtotal || 0,
        totalTTC: row.total || 0
      };
      
      res.json(quote);
    } catch (itemsError) {
      console.error('Error fetching quote items:', itemsError);
      return res.status(500).json({ error: 'Error fetching quote items' });
    }
  });
});

// Add a new quote
router.post('/', verifyToken, (req, res) => {
  console.log('POST /quotes - Request body:', JSON.stringify(req.body, null, 2));
  
  const { 
    date, 
    clientId,
    number,
    items, 
    notes, 
    status, 
    totalHT, 
    totalTTC, 
    validUntil,
    enterpriseId
  } = req.body;
  
  // Validate required fields
  if (!date || !clientId || !items || !status || !validUntil) {
    console.error('Missing required fields for quote creation');
    console.log('date:', date);
    console.log('clientId:', clientId);
    console.log('items:', items ? `${items.length} items` : 'missing');
    console.log('status:', status);
    console.log('validUntil:', validUntil);
    return res.status(400).json({ error: 'Missing required fields' });
  }
  
  // Ensure totalHT and totalTTC are numbers or parseable as numbers
  const parsedTotalHT = parseFloat(totalHT);
  const parsedTotalTTC = parseFloat(totalTTC);
  
  if (isNaN(parsedTotalHT) || isNaN(parsedTotalTTC)) {
    console.error('Invalid totalHT or totalTTC values');
    console.log('totalHT:', totalHT);
    console.log('totalTTC:', totalTTC);
    return res.status(400).json({ error: 'Invalid total values' });
  }
  
  // Check if items array is valid
  if (!Array.isArray(items) || items.length === 0) {
    console.error('Items must be a non-empty array');
    return res.status(400).json({ error: 'Items must be a non-empty array' });
  }
  
  // Check user permissions unless superadmin
  if (req.user.role !== 'superadmin') {
    // Use the enterpriseId from user data
    const userEnterpriseId = req.user.enterpriseId;
    
    // Ensure user is associated with an enterprise
    if (!userEnterpriseId) {
      console.error('User without enterpriseId tried to create quote:', req.user.id);
      return res.status(403).json({ error: 'No enterprise associated with user' });
    }
    
    // If enterpriseId is provided in request, ensure it matches user's enterpriseId
    if (enterpriseId && enterpriseId !== userEnterpriseId) {
      console.error(`User attempted to create quote for different enterprise. User: ${userEnterpriseId}, Request: ${enterpriseId}`);
      return res.status(403).json({ error: 'Not authorized to create quote for this enterprise' });
    }
  }
  
  // Use user's enterpriseId if none provided in request
  const effectiveEnterpriseId = enterpriseId || req.user.enterpriseId;
  
  // Ensure we have an enterprise ID
  if (!effectiveEnterpriseId) {
    console.error('No enterpriseId determined for quote creation');
    return res.status(400).json({ error: 'Enterprise ID is required' });
  }
  
  console.log(`Creating quote for enterprise: ${effectiveEnterpriseId}`);
  
  // Check if client exists and belongs to the enterprise
  db.get('SELECT * FROM clients WHERE id = ? AND enterpriseId = ?', [clientId, effectiveEnterpriseId], (err, client) => {
    if (err) {
      console.error('Error checking client:', err);
      return res.status(500).json({ error: 'Error checking client' });
    }
    
    if (!client) {
      console.error(`Client not found or doesn't belong to enterprise: ${clientId}`);
      return res.status(404).json({ error: 'Client not found or doesn\'t belong to this enterprise' });
    }
    
    // Generate a quote number if not provided
    const quoteNumber = number || `QUOTE-${Date.now().toString().substring(5)}`;
    
    // Calculate subtotal and tax from totalHT and totalTTC
    const subtotal = parsedTotalHT;
    const total = parsedTotalTTC;
    const taxAmount = total - subtotal;
    
    const id = uuidv4();
    const createdAt = new Date().toISOString();
    
    console.log(`Quote ID: ${id}, Number: ${quoteNumber}`);
    
    // Begin transaction
    db.serialize(() => {
      db.run('BEGIN TRANSACTION');
      
      // Insert quote
      const insertQuoteSql = `
        INSERT INTO quotes (
          id, number, date, clientId, notes, status, 
          subtotal, tax, total, createdAt, validUntil, enterpriseId
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `;
      
      db.run(
        insertQuoteSql,
        [
          id, quoteNumber, date, clientId, notes || '', status, 
          subtotal, taxAmount, total, createdAt, validUntil, effectiveEnterpriseId
        ],
        function(err) {
          if (err) {
            console.error('Error adding quote:', err);
            db.run('ROLLBACK');
            return res.status(500).json({ error: `Error adding quote: ${err.message}` });
          }
          
          console.log('Quote record created, adding items...');
          
          // Insert quote items
          let itemsInserted = 0;
          const itemsToInsert = items.length;
          
          // Create a prepared statement for better performance
          const insertItemStmt = db.prepare(`
            INSERT INTO quote_items (
              id, quoteId, description, quantity, unitPrice, taxRate
            ) VALUES (?, ?, ?, ?, ?, ?)
          `);
          
          items.forEach(item => {
            const itemId = uuidv4();
            const quantity = parseFloat(item.quantity) || 0;
            const unitPrice = parseFloat(item.unitPrice) || 0;
            const taxRate = parseFloat(item.taxRate) || 0;
            
            try {
              insertItemStmt.run(
                itemId, id, item.description, quantity, unitPrice, taxRate,
                function(err) {
                  if (err) {
                    console.error('Error adding quote item:', err);
                    db.run('ROLLBACK');
                    insertItemStmt.finalize();
                    return res.status(500).json({ error: `Error adding quote item: ${err.message}` });
                  }
                  
                  itemsInserted++;
                  
                  // If all items have been inserted, commit and send response
                  if (itemsInserted === itemsToInsert) {
                    insertItemStmt.finalize();
                    
                    db.run('COMMIT', err => {
                      if (err) {
                        console.error('Error committing transaction:', err);
                        db.run('ROLLBACK');
                        return res.status(500).json({ error: 'Error committing transaction' });
                      }
                      
                      const newQuote = {
                        id,
                        number: quoteNumber,
                        date,
                        clientId,
                        items: items.map((item, index) => ({
                          id: uuidv4(), // Just for response
                          quoteId: id,
                          description: item.description,
                          quantity: parseFloat(item.quantity) || 0,
                          unitPrice: parseFloat(item.unitPrice) || 0,
                          taxRate: parseFloat(item.taxRate) || 0
                        })),
                        notes: notes || '',
                        status,
                        subtotal,
                        tax: taxAmount,
                        total,
                        totalHT: subtotal, // Add for compatibility
                        totalTTC: total,   // Add for compatibility
                        createdAt,
                        validUntil,
                        enterpriseId: effectiveEnterpriseId
                      };
                      
                      console.log('Quote created successfully');
                      res.status(201).json(newQuote);
                    });
                  }
                }
              );
            } catch (e) {
              console.error('Error in prepared statement:', e);
              db.run('ROLLBACK');
              insertItemStmt.finalize();
              return res.status(500).json({ error: `Error in prepared statement: ${e.message}` });
            }
          });
        }
      );
    });
  });
});

// Archive a quote (simplified update for archiving only)
router.put('/:id/archive', verifyToken, (req, res) => {
  const { id } = req.params;
  
  // First check if the quote exists and user has access to it
  const query = req.user.role === 'superadmin'
    ? 'SELECT * FROM quotes WHERE id = ?'
    : 'SELECT * FROM quotes WHERE id = ? AND enterpriseId = ?';
  
  const params = req.user.role === 'superadmin'
    ? [id]
    : [id, req.user.enterpriseId];
  
  db.get(query, params, (err, quote) => {
    if (err) {
      console.error('Error fetching quote:', err);
      return res.status(500).json({ error: 'Error fetching quote' });
    }
    
    if (!quote) {
      return res.status(404).json({ error: 'Quote not found or access denied' });
    }
    
    // Update just the archive status
    db.run(
      'UPDATE quotes SET archived = ?, status = ? WHERE id = ?',
      [true, 'archived', id],
      function(err) {
        if (err) {
          console.error('Error archiving quote:', err);
          return res.status(500).json({ error: 'Error archiving quote' });
        }
        
        res.json({ success: true, message: 'Quote archived successfully' });
      }
    );
  });
});

// Update a quote
router.put('/:id', verifyToken, (req, res) => {
  const { id } = req.params;
  const { clientId, date, validUntil, status, totalHT, totalTTC, notes, items, archived } = req.body;
  
  // Check if this is just an archive operation
  if (archived !== undefined && Object.keys(req.body).length <= 3) {
    // Use the archive endpoint instead
    return res.redirect(307, `/quotes/${id}/archive`);
  }
  
  // First, check if the quote exists and user has access to it
  const query = req.user.role === 'superadmin'
    ? 'SELECT * FROM quotes WHERE id = ?'
    : 'SELECT * FROM quotes WHERE id = ? AND enterpriseId = ?';
  
  const params = req.user.role === 'superadmin'
    ? [id]
    : [id, req.user.enterpriseId];
  
  db.get(query, params, (err, quote) => {
    if (err) {
      console.error('Error fetching quote:', err);
      return res.status(500).json({ error: 'Error fetching quote' });
    }
    
    if (!quote) {
      return res.status(404).json({ error: 'Quote not found or access denied' });
    }
    
    // If updating client, verify it belongs to the same enterprise as the quote
    if (clientId && clientId !== quote.clientId) {
      db.get('SELECT * FROM clients WHERE id = ? AND enterpriseId = ?', [clientId, quote.enterpriseId], (err, client) => {
        if (err) {
          console.error('Error checking client:', err);
          return res.status(500).json({ error: 'Error checking client' });
        }
        
        if (!client) {
          return res.status(400).json({ error: 'Client not found or belongs to a different enterprise' });
        }
        
        // Continue with the update now that client is verified
        performUpdate();
      });
    } else {
      // No client change or no client specified, continue with update
      performUpdate();
    }
    
    function performUpdate() {
      // Begin transaction
      db.serialize(() => {
        db.run('BEGIN TRANSACTION');
        
        // Calculate subtotal and tax
        const subtotal = parseFloat(totalHT) || 0;
        const total = parseFloat(totalTTC) || 0;
        const taxAmount = total - subtotal;
        
        // Update the quote
        db.run(
          `UPDATE quotes SET 
            date = ?, 
            clientId = ?, 
            notes = ?, 
            status = ?,
            subtotal = ?,
            tax = ?,
            total = ?,
            validUntil = ?
          WHERE id = ?`,
          [
            date, 
            clientId, 
            notes || '', 
            status,
            subtotal,
            taxAmount,
            total,
            validUntil,
            id
          ],
          function(err) {
            if (err) {
              console.error('Error updating quote:', err);
              db.run('ROLLBACK');
              return res.status(500).json({ error: 'Error updating quote' });
            }
            
            // If no items to update, commit and return
            if (!items || !Array.isArray(items) || items.length === 0) {
              db.run('COMMIT', function(err) {
                if (err) {
                  console.error('Error committing transaction:', err);
                  db.run('ROLLBACK');
                  return res.status(500).json({ error: 'Error updating quote' });
                }
                
                // Return the updated quote
                const updatedQuote = {
                  id,
                  number: quote.number,
                  date,
                  clientId,
                  notes: notes || '',
                  status,
                  subtotal,
                  tax: taxAmount,
                  total,
                  items: [], // No items to include
                  totalHT,
                  totalTTC,
                  createdAt: quote.createdAt,
                  validUntil
                };
                
                res.json(updatedQuote);
              });
              return;
            }
            
            // Delete existing items
            db.run('DELETE FROM quote_items WHERE quoteId = ?', [id], function(err) {
              if (err) {
                console.error('Error deleting quote items:', err);
                db.run('ROLLBACK');
                return res.status(500).json({ error: 'Error updating quote items' });
              }
              
              // Insert new items
              const insertItemStmt = db.prepare(`
                INSERT INTO quote_items (id, quoteId, description, quantity, unitPrice, taxRate)
                VALUES (?, ?, ?, ?, ?, ?)
              `);
              
              let itemsProcessed = 0;
              const newItems = [];
              
              items.forEach(item => {
                const itemId = uuidv4();
                const quantity = parseFloat(item.quantity) || 0;
                const unitPrice = parseFloat(item.unitPrice) || 0;
                const taxRate = parseFloat(item.taxRate) || 0;
                
                insertItemStmt.run(
                  itemId, id, item.description, quantity, unitPrice, taxRate,
                  function(err) {
                    if (err) {
                      console.error('Error inserting quote item:', err);
                      db.run('ROLLBACK');
                      insertItemStmt.finalize();
                      return res.status(500).json({ error: 'Error inserting quote item' });
                    }
                    
                    newItems.push({
                      id: itemId,
                      quoteId: id,
                      description: item.description,
                      quantity,
                      unitPrice,
                      taxRate
                    });
                    
                    itemsProcessed++;
                    
                    // If all items are processed, commit and return
                    if (itemsProcessed === items.length) {
                      insertItemStmt.finalize();
                      
                      db.run('COMMIT', function(err) {
                        if (err) {
                          console.error('Error committing transaction:', err);
                          db.run('ROLLBACK');
                          return res.status(500).json({ error: 'Error updating quote' });
                        }
                        
                        // Return the updated quote with items
                        const updatedQuote = {
                          id,
                          number: quote.number,
                          date,
                          clientId,
                          notes: notes || '',
                          status,
                          subtotal,
                          tax: taxAmount,
                          total,
                          items: newItems,
                          totalHT,
                          totalTTC,
                          createdAt: quote.createdAt,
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
    }
  });
});

// Delete a quote
router.delete('/:id', verifyToken, (req, res) => {
  const { id } = req.params;
  
  // First check if the quote exists and user has access to it
  const query = req.user.role === 'superadmin'
    ? 'SELECT * FROM quotes WHERE id = ?'
    : 'SELECT * FROM quotes WHERE id = ? AND enterpriseId = ?';
  
  const params = req.user.role === 'superadmin'
    ? [id]
    : [id, req.user.enterpriseId];
  
  db.get(query, params, (err, quote) => {
    if (err) {
      console.error('Error checking quote:', err);
      return res.status(500).json({ error: 'Error deleting quote' });
    }
    
    if (!quote) {
      return res.status(404).json({ error: 'Quote not found or access denied' });
    }
    
    // First delete items
    db.run('DELETE FROM quote_items WHERE quoteId = ?', [id], function(err) {
      if (err) {
        console.error('Error deleting quote items:', err);
        return res.status(500).json({ error: 'Error deleting quote items' });
      }
      
      // Then delete quote
      db.run('DELETE FROM quotes WHERE id = ?', [id], function(err) {
        if (err) {
          console.error('Error deleting quote:', err);
          return res.status(500).json({ error: 'Error deleting quote' });
        }
        
        res.json({ message: 'Quote deleted successfully' });
      });
    });
  });
});

module.exports = router;
