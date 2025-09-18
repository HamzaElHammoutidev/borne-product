
# Facturation API Backend

This is a Node.js backend server for the Facturation application, using Express and SQLite for data storage.

## Getting Started

### Prerequisites

- Node.js (v14 or later)
- npm or yarn

### Installation

1. Navigate to the server directory:
   ```
   cd server
   ```

2. Install dependencies:
   ```
   npm install
   ```
   or
   ```
   yarn install
   ```

### Running the Server

1. Start the server:
   ```
   npm start
   ```
   or for development with auto-reload:
   ```
   npm run dev
   ```

2. The server will run on http://localhost:5000

3. Access the Swagger API documentation at http://localhost:5000/api-docs

## API Endpoints

### Authentication
- POST /api/auth/login - User login
- POST /api/auth/register - User registration
- POST /api/auth/enterprises - Register a new enterprise
- POST /api/auth/forgot-password - Request password reset
- POST /api/auth/reset-password - Reset password with token

### Users
- GET /api/users/:id - Get user profile
- PUT /api/users/:id - Update user profile

### Enterprises
- GET /api/enterprises/:id - Get enterprise details
- PUT /api/enterprises/:id - Update enterprise details

### Clients
- GET /api/clients - Get all clients
- GET /api/clients/:id - Get a specific client
- POST /api/clients - Create a new client
- PUT /api/clients/:id - Update a client

### Quotes
- GET /api/quotes - Get all quotes
- GET /api/quotes/:id - Get a specific quote
- POST /api/quotes - Create a new quote
- PUT /api/quotes/:id - Update a quote
- DELETE /api/quotes/:id - Delete a quote

### Invoices
- GET /api/invoices - Get all invoices
- GET /api/invoices/:id - Get a specific invoice
- POST /api/invoices - Create a new invoice
- PUT /api/invoices/:id - Update an invoice
- DELETE /api/invoices/:id - Delete an invoice
- POST /api/invoices/from-quote/:quoteId - Create an invoice from a quote

### Sequential Numbering
- GET /api/numbering - Get all numbering formats
- GET /api/numbering/:id - Get a specific numbering format
- POST /api/numbering - Create a new numbering format
- PUT /api/numbering/:id - Update a numbering format
- DELETE /api/numbering/:id - Delete a numbering format
- POST /api/numbering/generate - Generate a number for a document

## Database

The application uses SQLite for data storage. The database file is created at `server/database/facturation.db`.

## Development

For development, you can use the `npm run dev` command which uses nodemon to automatically restart the server when changes are detected.

## Integration with Frontend

This backend is designed to work with the existing frontend application. To integrate them:

1. Run the backend server
2. Update the frontend API client to point to the backend server URL
