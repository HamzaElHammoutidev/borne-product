# BizSecure Portal - API Endpoints Documentation

## Overview
This document provides comprehensive documentation for all API endpoints in the BizSecure Portal, including Products, Categories, and Stock Management with enterprise-grade encryption.

---

## 🔐 Authentication
All endpoints require JWT authentication via Bearer token in the Authorization header:
```
Authorization: Bearer <your-jwt-token>
```

---

## 📦 Product Management API

### Base URL: `/products`

#### 1. Create Product
- **Endpoint**: `POST /products`
- **Auth**: ADMIN, SUPERADMIN
- **Description**: Creates a new product with encrypted sensitive data
- **Request Body**:
```json
{
  "name": "Dell Latitude 5420",
  "code": "DELL-LAT-5420",
  "type": "PRODUCT",
  "description": "Business laptop",
  "unitPrice": 1299.99,
  "vatRate": 20,
  "costPrice": 1050.00,
  "unit": "piece",
  "stockQuantity": 15,
  "stockAlertThreshold": 5,
  "categoryId": "uuid",
  "isActive": true
}
```

#### 2. Get Product by ID
- **Endpoint**: `GET /products/{id}`
- **Auth**: ADMIN, SUPERADMIN, USER
- **Description**: Retrieves encrypted product data

#### 3. Update Product
- **Endpoint**: `PUT /products/{id}`
- **Auth**: ADMIN, SUPERADMIN
- **Request Body**: Same as create (all fields optional)

#### 4. Delete Product
- **Endpoint**: `DELETE /products/{id}`
- **Auth**: ADMIN, SUPERADMIN

#### 5. List Products
- **Endpoint**: `GET /products`
- **Auth**: ADMIN, SUPERADMIN, USER
- **Query Parameters**:
  - `page` (default: 0)
  - `size` (default: 20)
  - `sortBy` (default: name)
  - `sortDirection` (default: asc)
- **Headers** (for SuperAdmin):
  - `X-Enterprise-Context`: Business UUID

#### 6. Search Products
- **Endpoint**: `POST /products/search`
- **Auth**: ADMIN, SUPERADMIN, USER
- **Request Body**:
```json
{
  "query": "laptop",
  "type": "PRODUCT",
  "categoryId": "uuid",
  "minPrice": 100,
  "maxPrice": 2000,
  "isActive": true,
  "page": 0,
  "size": 20
}
```

---

## 📁 Category Management API

### Base URL: `/categories`

#### 1. Create Category
- **Endpoint**: `POST /categories`
- **Auth**: ADMIN, SUPERADMIN
- **Description**: Creates a new category with encrypted data
- **Request Body**:
```json
{
  "name": "Electronics",
  "description": "Electronic devices and accessories",
  "code": "ELEC",
  "parentId": null,
  "sortOrder": 1,
  "isActive": true,
  "icon": "laptop",
  "color": "#3B82F6"
}
```

#### 2. Get Category by ID
- **Endpoint**: `GET /categories/{id}`
- **Auth**: ADMIN, SUPERADMIN, USER

#### 3. Update Category
- **Endpoint**: `PUT /categories/{id}`
- **Auth**: ADMIN, SUPERADMIN
- **Request Body**: Same as create (all fields optional)

#### 4. Delete Category
- **Endpoint**: `DELETE /categories/{id}`
- **Auth**: ADMIN, SUPERADMIN
- **Note**: Cannot delete categories with products or child categories

#### 5. List Categories (Paginated)
- **Endpoint**: `GET /categories`
- **Auth**: ADMIN, SUPERADMIN, USER
- **Query Parameters**:
  - `page` (default: 0)
  - `size` (default: 50)
  - `sortBy` (default: sortOrder)
  - `sortDirection` (default: asc)

#### 6. List All Categories
- **Endpoint**: `GET /categories/all`
- **Auth**: ADMIN, SUPERADMIN, USER
- **Description**: Returns all categories without pagination

#### 7. Search Categories
- **Endpoint**: `GET /categories/search?query={text}`
- **Auth**: ADMIN, SUPERADMIN, USER

#### 8. Get Child Categories
- **Endpoint**: `GET /categories/parent/{parentId}`
- **Auth**: ADMIN, SUPERADMIN, USER

#### 9. Get Root Categories
- **Endpoint**: `GET /categories/root`
- **Auth**: ADMIN, SUPERADMIN, USER

---

## 📊 Stock Management API

### Base URL: `/stock`

#### 1. Create Stock Movement
- **Endpoint**: `POST /stock/movements`
- **Auth**: ADMIN, SUPERADMIN
- **Description**: Records a stock movement with encrypted data
- **Request Body**:
```json
{
  "productId": "uuid",
  "movementType": "PURCHASE",
  "quantity": 20,
  "unitCost": 1050.00,
  "reference": "PO-2024-001",
  "notes": "Initial purchase",
  "movementDate": "2024-10-01T10:00:00"
}
```
- **Movement Types**:
  - `PURCHASE` - Stock received from supplier
  - `SALE` - Product sold to customer
  - `RETURN_CUSTOMER` - Product returned by customer
  - `RETURN_SUPPLIER` - Product returned to supplier
  - `ADJUSTMENT` - Manual stock adjustment
  - `ADJUSTMENT_IN` - Manual stock increase
  - `ADJUSTMENT_OUT` - Manual stock decrease
  - `LOSS` - Product lost or damaged

