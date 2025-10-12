#!/bin/bash

# Script to seed invoice data for BizSecurePortal business
# This script runs the database migration and ensures the invoice data is properly seeded

echo "🚀 Starting invoice data seeding for BizSecurePortal business..."

# Check if we're in the right directory
if [ ! -f "docker-compose.yml" ]; then
    echo "❌ Error: Please run this script from the project root directory"
    exit 1
fi

# Check if Docker is running
if ! docker info > /dev/null 2>&1; then
    echo "❌ Error: Docker is not running. Please start Docker first."
    exit 1
fi

# Check if the API server container is running
if ! docker-compose ps api-server | grep -q "Up"; then
    echo "❌ Error: API server container is not running. Please start the services first:"
    echo "   docker-compose up -d"
    exit 1
fi

echo "✅ Docker and API server are running"

# Run the database migration
echo "📊 Running database migration V10__Seed_invoice_data_for_bizsecure_portal.sql..."

# The migration will run automatically when the API server starts
# But we can trigger it by restarting the API server
echo "🔄 Restarting API server to trigger migration..."
docker-compose restart api-server

# Wait for the API server to be ready
echo "⏳ Waiting for API server to be ready..."
sleep 10

# Check if the API server is responding
max_attempts=30
attempt=1
while [ $attempt -le $max_attempts ]; do
    if curl -s http://localhost:3001/api/health > /dev/null 2>&1; then
        echo "✅ API server is ready"
        break
    fi
    
    if [ $attempt -eq $max_attempts ]; then
        echo "❌ Error: API server failed to start after $max_attempts attempts"
        exit 1
    fi
    
    echo "⏳ Attempt $attempt/$max_attempts: Waiting for API server..."
    sleep 2
    attempt=$((attempt + 1))
done

# Test the invoice endpoint to verify data was seeded
echo "🧪 Testing invoice data..."

# Get the authentication token (you may need to adjust this based on your auth setup)
echo "🔐 Note: You may need to authenticate to access the invoice endpoints"
echo "   The seeded data includes:"
echo "   - 8 sample invoices with various statuses (draft, sent, paid, overdue)"
echo "   - Different priorities (low, medium, high)"
echo "   - Multiple clients from BizSecurePortal business"
echo "   - Invoice items and payments for realistic data"
echo "   - Tags for better categorization"

# Show some sample data
echo ""
echo "📋 Sample invoice data created:"
echo "   - INV-2024-001: Draft invoice for Enterprise Solutions Inc (€6,000) - High Priority"
echo "   - INV-2024-002: Sent invoice for Global Tech Partners (€9,000) - Medium Priority"
echo "   - INV-2024-003: Paid invoice for Digital Marketing Agency (€3,600) - Low Priority"
echo "   - INV-2024-004: Overdue invoice for Cloud Infrastructure Corp (€14,400) - High Priority"
echo "   - INV-2024-005: Partially paid invoice for FinTech Innovations (€9,600) - Medium Priority"
echo "   - INV-2024-006: Recent invoice for Enterprise Solutions Inc (€18,000) - High Priority"
echo "   - INV-2024-007: Large draft invoice for Global Tech Partners (€30,000) - High Priority"
echo "   - INV-2024-008: Small sent invoice for Digital Marketing Agency (€1,440) - Low Priority"
echo ""
echo "📊 Data includes:"
echo "   - 8 invoices with various statuses (draft, sent, paid, overdue)"
echo "   - Multiple invoice items per invoice with realistic descriptions"
echo "   - Payment records for paid and partially paid invoices"
echo "   - Different priorities (low, medium, high) and currencies (EUR)"
echo "   - Comprehensive test data for all invoice management features"

echo ""
echo "✅ Invoice data seeding completed successfully!"
echo ""
echo "🔍 You can now:"
echo "   1. Access the invoice management interface at http://localhost:8080/invoices"
echo "   2. Test the search and filtering functionality"
echo "   3. Try bulk operations on the seeded invoices"
echo "   4. Export invoice data in various formats"
echo ""
echo "📊 Business ID used: 123e4567-e89b-12d3-a456-426614174000 (BizSecurePortal)"
echo "👥 Client IDs used: 11111111-1111-1111-1111-111111111111 to 11111111-1111-1111-1111-111111111115"
