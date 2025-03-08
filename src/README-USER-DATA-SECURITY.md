# Secure User Data Handling

## Overview

This document explains the secure approach to handling user data in the application, particularly for accessing the user's enterprise ID and other user information.

## Security Improvements

### In-Memory Storage vs. localStorage

The previous implementation used `localStorage` directly to store and retrieve user data, which had several security issues:

1. **Security risks**: localStorage is vulnerable to XSS attacks and can be accessed by any JavaScript running on the same origin
2. **Persistence issues**: localStorage data persists across sessions, even when the user logs out
3. **Inconsistent data access**: Different parts of the app accessed localStorage directly, creating potential for stale or inconsistent data

### New Secure Architecture

We've implemented a secure user data service that:

1. **Uses in-memory storage**: Sensitive user data is kept in memory instead of localStorage
2. **Single source of truth**: All components access user data through this centralized service
3. **Minimal persistence**: Only the authentication token is stored in localStorage, not the user object
4. **Automatic cleanup**: User data is cleared from memory on logout
5. **Enterprise-specific data filtering**: All data requests include enterprise filtering by default

## Implementation Details

### UserDataService

This service (`src/services/userDataService.ts`) provides:

- In-memory storage for user data
- Methods for securely getting and setting user data
- A way to access the user's enterprise ID without exposing the full user object
- Initialization logic to handle app startup and session restoration

### API Changes

The API service now:

- Gets auth tokens from userDataService instead of localStorage directly
- Handles authentication transparently for all API calls

### Service Updates

All services that need the enterprise ID (quotes, invoices, etc.) now:

- Get the enterprise ID from userDataService
- Automatically filter data by enterprise
- Add enterprise ID to new entities being created

### Context Providers

Context providers have been updated to:

- No longer directly access localStorage
- Rely on the services to handle enterprise filtering
- Be simpler and more focused on their primary responsibilities

## Usage

When you need to access the current user or their enterprise ID:

```typescript
import userDataService from '@/services/userDataService';

// Get user data
const user = userDataService.getUser();

// Get enterprise ID
const enterpriseId = userDataService.getEnterpriseId();

// Check if user is authenticated
const isLoggedIn = userDataService.isAuthenticated();
```

## Security Considerations

- The service is initialized at app startup to ensure it's ready before any components need it
- User data is only loaded into memory when needed and cleared when no longer required
- The service helps prevent accidental data leakage between enterprises

By using this approach, we've significantly improved the security of user data handling while also simplifying the codebase. 