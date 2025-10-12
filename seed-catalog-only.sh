#!/bin/bash

#######################################################
# Start Application with Automatic Catalog Seeding
#
# NOTE: This script is now redundant!
# Catalog data is AUTOMATICALLY seeded when you start
# the application normally. It's part of the foundational
# data that includes:
#   - Users
#   - Businesses
#   - Catalog (categories, products, promotions)
#
# This script is kept for backwards compatibility.
# Just run the app normally and catalog will be seeded!
#######################################################

set -e

echo "🌱 Starting Application (Catalog Auto-Seeds)..."
echo "========================================"
echo ""
echo "ℹ️  NOTE: Catalog data is now AUTOMATICALLY seeded"
echo "   as part of the foundational data (with users & businesses)"
echo ""
echo "   You don't need a special script anymore!"
echo "   Just start the app and catalog will be there."
echo ""
echo "========================================"

# Navigate to API server directory
cd "$(dirname "$0")/apps/api-server"

# Export seeding configuration (default behavior)
export SEED_AUTH_BUSINESS=true
export SEED_TRANSACTIONAL=false

echo "📋 Automatic seeding on startup:"
echo "  ✅ Users"
echo "  ✅ Businesses (15 Moroccan companies)"
echo "  ✅ Catalog (categories & products) ⭐ AUTOMATIC!"
echo "  ✅ Numbering sequences"
echo ""
echo "  ❌ Transactional data (clients, invoices) - not needed"
echo ""

# Run Maven with clean to ensure fresh seeding
mvn clean spring-boot:run -Dspring-boot.run.profiles=dev

echo ""
echo "✅ Application started with all foundational data!"
echo "========================================"