#### 2. Adjust Stock (Simplified)
- **Endpoint**: `PUT /stock/adjust`
- **Auth**: ADMIN, SUPERADMIN
- **Description**: Quick stock adjustment
- **Request Body**:
```json
{
  "productId": "uuid",
  "newQuantity": 15,
  "reason": "Inventory audit correction",
  "reference": "ADJ-001"
}
```

#### 3. Get Stock Movement by ID
- **Endpoint**: `GET /stock/movements/{id}`
- **Auth**: ADMIN, SUPERADMIN, USER

#### 4. List Stock Movements
- **Endpoint**: `GET /stock/movements`
- **Auth**: ADMIN, SUPERADMIN, USER
- **Query Parameters**:
  - `page` (default: 0)
  - `size` (default: 50)
  - `sortBy` (default: movementDate)
  - `sortDirection` (default: desc)

#### 5. Get Product Stock Movements
- **Endpoint**: `GET /stock/movements/product/{productId}`
- **Auth**: ADMIN, SUPERADMIN, USER
- **Query Parameters**:
  - `page` (default: 0)
  - `size` (default: 50)

#### 6. Get Current Stock Info
- **Endpoint**: `GET /stock/current/{productId}`
- **Auth**: ADMIN, SUPERADMIN, USER
- **Response**:
```json
{
  "productId": "uuid",
  "productName": "Dell Latitude 5420",
  "productCode": "DELL-LAT-5420",
  "currentQuantity": 15,
  "stockAlertThreshold": 5,
  "isLowStock": false,
  "averageCost": 1050.00,
  "totalValue": 15750.00,
  "lastMovementDate": "2024-10-09T10:00:00",
  "lastMovementType": "Sale",
  "totalMovements": 10
}
```

#### 7. Get Movements by Date Range
- **Endpoint**: `GET /stock/movements/date-range`
- **Auth**: ADMIN, SUPERADMIN, USER
- **Query Parameters**:
  - `startDate` (ISO format)
  - `endDate` (ISO format)

#### 8. Get Movements by Type
- **Endpoint**: `GET /stock/movements/type/{type}`
- **Auth**: ADMIN, SUPERADMIN, USER

#### 9. Get Movement Types
- **Endpoint**: `GET /stock/movement-types`
- **Auth**: ADMIN, SUPERADMIN, USER
- **Description**: Returns all available movement types with descriptions

---

## 🔒 Encryption Details

### Encrypted Fields

**Products**:
- `name`
- `code`
- `description`
- `unit`

**Categories**:
- `name`
- `description`
- `code`

**Stock Movements**:
- `reference`
- `notes`

### Encryption Method
- **Algorithm**: AES-256-GCM
- **Key Derivation**: PBKDF2 with salt
- **Process**: All sensitive fields are encrypted on the server before transmission and decrypted on receipt

---

## 📝 Response Format

### Success Response
```json
{
  "success": true,
  "message": "Operation completed successfully",
  "data": { /* response data */ },
  "timestamp": "2024-10-09T10:00:00"
}
```

### Error Response
```json
{
  "success": false,
  "message": "Error description",
  "data": null,
  "timestamp": "2024-10-09T10:00:00"
}
```

---

## 🎯 Status Codes

- `200 OK` - Successful GET/PUT/DELETE
- `201 Created` - Successful POST
- `400 Bad Request` - Validation error
- `401 Unauthorized` - Missing or invalid authentication
- `403 Forbidden` - Insufficient permissions
- `404 Not Found` - Resource not found
- `409 Conflict` - Business rule violation
- `500 Internal Server Error` - Server error

---

## 🔑 Role-Based Access Control

### Roles
- **SUPERADMIN**: Full access to all businesses
- **ADMIN**: Full access to own business
- **USER**: Read-only access

### Context-Based Filtering
SuperAdmins can access any business by providing the `X-Enterprise-Context` header with the target business UUID.

---

## 📌 Best Practices

1. **Always encrypt sensitive data** before sending to the API
2. **Handle encrypted responses** by decrypting on the client side
3. **Use pagination** for large datasets
4. **Implement proper error handling** for all API calls
5. **Store JWT tokens securely** (HTTP-only cookies recommended)
6. **Validate stock levels** before creating sales movements
7. **Use appropriate movement types** for accurate inventory tracking

---

## 🚀 Getting Started

### Example: Create a Product with Encryption

```javascript
// Client-side encryption (example)
const encryptedProduct = {
  name: encrypt("Dell Latitude 5420"),
  code: encrypt("DELL-LAT-5420"),
  description: encrypt("Business laptop"),
  type: "PRODUCT",
  unitPrice: 1299.99,
  // ... other fields
};

const response = await fetch('/products', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`
  },
  body: JSON.stringify(encryptedProduct)
});

const result = await response.json();
// Decrypt sensitive fields in result.data
```

---

## 📞 Support

For API support and questions, please contact the development team or refer to the project documentation.

