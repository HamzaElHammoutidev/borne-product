const { db } = require('../database/db');
const { v4: uuidv4 } = require('uuid');
const bcrypt = require('bcryptjs');

// Helper to hash passwords
async function hashPassword(password) {
  return await bcrypt.hash(password, 10);
}

// Delete existing data
function clearData() {
  console.log('Clearing existing data...');
  return new Promise((resolve, reject) => {
    db.serialize(() => {
      db.run('DELETE FROM invoice_items');
      db.run('DELETE FROM invoices');
      db.run('DELETE FROM quote_items');
      db.run('DELETE FROM quotes');
      db.run('DELETE FROM clients');
      db.run('DELETE FROM numbering_sequences');
      db.run('DELETE FROM users'); // Preserve super admin
      db.run('DELETE FROM enterprises', function(err) {
        if (err) {
          reject(err);
        } else {
          resolve();
        }
      });
    });
  });
}

// Seed enterprises
async function seedEnterprises() {
  console.log('Seeding enterprises...');
  const enterprises = [
    {
      id: uuidv4(),
      name: 'ABC Consulting',
      address: '123 Business Ave, Suite 100, New York, NY 10001',
      phone: '+1-212-555-0123',
      email: 'info@abcconsulting.com',
      website: 'www.abcconsulting.com',
      taxId: 'TAX123456',
      ice: 'ICE987654',
      rc: 'RC123789',
      createdAt: new Date().toISOString()
    },
    {
      id: uuidv4(),
      name: 'XYZ Solutions',
      address: '456 Tech Blvd, San Francisco, CA 94105',
      phone: '+1-415-555-0123',
      email: 'info@xyzsolutions.com',
      website: 'www.xyzsolutions.com',
      taxId: 'TAX789012',
      ice: 'ICE456789',
      rc: 'RC456123',
      createdAt: new Date().toISOString()
    }
  ];

  // Insert enterprises
  for (const enterprise of enterprises) {
    await new Promise((resolve, reject) => {
      db.run(
        'INSERT INTO enterprises (id, name, address, phone, email, website, taxId, ice, rc, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [
          enterprise.id, enterprise.name, enterprise.address, enterprise.phone, 
          enterprise.email, enterprise.website, enterprise.taxId, enterprise.ice, 
          enterprise.rc, enterprise.createdAt
        ],
        function(err) {
          if (err) {
            reject(err);
          } else {
            resolve();
          }
        }
      );
    });
  }
  return enterprises;
}

// Seed users
async function seedUsers(enterprises) {
  console.log('Seeding users...');
  const users = [
    // Super Admin with access to all enterprises
    {
      id: uuidv4(),
      name: 'Super Admin',
      email: 'superadmin@bizsecure.com',
      password: await hashPassword('superadmin123'),
      role: 'superadmin',
      createdAt: new Date().toISOString()
    },
    // Admin for ABC Consulting
    {
      id: uuidv4(),
      name: 'John Admin',
      email: 'admin@abcconsulting.com',
      password: await hashPassword('password123'),
      role: 'admin',
      createdAt: new Date().toISOString()
    },
    // User for ABC Consulting
    {
      id: uuidv4(),
      name: 'Alice User',
      email: 'alice@abcconsulting.com',
      password: await hashPassword('password123'),
      role: 'user',
      createdAt: new Date().toISOString()
    },
    // Admin for XYZ Solutions
    {
      id: uuidv4(),
      name: 'Jane Admin',
      email: 'admin@xyzsolutions.com',
      password: await hashPassword('password123'),
      role: 'admin',
      createdAt: new Date().toISOString()
    },
    // User for XYZ Solutions
    {
      id: uuidv4(),
      name: 'Bob User',
      email: 'bob@xyzsolutions.com',
      password: await hashPassword('password123'),
      role: 'user',
      createdAt: new Date().toISOString()
    }
  ];

  const userIds = [];
  
  // Insert users
  for (const user of users) {
    await new Promise((resolve, reject) => {
      db.run(
        'INSERT INTO users (id, name, email, password, role, createdAt) VALUES (?, ?, ?, ?, ?, ?)',
        [
          user.id, user.name, user.email, user.password, user.role, 
          user.createdAt
        ],
        function(err) {
          if (err) {
            reject(err);
          } else {
            userIds.push({
              id: user.id,
              email: user.email,
              role: user.role
            });
            resolve();
          }
        }
      );
    });
  }

  // Create user-enterprise associations
  let superAdminId = null;
  
  for (const user of userIds) {
    if (user.role === 'superadmin') {
      superAdminId = user.id;
      
      // Give super admin access to all enterprises
      for (const enterprise of enterprises) {
        await new Promise((resolve, reject) => {
          db.run(
            'INSERT INTO user_enterprises (userId, enterpriseId, createdAt) VALUES (?, ?, ?)',
            [
              user.id, enterprise.id, new Date().toISOString()
            ],
            function(err) {
              if (err) {
                reject(err);
              } else {
                resolve();
              }
            }
          );
        });
      }
      console.log(`Super admin created with access to all enterprises: ${user.email}`);
    } else if (user.email.includes('abcconsulting.com')) {
      // Associate ABC Consulting users with their enterprise
      await new Promise((resolve, reject) => {
        db.run(
          'INSERT INTO user_enterprises (userId, enterpriseId, createdAt) VALUES (?, ?, ?)',
          [
            user.id, enterprises[0].id, new Date().toISOString()
          ],
          function(err) {
            if (err) {
              reject(err);
            } else {
              resolve();
            }
          }
        );
      });
    } else if (user.email.includes('xyzsolutions.com')) {
      // Associate XYZ Solutions users with their enterprise
      await new Promise((resolve, reject) => {
        db.run(
          'INSERT INTO user_enterprises (userId, enterpriseId, createdAt) VALUES (?, ?, ?)',
          [
            user.id, enterprises[1].id, new Date().toISOString()
          ],
          function(err) {
            if (err) {
              reject(err);
            } else {
              resolve();
            }
          }
        );
      });
    }
  }
  
  return userIds;
}

