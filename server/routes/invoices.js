const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');
const { db, addAuditLog } = require('../database/db');
const jwt = require('jsonwebtoken');

/**
 * Invoice routes using shared types
 * Note: In a JavaScript file, we can't directly use the TypeScript types at runtime,
 * but we can document with JSDoc to get type checking in editors that support it.
 */

/**
 * @typedef {import('@bizsecure/shared').Invoice} Invoice
 * @typedef {import('@bizsecure/shared').InvoiceItem} InvoiceItem
 */

// Middleware to verify JWT token
const verifyToken = (req, res, next) => {
  const authHeader = req.headers.authorization;
  
  if (!authHeader) {
    return res.status(401).json({ message: 'No token provided' });
  }
  
  const token = authHeader.split(' ')[1];
  
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key');
    req.user = decoded;
    next();
  } catch (error) {
    return res.status(401).json({ message: 'Invalid token' });
  }
};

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

/**
 * Get all invoices (filtered by enterprise for non-superadmins)
 * @returns {Invoice[]} List of invoices
 */
router.get('/', verifyToken, (req, res) => {
  // First, determine if we're filtering by enterprise
  const queriedEnterpriseId = req.query.enterpriseId;
  
  // Logic for different user roles
  let query;
  let params = [];
  
  if (req.user.role === 'superadmin') {
    // Superadmin: can see all or filter by enterprise
    if (queriedEnterpriseId) {
      // Filter by specific enterprise if requested
      query = `
        SELECT 
          i.*, 
          c.name as clientName 
        FROM 
          invoices i 
        LEFT JOIN 
          clients c ON i.clientId = c.id
        WHERE 
          i.enterpriseId = ?
        ORDER BY 
          i.date DESC
      `;
      params = [queriedEnterpriseId];
      console.log('Superadmin filtering invoices by enterpriseId:', queriedEnterpriseId);
    } else {
      // No filter - get ALL invoices for superadmin
      query = `
        SELECT 
          i.*, 
          c.name as clientName 
        FROM 
          invoices i 
        LEFT JOIN 
          clients c ON i.clientId = c.id
        ORDER BY 
          i.date DESC
      `;
      console.log('Superadmin getting all invoices');
    }
  } else {
    // Regular user or admin: must filter by their enterprise
    query = `
      SELECT 
        i.*, 
        c.name as clientName 
      FROM 
        invoices i 
      LEFT JOIN 
        clients c ON i.clientId = c.id
      WHERE 
        i.enterpriseId = ?
      ORDER BY 
        i.date DESC
    `;
    params = [req.user.enterpriseId];
    console.log('User/Admin filtering invoices by their enterpriseId:', req.user.enterpriseId);
  }
  
  db.all(query, params, (err, invoices) => {
    if (err) {
      console.error('Error fetching invoices:', err);
      return res.status(500).json({ error: 'Error fetching invoices' });
    }
    
    console.log(`Found ${invoices.length} invoices matching criteria`);
    
    // Add compatibility fields for frontend
    const enhancedInvoices = invoices.map(invoice => ({
      ...invoice,
      // Make sure we have both naming conventions
      totalHT: invoice.totalHT || invoice.subtotal || 0,
      totalTTC: invoice.totalTTC || invoice.total || 0,
      subtotal: invoice.subtotal || invoice.totalHT || 0,
      total: invoice.total || invoice.totalTTC || 0
    }));
    
    // Log the access for audit
    addAuditLog(
      'INVOICES_ACCESSED',
      req.user.id,
      null,
      'INVOICES',
      { count: enhancedInvoices.length },
      req.ip
    );
    
    res.json(enhancedInvoices);
  });
});

