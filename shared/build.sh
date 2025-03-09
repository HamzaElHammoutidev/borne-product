#!/bin/bash
# Build script for shared types

# Ensure the script exits on any error
set -e

echo "Building shared types..."

# Create dist directory if it doesn't exist
mkdir -p dist

# Run TypeScript compiler
npx tsc

# Ensure the dist directory has proper permissions
chmod -R 755 dist

echo "Shared types built successfully!" 