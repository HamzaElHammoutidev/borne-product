# BizSecure Portal Backend Modules

This document outlines the modular structure of the BizSecure Portal backend, organized to match the frontend architecture.

## Module Structure

### 1. Authentication Module (`com.bizsecure.portal.module.auth`)
**Frontend Routes:** `/login`, `/register`, `/forgot-password`, `/reset-password`
**Responsibilities:**
- User authentication and authorization
- JWT token management
- Password reset functionality
- User profile management
- Business registration

**Components:**
- `AuthController` - REST endpoints for auth operations
- `AuthService` - Business logic for authentication
- `JwtService` - JWT token generation and validation
- `PasswordService` - Password encoding and validation
- `UserService` - User management operations

### 2. Dashboard Module (`com.bizsecure.portal.module.dashboard`)
**Frontend Routes:** `/dashboard`
**Responsibilities:**
- Dashboard statistics and analytics
- Business overview data
- Key performance indicators

**Components:**
- `DashboardController` - Dashboard data endpoints
- `DashboardService` - Business logic for dashboard data
- `StatisticsService` - Data aggregation and calculations

### 3. Client Management Module (`com.bizsecure.portal.module.client`)
**Frontend Routes:** `/clients`
**Responsibilities:**
- Client CRUD operations
- Client data management
- Client-business relationships

**Components:**
- `ClientController` - Client REST endpoints
- `ClientService` - Client business logic
- `ClientRepository` - Data access layer

### 4. Product Management Module (`com.bizsecure.portal.module.product`)
**Frontend Routes:** `/products`
**Responsibilities:**
- Product and service management
- Product categories
- Stock management and movements
- Inventory tracking

**Components:**
- `ProductController` - Product REST endpoints
- `ProductService` - Product business logic
- `ProductCategoryController` - Category management
- `StockController` - Stock movement operations
- `ProductRepository` - Product data access
- `StockMovementRepository` - Stock data access

### 5. Quote Management Module (`com.bizsecure.portal.module.quote`)
**Frontend Routes:** `/quotes`, `/quotes/new`, `/quotes/:id`, `/view-quote/:id`
**Responsibilities:**
- Quote creation and management
- Quote items management
- Quote status tracking
- Quote to invoice conversion

**Components:**
- `QuoteController` - Quote REST endpoints
- `QuoteService` - Quote business logic
- `QuoteItemController` - Quote items management
- `QuoteRepository` - Quote data access

### 6. Invoice Management Module (`com.bizsecure.portal.module.invoice`)
**Frontend Routes:** `/invoices`, `/invoices/new`, `/invoices/:id`, `/view-invoice/:id`
**Responsibilities:**
- Invoice creation and management
- Invoice items management
- Payment tracking
- Advance payments
- Invoice status management

**Components:**
- `InvoiceController` - Invoice REST endpoints
- `InvoiceService` - Invoice business logic
- `InvoiceItemController` - Invoice items management
- `PaymentController` - Payment operations
- `InvoiceRepository` - Invoice data access

### 7. Numbering Module (`com.bizsecure.portal.module.numbering`)
**Frontend Routes:** `/sequential-numbering`
**Responsibilities:**
- Document numbering formats
- Sequential number generation
- Numbering configuration per business

**Components:**
- `NumberingController` - Numbering REST endpoints
- `NumberingService` - Numbering business logic
- `NumberingRepository` - Numbering data access

### 8. Settings Module (`com.bizsecure.portal.module.settings`)
**Frontend Routes:** `/settings`
**Responsibilities:**
- Business settings management
- User profile settings
- Document settings
- System configuration

**Components:**
- `SettingsController` - Settings REST endpoints
- `BusinessSettingsController` - Business configuration
- `UserSettingsController` - User preferences
- `SettingsService` - Settings business logic

### 9. File Upload Module (`com.bizsecure.portal.module.upload`)
**Frontend Routes:** File upload functionality
**Responsibilities:**
- File upload and storage
- Document attachments
- File validation and processing

**Components:**
- `UploadController` - File upload endpoints
- `FileStorageService` - File storage operations
- `FileValidationService` - File validation logic

## Shared Components

### Common Module (`com.bizsecure.portal.common`)
- `BaseController` - Common controller functionality
- `ApiResponse` - Standardized API responses
- `ValidationUtils` - Common validation utilities
- `ExceptionHandler` - Global exception handling

### Security Module (`com.bizsecure.portal.security`)
- `SecurityConfig` - Spring Security configuration
- `JwtAuthenticationFilter` - JWT authentication filter
- `AuthorizationService` - Role-based authorization
- `CorsConfig` - CORS configuration

### Configuration Module (`com.bizsecure.portal.config`)
- `DatabaseConfig` - Database configuration
- `JwtConfig` - JWT configuration
- `FileStorageConfig` - File storage configuration
- `EmailConfig` - Email service configuration

## API Endpoints Structure

```
/api/auth/*          - Authentication endpoints
/api/dashboard/*     - Dashboard data endpoints
/api/clients/*       - Client management endpoints
/api/products/*      - Product management endpoints
/api/quotes/*        - Quote management endpoints
/api/invoices/*      - Invoice management endpoints
/api/numbering/*     - Numbering system endpoints
/api/settings/*      - Settings management endpoints
/api/upload/*        - File upload endpoints
/api/business/*      - Business management endpoints
```

## Database Schema

The database schema is organized around the following main entities:
- `users` - User accounts and authentication
- `businesses` - Business information
- `business_settings` - Business configuration
- `clients` - Client information
- `products` - Products and services
- `product_categories` - Product categorization
- `stock_movements` - Inventory tracking
- `quotes` - Quote documents
- `quote_items` - Quote line items
- `invoices` - Invoice documents
- `invoice_items` - Invoice line items
- `numbering_formats` - Document numbering configuration








