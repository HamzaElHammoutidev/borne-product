const express = require('express');
const cors = require('cors');
const path = require('path');
const swaggerUi = require('swagger-ui-express');
const YAML = require('yamljs');

// Initialize the database
const { initializeDatabase } = require('./database/db');

// Initialize Express app
const app = express();
const PORT = process.env.PORT || 5000;

// CORS configuration
// For production, you might want to specify allowed origins instead of '*'
const allowedOrigins = [
  'http://localhost:8083',
  'http://localhost:8082',
  'http://92.112.193.67:8083',
  'http://ubermensch-staging.com:8083',
  'https://ubermensch-staging.com:8083',
  'http://ubermensch-staging.com',
  'https://ubermensch-staging.com',
  // Add any other domains that need access to the API
];

app.use(cors({
  origin: function(origin, callback) {
    // Allow requests with no origin (like mobile apps, curl requests)
    if (!origin) return callback(null, true);
    
    if (allowedOrigins.indexOf(origin) === -1) {
      // If the origin isn't in our list
      // You can also choose to allow it anyway
      return callback(null, true);  // Allow all origins in production
    }
    return callback(null, true);
  },
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

// Middleware
app.use(express.json());

// Import routes
const authRoutes = require('./routes/auth');
const enterpriseRoutes = require('./routes/enterprises');
const invoiceRoutes = require('./routes/invoices');
const quoteRoutes = require('./routes/quotes');
const numberingRoutes = require('./routes/numbering');
const userRoutes = require('./routes/users');
const clientRoutes = require('./routes/clients');

// Swagger documentation
const swaggerDocument = YAML.load(path.join(__dirname, 'swagger.yaml'));
app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(swaggerDocument));

// Use routes
app.use('/api/auth', authRoutes);
app.use('/api/enterprises', enterpriseRoutes);
app.use('/api/invoices', invoiceRoutes);
app.use('/api/quotes', quoteRoutes);
app.use('/api/numbering', numberingRoutes);
app.use('/api/users', userRoutes);
app.use('/api/clients', clientRoutes);

// API health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Start the server
app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`API documentation available at http://localhost:${PORT}/api/docs`);
});

module.exports = app;