// Seed clients
async function seedClients(enterprises) {
  console.log('Seeding clients...');
  const clients = [
    // Clients for ABC Consulting
    {
      id: uuidv4(),
      name: 'Client Corp A',
      ice: 'ICE111222',
      rc: 'RC333444',
      address: '789 Client St, Boston, MA 02108',
      email: 'contact@clientcorpa.com',
      phone: '+1-617-555-0123',
      enterpriseId: enterprises[0].id,
      createdAt: new Date().toISOString()
    },
    {
      id: uuidv4(),
      name: 'Client Corp B',
      ice: 'ICE222333',
      rc: 'RC444555',
      address: '101 Client Ave, Chicago, IL 60601',
      email: 'contact@clientcorpb.com',
      phone: '+1-312-555-0123',
      enterpriseId: enterprises[0].id,
      createdAt: new Date().toISOString()
    },
    // Clients for XYZ Solutions
    {
      id: uuidv4(),
      name: 'Tech Giants Inc',
      ice: 'ICE333444',
      rc: 'RC555666',
      address: '202 Tech Park, Seattle, WA 98101',
      email: 'info@techgiants.com',
      phone: '+1-206-555-0123',
      enterpriseId: enterprises[1].id,
      createdAt: new Date().toISOString()
    },
    {
      id: uuidv4(),
      name: 'Digital Innovations LLC',
      ice: 'ICE444555',
      rc: 'RC666777',
      address: '303 Innovation Blvd, Austin, TX 78701',
      email: 'contact@digitalinnovations.com',
      phone: '+1-512-555-0123',
      enterpriseId: enterprises[1].id,
      createdAt: new Date().toISOString()
    }
  ];

  // Insert clients
  for (const client of clients) {
    await new Promise((resolve, reject) => {
      db.run(
        'INSERT INTO clients (id, name, ice, rc, address, email, phone, enterpriseId, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [
          client.id, client.name, client.ice, client.rc, client.address, 
          client.email, client.phone, client.enterpriseId, client.createdAt
        ],
        function(err) {
          if (err) {
            reject(err);
          } else {
            resolve();
          }
        }
      );
    });
  }
  return clients;
}

// Seed numbering sequences
async function seedNumberingSequences(enterprises) {
  console.log('Seeding numbering sequences...');
  
  const sequences = [];
  
  for (const enterprise of enterprises) {
    // Invoice sequence
    sequences.push({
      id: uuidv4(),
      type: 'invoice',
      prefix: 'INV',
      separator: '-',
      nextNumber: 1,
      paddingZeros: 5,
      resetYearly: true,
      enterpriseId: enterprise.id,
      createdAt: new Date().toISOString()
    });
    
    // Quote sequence
    sequences.push({
      id: uuidv4(),
      type: 'quote',
      prefix: 'QUO',
      separator: '-',
      nextNumber: 1,
      paddingZeros: 5,
      resetYearly: true,
      enterpriseId: enterprise.id,
      createdAt: new Date().toISOString()
    });
  }
  
  // Insert sequences
  for (const sequence of sequences) {
    await new Promise((resolve, reject) => {
      db.run(
        'INSERT INTO numbering_sequences (id, type, prefix, separator, nextNumber, paddingZeros, resetYearly, enterpriseId, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [
          sequence.id, sequence.type, sequence.prefix, sequence.separator, 
          sequence.nextNumber, sequence.paddingZeros, sequence.resetYearly ? 1 : 0, 
          sequence.enterpriseId, sequence.createdAt
        ],
        function(err) {
          if (err) {
            reject(err);
          } else {
            resolve();
          }
        }
      );
    });
  }
}

