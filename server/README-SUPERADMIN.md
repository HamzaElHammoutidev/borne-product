# Adding a Super Admin User

This document explains how to add a super admin user to the application. Super admin users have access to all enterprises in the system.

## Automatic Creation (via Docker)

The system tries to create a super admin user automatically during Docker setup. However, if there are schema compatibility issues, you may need to use the manual method below.

## Manual Creation

1. Make sure your server is running and you have access to the database

2. Run the manual super admin creation script:
   ```bash
   cd server
   node add-superadmin.js
   ```

3. This will create a super admin user with the following credentials:
   - Email: superadmin@bizsecure.com
   - Password: superadmin123

## Customizing Credentials

If you want to use different credentials:

1. Open the `add-superadmin.js` file
2. Modify the `SUPER_ADMIN` object at the top of the file:
   ```javascript
   const SUPER_ADMIN = {
     email: 'your-email@example.com',
     password: 'your-password', 
     name: 'Your Name',
     role: 'superadmin'
   };
   ```
3. Save the file and run it as described above

## Troubleshooting

If you encounter issues:

1. Make sure the database exists at `server/data/database.sqlite`
2. Check that at least one enterprise exists in the database
3. Look for any error messages in the console output

For persistent issues, you may need to examine the database schema and adjust the SQL statements in the script to match your actual database structure.

## Security Note

Change the super admin password after the first login for security purposes. 