// Get a specific invoice (with enterprise check)
router.get('/:id', verifyToken, (req, res) => {
  const { id } = req.params;
  // Allow explicit enterpriseId from query params to override user's enterpriseId
  const enterpriseIdFromQuery = req.query.enterpriseId;
  const enterpriseIdFromUser = req.user.role !== 'superadmin' ? req.user.enterpriseId : null;
  const enterpriseIdFilter = enterpriseIdFromQuery || enterpriseIdFromUser;
  
  console.log(`GET /invoices/${id} - Enterprise ID from query:`, enterpriseIdFromQuery);
  console.log(`GET /invoices/${id} - User's enterpriseId:`, enterpriseIdFromUser);
  console.log(`GET /invoices/${id} - Final enterpriseId filter:`, enterpriseIdFilter);
  
  let query = 'SELECT i.*, c.name as clientName FROM invoices i LEFT JOIN clients c ON i.clientId = c.id WHERE i.id = ?';
  let params = [id];
  
  // If enterpriseId is provided, add it to the filter for security
  if (enterpriseIdFilter) {
    query += ' AND i.enterpriseId = ?';
    params.push(enterpriseIdFilter);
    console.log('Filtering invoice by enterpriseId:', enterpriseIdFilter);
  } else if (req.user.role !== 'superadmin') {
    // If user is not superadmin and has no enterpriseId, deny access
    console.error('Non-superadmin user without enterpriseId tried to access invoice');
    return res.status(403).json({ error: 'Not authorized to access this invoice' });
  } else {
    console.log('No enterpriseId filter for superadmin');
  }
  
  db.get(query, params, async (err, invoice) => {
    if (err) {
      console.error('Error fetching invoice:', err);
      return res.status(500).json({ error: 'Error fetching invoice' });
    }
    
    if (!invoice) {
      console.log(`Invoice not found with ID ${id}${enterpriseIdFilter ? ` and enterpriseId ${enterpriseIdFilter}` : ''}`);
      return res.status(404).json({ error: 'Invoice not found' });
    }
    
    console.log(`Found invoice ${id}`);
    
    try {
      const items = await getInvoiceItems(id);
      
      // Enhance the invoice with items
      invoice.items = items;
      
      // Add compatibility fields for frontend
      invoice.totalHT = invoice.subtotal || 0;
      invoice.totalTTC = invoice.total || 0;
      
      // Add audit log
      addAuditLog(
        'INVOICE_VIEWED',
        req.user.id,
        id,
        'INVOICE',
        { invoiceNumber: invoice.number },
        req.ip
      );
      
      res.json(invoice);
    } catch (error) {
      console.error('Error fetching invoice items:', error);
      return res.status(500).json({ error: 'Error fetching invoice items' });
    }
  });
});

