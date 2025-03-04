
const express = require('express');
const cors = require('cors');
const swaggerUi = require('swagger-ui-express');
const YAML = require('yamljs');
const path = require('path');

const clientsRouter = require('./routes/clients');
const quotesRouter = require('./routes/quotes');
const invoicesRouter = require('./routes/invoices');
const db = require('./database/db');

const app = express();
const PORT = process.env.PORT || 5000;

// Initialize database
db.initializeDatabase();

// Middleware
app.use(cors());
app.use(express.json());

// Routes
app.use('/api/clients', clientsRouter);
app.use('/api/quotes', quotesRouter);
app.use('/api/invoices', invoicesRouter);

// Swagger documentation
const swaggerDocument = YAML.load(path.join(__dirname, 'swagger.yaml'));
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerDocument));

// Root route
app.get('/', (req, res) => {
  res.json({ message: 'Welcome to Facturation API' });
});

// Start server
app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
