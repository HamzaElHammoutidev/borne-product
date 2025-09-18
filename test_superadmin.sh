#!/bin/bash

# Test script to create and verify superadmin user
echo "Creating superadmin user for BizSecure Portal..."

# Database connection details (adjust as needed)
DB_HOST="localhost"
DB_PORT="5433"
DB_NAME="invoice_db"
DB_USER="postgres"
DB_PASSWORD="admin"

# Execute the SQL script
echo "Executing superadmin creation script..."
psql -h $DB_HOST -p $DB_PORT -U $DB_USER -d $DB_NAME -f create_superadmin.sql

echo "Superadmin user creation completed!"
echo ""
echo "Login credentials:"
echo "Email: superadmin@bizsecure.com"
echo "Password: SuperAdmin123!"
echo ""
echo "You can now login to the system with these credentials."
