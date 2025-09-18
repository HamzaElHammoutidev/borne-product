# BizSecure Shared Types

This package contains shared TypeScript type definitions that are used by both the frontend and backend components of the BizSecure Portal application.

## Purpose

The main goals of this shared package are:

1. **Type Consistency**: Ensure that the frontend and backend use the same type definitions.
2. **Single Source of Truth**: Maintain one authoritative location for all data structure definitions.
3. **Reduce Duplication**: Eliminate redundant type definitions across the codebase.
4. **Prevent Data Mismatch**: Catch inconsistencies at compile-time rather than runtime.

## Directory Structure

```
shared/
├── types/
│   ├── client.ts       # Client type definitions
│   ├── invoice.ts      # Invoice and invoice item definitions
│   ├── quote.ts        # Quote and quote item definitions
│   ├── enterprise.ts   # Enterprise definitions
│   ├── user.ts         # User and authentication definitions
│   ├── numbering.ts    # Document numbering system definitions
│   └── index.ts        # Re-exports all types
├── package.json
└── tsconfig.json
```

## Usage

### In Frontend Code

```typescript
import { Client, CreateClientInput } from '@bizsecure/shared';

// Use types in your component
const clients: Client[] = [];

// Use types in your service
const createClient = async (data: CreateClientInput): Promise<Client> => {
  // Implementation
};
```

### In Backend Code

For TypeScript backend:

```typescript
import { Client, CreateClientInput } from '@bizsecure/shared';

// Use types in your controller
const getClient = (id: string): Promise<Client> => {
  // Implementation
};
```

For JavaScript backend with JSDoc:

```javascript
/**
 * @typedef {import('@bizsecure/shared').Client} Client
 */

/**
 * @param {string} id
 * @returns {Promise<Client>}
 */
const getClient = (id) => {
  // Implementation
};
```

## Data Handling Guidelines

1. When new fields are added to an entity, they must be added to the shared type definition first.
2. When translating data between frontend and backend, use corresponding property names consistently.
3. Always use the shared type definitions for API requests and responses.

## Building

To build the shared types package:

```bash
# From the shared directory
npm run build
```

## Maintenance

If you need to modify data structures, follow these steps:

1. Update the appropriate type definition in the `shared/types` directory
2. Build the package
3. Update the implementations in both frontend and backend 