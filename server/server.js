
const express = require('express');
const cors = require('cors');
const swaggerUi = require('swagger-ui-express');
const YAML = require('yamljs');
const path = require('path');

// Ensure database is initialized
require('./database/db');

// Load routes
const clientsRouter = require('./routes/clients');
const quotesRouter = require('./routes/quotes');
const invoicesRouter = require('./routes/invoices');
const authRouter = require('./routes/auth');
const usersRouter = require('./routes/users');
const enterprisesRouter = require('./routes/enterprises');
const numberingRouter = require('./routes/numbering');

// Load Swagger document
const swaggerDocument = YAML.load('./swagger.yaml');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// API documentation
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerDocument));

// API routes
app.use('/api/clients', clientsRouter);
app.use('/api/quotes', quotesRouter);
app.use('/api/invoices', invoicesRouter);
app.use('/api/auth', authRouter);
app.use('/api/users', usersRouter);
app.use('/api/enterprises', enterprisesRouter);
app.use('/api/numbering', numberingRouter);

// Home route
app.get('/', (req, res) => {
  res.json({
    message: 'Welcome to the Facturation API',
    documentation: '/api-docs'
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({
    message: 'Internal Server Error',
    error: process.env.NODE_ENV === 'development' ? err.message : undefined
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`API documentation available at http://localhost:${PORT}/api-docs`);
});
