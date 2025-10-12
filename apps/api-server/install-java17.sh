#!/bin/bash

# BizSecure Portal - Java 17 Installation Script
# This script installs Java 17 alongside existing Java installations

set -e

echo "📦 BizSecure Portal - Java 17 Installation"
echo "==========================================="

# Function to check if a command exists
command_exists() {
    command -v "$1" >/dev/null 2>&1
}

# Check if Java 17 is already installed
if /usr/libexec/java_home -v 17 >/dev/null 2>&1; then
    echo "✅ Java 17 is already installed!"
    java17_home=$(/usr/libexec/java_home -v 17)
    echo "📍 Location: $java17_home"
    exit 0
fi

echo "📋 Current Java installations:"
/usr/libexec/java_home -V 2>/dev/null || echo "No Java installations found"

echo ""
echo "💾 Installing Java 17..."

# Install Java 17 using Homebrew (most reliable method)
if command_exists brew; then
    echo "🍺 Using Homebrew to install OpenJDK 17..."
    brew install openjdk@17
    
    # Create symlink if it doesn't exist
    if [[ ! -L "/Library/Java/JavaVirtualMachines/openjdk-17.jdk" ]]; then
        echo "🔗 Creating system-wide symlink..."
        sudo ln -sfn /opt/homebrew/opt/openjdk@17/libexec/openjdk.jdk /Library/Java/JavaVirtualMachines/openjdk-17.jdk
    fi
    
    echo "✅ Java 17 installed successfully!"
    
elif command_exists curl; then
    echo "📥 Downloading Java 17 from Eclipse Adoptium..."
    
    # Create temp directory
    temp_dir=$(mktemp -d)
    cd "$temp_dir"
    
    # Detect architecture
    if [[ $(uname -m) == "arm64" ]]; then
        arch="aarch64"
    else
        arch="x64"
    fi
    
    # Download Java 17
    curl -L "https://github.com/adoptium/temurin17-binaries/releases/download/jdk-17.0.9%2B9/OpenJDK17U-jdk_${arch}_mac_hotspot_17.0.9_9.tar.gz" -o openjdk17.tar.gz
    
    # Extract and install
    tar -xzf openjdk17.tar.gz
    sudo mv jdk-17.0.9+9 /Library/Java/JavaVirtualMachines/adoptium-17.jdk
    
    # Clean up
    cd - > /dev/null
    rm -rf "$temp_dir"
    
    echo "✅ Java 17 installed successfully!"
    
else
    echo "❌ Neither Homebrew nor curl is available!"
    echo "Please install Java 17 manually:"
    echo "1. Visit: https://adoptium.net/"
    echo "2. Download OpenJDK 17 for macOS"
    echo "3. Install the downloaded package"
    exit 1
fi

echo ""
echo "🔍 Verifying installation..."
if java17_home=$(/usr/libexec/java_home -v 17 2>/dev/null); then
    echo "✅ Java 17 verified at: $java17_home"
    "$java17_home/bin/java" -version
else
    echo "❌ Java 17 verification failed!"
    exit 1
fi

echo ""
echo "✅ Java 17 installation completed!"
echo "💡 You can now run the API server with Java 17 support"