// Seed quotes and quote items
async function seedQuotes(clients) {
  console.log('Seeding quotes...');
  const quotes = [];
  
  // Create quotes for each client
  for (const client of clients) {
    const quoteId = uuidv4();
    const today = new Date();
    const validUntil = new Date();
    validUntil.setDate(today.getDate() + 30);
    
    const quote = {
      id: quoteId,
      number: `QUO-${Math.floor(Math.random() * 10000).toString().padStart(5, '0')}`,
      clientId: client.id,
      date: today.toISOString().split('T')[0],
      validUntil: validUntil.toISOString().split('T')[0],
      status: ['draft', 'sent', 'accepted', 'rejected'][Math.floor(Math.random() * 4)],
      subtotal: 0, // Will be calculated
      tax: 0, // Will be calculated
      total: 0, // Will be calculated
      notes: 'Demo quote created for testing purposes.',
      terms: 'Standard terms and conditions apply.',
      enterpriseId: client.enterpriseId,
      createdAt: today.toISOString()
    };
    
    // Create 2-4 items for this quote
    const items = [];
    const itemCount = Math.floor(Math.random() * 3) + 2;
    let subtotal = 0;
    
    for (let i = 0; i < itemCount; i++) {
      const quantity = Math.floor(Math.random() * 5) + 1;
      const unitPrice = Math.floor(Math.random() * 1000) + 100;
      const taxRate = 0.2; // 20% tax
      const amount = quantity * unitPrice;
      
      items.push({
        id: uuidv4(),
        quoteId: quoteId,
        description: `Service Item ${i+1}`,
        quantity: quantity,
        unitPrice: unitPrice,
        tax: taxRate,
        amount: amount
      });
      
      subtotal += amount;
    }
    
    // Calculate totals
    const taxAmount = subtotal * 0.2; // 20% tax
    quote.subtotal = subtotal;
    quote.tax = taxAmount;
    quote.total = subtotal + taxAmount;
    
    quotes.push({ quote, items });
  }
  
  // Insert quotes and items
  for (const { quote, items } of quotes) {
    await new Promise((resolve, reject) => {
      db.run(
        'INSERT INTO quotes (id, number, clientId, date, validUntil, status, subtotal, tax, total, notes, terms, enterpriseId, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [
          quote.id, quote.number, quote.clientId, quote.date, quote.validUntil,
          quote.status, quote.subtotal, quote.tax, quote.total, quote.notes,
          quote.terms, quote.enterpriseId, quote.createdAt
        ],
        function(err) {
          if (err) {
            reject(err);
          } else {
            const promises = items.map(item => {
              return new Promise((resolveItem, rejectItem) => {
                db.run(
                  'INSERT INTO quote_items (id, quoteId, description, quantity, unitPrice, tax, amount) VALUES (?, ?, ?, ?, ?, ?, ?)',
                  [
                    item.id, item.quoteId, item.description, item.quantity,
                    item.unitPrice, item.tax, item.amount
                  ],
                  function(err) {
                    if (err) {
                      rejectItem(err);
                    } else {
                      resolveItem();
                    }
                  }
                );
              });
            });
            
            Promise.all(promises)
              .then(() => resolve())
              .catch(err => reject(err));
          }
        }
      );
    });
  }
  
  return quotes;
}

