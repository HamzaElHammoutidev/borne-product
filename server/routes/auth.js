
import express from 'express';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import Database from 'better-sqlite3';
import crypto from 'crypto';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Connect to the database
const dbPath = join(dirname(__dirname), 'database.sqlite');
const db = new Database(dbPath);

const router = express.Router();

// Generate a random ID
const generateId = () => crypto.randomBytes(16).toString('hex');

// Register a new user
router.post('/register', (req, res) => {
  const { email, password, name } = req.body;
  
  if (!email || !password || !name) {
    return res.status(400).json({ error: 'Email, password, and name are required' });
  }
  
  try {
    // Check if user already exists
    const existingUser = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
    
    if (existingUser) {
      return res.status(400).json({ error: 'User with this email already exists' });
    }
    
    // Hash the password (in a real app, use bcrypt)
    const hashedPassword = crypto.createHash('sha256').update(password).digest('hex');
    
    // Generate a unique ID for the user
    const userId = generateId();
    
    // Insert the new user
    db.prepare('INSERT INTO users (id, name, email, password) VALUES (?, ?, ?, ?)')
      .run(userId, name, email, hashedPassword);
    
    // Create default numbering settings for the user
    db.prepare(`
      INSERT INTO numbering_settings 
      (user_id, quote_prefix, invoice_prefix, next_quote_number, next_invoice_number) 
      VALUES (?, ?, ?, ?, ?)
    `).run(userId, 'DEV', 'FAC', 1, 1);
    
    // Return user data (without password)
    const user = {
      id: userId,
      name,
      email
    };
    
    res.status(201).json({ message: 'User registered successfully', user });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ error: 'Failed to register user' });
  }
});

// Login
router.post('/login', (req, res) => {
  const { email, password } = req.body;
  
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }
  
  try {
    // Hash the provided password
    const hashedPassword = crypto.createHash('sha256').update(password).digest('hex');
    
    // Find the user
    const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
    
    if (!user || user.password !== hashedPassword) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }
    
    // Return user data (without password)
    const userData = {
      id: user.id,
      name: user.name,
      email: user.email
    };
    
    res.json({ message: 'Login successful', user: userData });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Failed to authenticate' });
  }
});

export default router;
