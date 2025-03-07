# Role-Based Access Control System

This document explains how to use the role-based access control (RBAC) system implemented in the application.

## Roles Overview

The application supports three roles with different permission levels:

1. **Super Admin** (`superadmin`): Has full access to all features, including creating other admins.
2. **Admin** (`admin`): Has access to most features, including user management, but cannot create super admins.
3. **User** (`user`): Has access to basic features only.

## Setting Up Roles

### Migrating Existing Users

If you have existing users in your database, you need to run the migration script to add the role field:

```bash
# Find the container ID or name of your server container
docker ps

# Execute the migration script inside the container
docker exec -it <container_id_or_name> npm run migrate-users
```

This will add the default `user` role to all existing users.

### Creating a Super Admin

To create a super admin user, run the following command:

```bash
# Execute the create-super-admin script inside the container
docker exec -it <container_id_or_name> npm run create-super-admin
```

Follow the prompts to enter the name, email, and password for the super admin user.

## Role-Based Access in the Frontend

The application includes a `RoleBasedAccess` component that you can use to conditionally render UI elements based on the user's role:

```tsx
import RoleBasedAccess from '@/components/RoleBasedAccess';

// Only show this button to admins and super admins
<RoleBasedAccess allowedRoles={['admin', 'superadmin']}>
  <Button>Admin Action</Button>
</RoleBasedAccess>

// Only show this button to super admins
<RoleBasedAccess allowedRoles={['superadmin']}>
  <Button>Super Admin Action</Button>
</RoleBasedAccess>
```

## Role-Based Access in the Backend

The backend includes middleware for checking user roles:

```javascript
// Example: Only allow super admins to access this route
router.post('/create-admin', verifyToken, checkRole(['superadmin']), (req, res) => {
  // Route handler code
});

// Example: Allow both admins and super admins to access this route
router.get('/users', verifyToken, checkRole(['admin', 'superadmin']), (req, res) => {
  // Route handler code
});
```

## User Management

Admins and super admins can access the user management page at `/admin/users`. This page allows them to:

1. View all users in the system
2. Create new users with specific roles
3. Super admins can create other super admins, while admins can only create regular users or other admins

## Security Considerations

- The role is included in the JWT token, but the token is verified on each request
- Role checks are performed on both the frontend and backend
- The backend always enforces role-based access control, even if the frontend doesn't 

# Stop your containers
docker-compose down

# Rebuild the images
docker-compose build

# Start the containers again
docker-compose up -d 

# Check Docker logs
docker logs <container_id_or_name> 

# Example docker-compose.yml volume configuration
volumes:
  - ./server/data:/app/server/data 