// Seed invoices and invoice items (some based on quotes)
async function seedInvoices(quotes, clients) {
  console.log('Seeding invoices...');
  const invoices = [];
  
  // Convert some quotes to invoices
  for (const { quote, items } of quotes) {
    // 50% chance of creating an invoice from a quote
    if (Math.random() > 0.5 && quote.status === 'accepted') {
      const invoiceId = uuidv4();
      const today = new Date();
      const dueDate = new Date();
      dueDate.setDate(today.getDate() + 30);
      
      const invoice = {
        id: invoiceId,
        number: `INV-${Math.floor(Math.random() * 10000).toString().padStart(5, '0')}`,
        clientId: quote.clientId,
        date: today.toISOString().split('T')[0],
        dueDate: dueDate.toISOString().split('T')[0],
        status: ['draft', 'sent', 'paid', 'overdue'][Math.floor(Math.random() * 4)],
        subtotal: quote.subtotal,
        tax: quote.tax,
        total: quote.total,
        notes: 'Invoice created from quote.',
        terms: 'Payment due within 30 days.',
        quoteId: quote.id,
        enterpriseId: quote.enterpriseId,
        createdAt: today.toISOString()
      };
      
      // Copy items from quote
      const invoiceItems = items.map(item => ({
        id: uuidv4(),
        invoiceId: invoiceId,
        description: item.description,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        tax: item.tax,
        amount: item.amount
      }));
      
      invoices.push({ invoice, items: invoiceItems });
    }
  }
  
  // Create some standalone invoices not related to quotes
  for (const client of clients) {
    if (Math.random() > 0.3) { // 70% chance
      const invoiceId = uuidv4();
      const today = new Date();
      const dueDate = new Date();
      dueDate.setDate(today.getDate() + 30);
      
      const invoice = {
        id: invoiceId,
        number: `INV-${Math.floor(Math.random() * 10000).toString().padStart(5, '0')}`,
        clientId: client.id,
        date: today.toISOString().split('T')[0],
        dueDate: dueDate.toISOString().split('T')[0],
        status: ['draft', 'sent', 'paid', 'overdue'][Math.floor(Math.random() * 4)],
        subtotal: 0, // Will be calculated
        tax: 0, // Will be calculated
        total: 0, // Will be calculated
        notes: 'Standalone invoice (not from quote).',
        terms: 'Payment due within 30 days.',
        quoteId: null,
        enterpriseId: client.enterpriseId,
        createdAt: today.toISOString()
      };
      
      // Create 1-3 items for this invoice
      const items = [];
      const itemCount = Math.floor(Math.random() * 3) + 1;
      let subtotal = 0;
      
      for (let i = 0; i < itemCount; i++) {
        const quantity = Math.floor(Math.random() * 5) + 1;
        const unitPrice = Math.floor(Math.random() * 1000) + 100;
        const taxRate = 0.2; // 20% tax
        const amount = quantity * unitPrice;
        
        items.push({
          id: uuidv4(),
          invoiceId: invoiceId,
          description: `Direct Service ${i+1}`,
          quantity: quantity,
          unitPrice: unitPrice,
          tax: taxRate,
          amount: amount
        });
        
        subtotal += amount;
      }
      
      // Calculate totals
      const taxAmount = subtotal * 0.2; // 20% tax
      invoice.subtotal = subtotal;
      invoice.tax = taxAmount;
      invoice.total = subtotal + taxAmount;
      
      invoices.push({ invoice, items });
    }
  }
  
  // Insert invoices and items
  for (const { invoice, items } of invoices) {
    await new Promise((resolve, reject) => {
      db.run(
        'INSERT INTO invoices (id, number, clientId, date, dueDate, status, subtotal, tax, total, notes, terms, quoteId, enterpriseId, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [
          invoice.id, invoice.number, invoice.clientId, invoice.date, invoice.dueDate,
          invoice.status, invoice.subtotal, invoice.tax, invoice.total, invoice.notes,
          invoice.terms, invoice.quoteId, invoice.enterpriseId, invoice.createdAt
        ],
        function(err) {
          if (err) {
            reject(err);
          } else {
            const promises = items.map(item => {
              return new Promise((resolveItem, rejectItem) => {
                db.run(
                  'INSERT INTO invoice_items (id, invoiceId, description, quantity, unitPrice, tax, amount) VALUES (?, ?, ?, ?, ?, ?, ?)',
                  [
                    item.id, item.invoiceId, item.description, item.quantity,
                    item.unitPrice, item.tax, item.amount
                  ],
                  function(err) {
                    if (err) {
                      rejectItem(err);
                    } else {
                      resolveItem();
                    }
                  }
                );
              });
            });
            
            Promise.all(promises)
              .then(() => resolve())
              .catch(err => reject(err));
          }
        }
      );
    });
  }
}

// Main seeding function
async function seedDemoData() {
  try {
    await clearData();
    const enterprises = await seedEnterprises();
    await seedUsers(enterprises);
    const clients = await seedClients(enterprises);
    await seedNumberingSequences(enterprises);
    const quotes = await seedQuotes(clients);
    await seedInvoices(quotes, clients);
    
    console.log('✅ Demo data seeded successfully!');
    console.log('\nDemo Accounts:');
    console.log('==============');
    console.log('ABC Consulting:');
    console.log('  Admin: admin@abcconsulting.com / password123');
    console.log('  User: alice@abcconsulting.com / password123');
    console.log('XYZ Solutions:');
    console.log('  Admin: admin@xyzsolutions.com / password123');
    console.log('  User: bob@xyzsolutions.com / password123');
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Error seeding demo data:', error);
    process.exit(1);
  }
}

// Run the seeding function
seedDemoData(); 