// Create a new invoice
router.post('/', verifyToken, (req, res) => {
  console.log('POST /invoices - Request body:', JSON.stringify(req.body, null, 2));
  
  const {
    clientId,
    date,
    dueDate,
    status,
    items,
    totalHT,
    totalTTC,
    notes,
    quoteId,
    quoteRef,
    number,
    enterpriseId
  } = req.body;
  
  // Check user permissions unless superadmin
  if (req.user.role !== 'superadmin') {
    // Use the enterpriseId from request if present, or default to user's enterpriseId
    const userEnterpriseId = req.user.enterpriseId;
    
    // Ensure user is associated with an enterprise
    if (!userEnterpriseId) {
      console.error('User without enterpriseId tried to create invoice:', req.user.id);
      return res.status(403).json({ error: 'No enterprise associated with user' });
    }
    
    // If enterpriseId is provided in request, ensure it matches user's enterpriseId
    if (enterpriseId && enterpriseId !== userEnterpriseId) {
      console.error(`User attempted to create invoice for different enterprise. User: ${userEnterpriseId}, Request: ${enterpriseId}`);
      return res.status(403).json({ error: 'Not authorized to create invoice for this enterprise' });
    }
  }
  
  // Validate required fields
  if (!clientId || !date || !dueDate || !items || !status) {
    console.error('Missing required fields for invoice creation');
    console.log('clientId:', clientId);
    console.log('date:', date);
    console.log('dueDate:', dueDate);
    console.log('items:', items ? `${items.length} items` : 'missing');
    console.log('status:', status);
    return res.status(400).json({ error: 'Missing required fields' });
  }
  
  // Check if items array is valid
  if (!Array.isArray(items) || items.length === 0) {
    console.error('Items must be a non-empty array');
    return res.status(400).json({ error: 'Items must be a non-empty array' });
  }
  
  // Use user's enterpriseId if none provided in request
  const effectiveEnterpriseId = enterpriseId || req.user.enterpriseId;
  if (!effectiveEnterpriseId) {
    console.error('No enterpriseId available for invoice creation');
    return res.status(400).json({ error: 'Enterprise ID is required' });
  }
  
  console.log(`Creating invoice for enterprise: ${effectiveEnterpriseId}`);
  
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
    
    // Generate invoice number if not provided
    const invoiceNumber = number || `INV-${Date.now().toString().substring(5)}`;
    
    // Calculate subtotal and tax from totalHT and totalTTC if needed
    const subtotal = totalHT || 0;
    const total = totalTTC || 0;
    const taxAmount = total - subtotal;
    
    // Create a new unique invoice ID
    const id = uuidv4();
    const createdAt = new Date().toISOString();
    
    console.log(`Invoice ID: ${id}, Number: ${invoiceNumber}`);
    
    // Begin transaction
    db.serialize(() => {
      db.run('BEGIN TRANSACTION');
      
      // Insert invoice
      const insertInvoiceSql = `
        INSERT INTO invoices (
          id, number, clientId, date, dueDate, status, 
          subtotal, tax, total, notes, quoteId, enterpriseId, createdAt
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `;
      
      db.run(
        insertInvoiceSql,
        [
          id, invoiceNumber, clientId, date, dueDate, status,
          subtotal, taxAmount, total, notes || '', quoteId || null, effectiveEnterpriseId, createdAt
        ],
        function(err) {
          if (err) {
            console.error('Error creating invoice:', err);
            db.run('ROLLBACK');
            return res.status(500).json({ error: `Error creating invoice: ${err.message}` });
          }
          
          console.log('Invoice record created, adding items...');
          
          // Insert invoice items
          let itemsInserted = 0;
          
          // Create a prepared statement for better performance
          const insertItemStmt = db.prepare(`
            INSERT INTO invoice_items (
              id, invoiceId, description, quantity, unitPrice, tax, amount
            ) VALUES (?, ?, ?, ?, ?, ?, ?)
          `);
          
          items.forEach(item => {
            const itemId = uuidv4();
            const quantity = parseFloat(item.quantity) || 0;
            const unitPrice = parseFloat(item.unitPrice) || 0;
            const taxRate = parseFloat(item.taxRate) || 0;
            const amount = quantity * unitPrice;
            
            try {
              insertItemStmt.run(
                itemId, id, item.description, quantity, unitPrice, taxRate, amount,
                function(err) {
                  if (err) {
                    console.error('Error inserting invoice item:', err);
                    db.run('ROLLBACK');
                    return res.status(500).json({ error: `Error inserting invoice item: ${err.message}` });
                  }
                  
                  itemsInserted++;
                  
                  // If all items have been inserted, commit and send response
                  if (itemsInserted === items.length) {
                    insertItemStmt.finalize();
                    
                    db.run('COMMIT', err => {
                      if (err) {
                        console.error('Error committing transaction:', err);
                        db.run('ROLLBACK');
                        return res.status(500).json({ error: 'Error committing transaction' });
                      }
                      
                      // Create response object
                      const responseData = {
                        id,
                        number: invoiceNumber,
                        clientId,
                        date,
                        dueDate,
                        status,
                        subtotal,
                        tax: taxAmount,
                        total,
                        notes: notes || '',
                        quoteId: quoteId || null,
                        quoteRef: quoteRef || null,
                        enterpriseId: effectiveEnterpriseId,
                        createdAt,
                        items: items.map(item => ({
                          id: uuidv4(), // Just for response
                          invoiceId: id,
                          description: item.description,
                          quantity: parseFloat(item.quantity) || 0,
                          unitPrice: parseFloat(item.unitPrice) || 0,
                          taxRate: parseFloat(item.taxRate) || 0,
                          amount: (parseFloat(item.quantity) || 0) * (parseFloat(item.unitPrice) || 0)
                        }))
                      };
                      
                      // Add audit log
                      addAuditLog(
                        'INVOICE_CREATED',
                        req.user.id,
                        id,
                        'INVOICE',
                        { 
                          invoiceNumber,
                          clientId,
                          enterpriseId: effectiveEnterpriseId
                        },
                        req.ip
                      );
                      
                      console.log('Invoice created successfully');
                      res.status(201).json(responseData);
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

// Archive an invoice (simplified update for archiving only)
router.put('/:id/archive', verifyToken, (req, res) => {
  const { id } = req.params;
  
  // First check if the invoice exists
  db.get('SELECT * FROM invoices WHERE id = ?', [id], (err, invoice) => {
    if (err) {
      console.error('Error fetching invoice:', err);
      return res.status(500).json({ error: 'Error fetching invoice' });
    }
    
    if (!invoice) {
      return res.status(404).json({ error: 'Invoice not found' });
    }
    
    // Check if user has permission
    if (req.user.role !== 'superadmin' && invoice.enterpriseId !== req.user.enterpriseId) {
      return res.status(403).json({ error: 'Not authorized to archive this invoice' });
    }
    
    // Update just the archive status and status fields
    db.run(
      'UPDATE invoices SET archived = ?, status = ? WHERE id = ?',
      [true, 'archived', id],
      function(err) {
        if (err) {
          console.error('Error archiving invoice:', err);
          return res.status(500).json({ error: 'Error archiving invoice' });
        }
        
        // Add audit log
        addAuditLog(
          'INVOICE_ARCHIVED',
          req.user.id,
          id,
          'INVOICE',
          { invoiceNumber: invoice.number },
          req.ip
        );
        
        res.json({ success: true, message: 'Invoice archived successfully' });
      }
    );
  });
});

// Update an invoice
router.put('/:id', verifyToken, (req, res) => {
  const { id } = req.params;
  const { 
    clientId, 
    date, 
    dueDate, 
    status, 
    totalHT, 
    totalTTC, 
    notes, 
    items,
    archived
  } = req.body;
  
  // Check if this is just an archive operation
  if (archived !== undefined && Object.keys(req.body).length <= 3) {
    // Use the archive endpoint instead
    return res.redirect(307, `/invoices/${id}/archive`);
  }
  
  // First, check if the invoice exists
  db.get('SELECT * FROM invoices WHERE id = ?', [id], (err, invoice) => {
    if (err) {
      console.error('Error fetching invoice:', err);
      return res.status(500).json({ error: 'Error fetching invoice' });
    }
    
    if (!invoice) {
      return res.status(404).json({ error: 'Invoice not found' });
    }
    
    // Check if user has permission
    if (req.user.role !== 'superadmin' && invoice.enterpriseId !== req.user.enterpriseId) {
      return res.status(403).json({ error: 'Not authorized to update this invoice' });
    }
    
    // Begin transaction
    db.serialize(() => {
      db.run('BEGIN TRANSACTION');
      
      // Update the invoice with correct field mapping for database
      const updateSQL = `
        UPDATE invoices 
        SET clientId = ?, 
            date = ?, 
            dueDate = ?, 
            status = ?, 
            subtotal = ?, 
            tax = ?, 
            total = ?, 
            notes = ? 
        WHERE id = ?
      `;
      
      const taxAmount = totalTTC - totalHT;
      
      db.run(
        updateSQL,
        [
          clientId, 
          date, 
          dueDate, 
          status, 
          totalHT,    // Map to subtotal
          taxAmount,  // Calculate tax amount
          totalTTC,   // Map to total
          notes || '',
          id
        ],
        function(err) {
          if (err) {
            console.error('Error updating invoice:', err);
            db.run('ROLLBACK');
            return res.status(500).json({ error: 'Error updating invoice' });
          }
          
          // If no items provided, return updated invoice
          if (!items || !Array.isArray(items)) {
            // Log invoice update
            addAuditLog(
              'INVOICE_UPDATED',
              req.user.id,
              id,
              'INVOICE',
              { 
                invoiceNumber: invoice.number,
                clientId,
                enterpriseId: invoice.enterpriseId
              },
              req.ip
            );
            
            return res.json({
              id,
              number: invoice.number,
              clientId,
              date,
              dueDate: dueDate || null,
              status: status || 'draft',
              totalHT,
              totalTTC,
              createdAt: invoice.createdAt,
              quoteId: invoice.quoteId,
              paymentMethod: invoice.paymentMethod,
              paymentDate: invoice.paymentDate,
              enterpriseId: invoice.enterpriseId,
              items: []
            });
          }
          
          // Delete existing items
          db.run('DELETE FROM invoice_items WHERE invoiceId = ?', [id], function(err) {
            if (err) {
              console.error('Error deleting existing invoice items:', err);
              db.run('ROLLBACK');
              return res.status(500).json({ error: 'Error updating invoice items' });
            }
            
            // Insert new items
            if (items.length === 0) {
              // Log invoice update with items deleted
              addAuditLog(
                'INVOICE_UPDATED',
                req.user.id,
                id,
                'INVOICE',
                { 
                  invoiceNumber: invoice.number,
                  clientId,
                  enterpriseId: invoice.enterpriseId,
                  itemsDeleted: true
                },
                req.ip
              );
              
              return res.json({
                id,
                number: invoice.number,
                clientId,
                date,
                dueDate: dueDate || null,
                status: status || 'draft',
                totalHT,
                totalTTC,
                createdAt: invoice.createdAt,
                quoteId: invoice.quoteId,
                paymentMethod: invoice.paymentMethod,
                paymentDate: invoice.paymentDate,
                enterpriseId: invoice.enterpriseId,
                items: []
              });
            }
            
            let insertedItems = 0;
            const invoiceItems = [];
            
            for (const item of items) {
              const itemId = uuidv4();
              
              db.run(
                'INSERT INTO invoice_items (id, invoiceId, description, quantity, unitPrice, taxRate) VALUES (?, ?, ?, ?, ?, ?)',
                [
                  itemId, id, item.description, item.quantity, item.unitPrice, item.taxRate
                ],
                function(itemErr) {
                  if (itemErr) {
                    console.error('Error inserting invoice item:', itemErr);
                    db.run('ROLLBACK');
                    return res.status(500).json({ error: 'Error inserting invoice item' });
                  } else {
                    invoiceItems.push({
                      id: itemId,
                      invoiceId: id,
                      description: item.description,
                      quantity: item.quantity,
                      unitPrice: item.unitPrice,
                      taxRate: item.taxRate
                    });
                  }
                  
                  insertedItems++;
                  
                  // Return once all items are processed
                  if (insertedItems === items.length) {
                    // Log invoice update with new items
                    addAuditLog(
                      'INVOICE_UPDATED',
                      req.user.id,
                      id,
                      'INVOICE',
                      { 
                        invoiceNumber: invoice.number,
                        clientId,
                        enterpriseId: invoice.enterpriseId,
                        itemCount: items.length
                      },
                      req.ip
                    );
                    
                    res.json({
                      id,
                      number: invoice.number,
                      clientId,
                      date,
                      dueDate: dueDate || null,
                      status: status || 'draft',
                      totalHT,
                      totalTTC,
                      createdAt: invoice.createdAt,
                      quoteId: invoice.quoteId,
                      paymentMethod: invoice.paymentMethod,
                      paymentDate: invoice.paymentDate,
                      enterpriseId: invoice.enterpriseId,
                      items: invoiceItems
                    });
                  }
                }
              );
            }
          });
        }
      );
    });
  });
});

// Delete an invoice (with enterprise check)
router.delete('/:id', verifyToken, (req, res) => {
  const { id } = req.params;
  
  // Check if invoice exists and belongs to user's enterprise (for non-superadmins)
  const checkQuery = req.user.role === 'superadmin'
    ? 'SELECT * FROM invoices WHERE id = ?'
    : 'SELECT * FROM invoices WHERE id = ? AND enterpriseId = ?';
  
  const checkParams = req.user.role === 'superadmin'
    ? [id]
    : [id, req.user.enterpriseId];
  
  db.get(checkQuery, checkParams, (err, invoice) => {
    if (err) {
      console.error('Error checking invoice:', err);
      return res.status(500).json({ error: 'Error deleting invoice' });
    }
    
    if (!invoice) {
      return res.status(404).json({ error: 'Invoice not found or access denied' });
    }
    
    // First delete items
    db.run('DELETE FROM invoice_items WHERE invoiceId = ?', [id], function(err) {
      if (err) {
        console.error('Error deleting invoice items:', err);
        return res.status(500).json({ error: 'Error deleting invoice items' });
      }
      
      // Then delete invoice
      db.run('DELETE FROM invoices WHERE id = ?', [id], function(err) {
        if (err) {
          console.error('Error deleting invoice:', err);
          return res.status(500).json({ error: 'Error deleting invoice' });
        }
        
        // Log invoice deletion
        addAuditLog(
          'INVOICE_DELETED',
          req.user.id,
          id,
          'INVOICE',
          { 
            invoiceNumber: invoice.number,
            clientId: invoice.clientId,
            enterpriseId: invoice.enterpriseId
          },
          req.ip
        );
        
        res.json({ message: 'Invoice deleted successfully' });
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
     // const invoiceNumber = `FACT-${new Date().getFullYear()}-${Math.floor(Math.random() * 10000).toString().padStart(4, '0')}`;
      const createdAt = new Date().toISOString();
      
      // Begin transaction
      db.serialize(() => {
        db.run('BEGIN TRANSACTION');
        
        // Insert invoice
        db.run(
          'INSERT INTO invoices (id, number, date, dueDate, clientId, notes, status, totalHT, totalTTC, createdAt, quoteId) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
          [id, number, invoiceData.date, dueDate, quote.clientId, quote.notes, 'draft', quote.totalHT, quote.totalTTC, createdAt, quoteId],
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
                          number: number,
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
