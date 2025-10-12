#!/bin/bash

# BizSecure Portal - Java Environment Setup Script
# This script ensures the correct Java version is used for development

set -e

echo "🔧 BizSecure Portal - Java Environment Setup"
echo "============================================="

# Function to check if a command exists
command_exists() {
    command -v "$1" >/dev/null 2>&1
}

# Function to get Java version
get_java_version() {
    local java_cmd="$1"
    if command_exists "$java_cmd"; then
        "$java_cmd" -version 2>&1 | head -n 1 | sed -E 's/.*version "([0-9]+).*".*/\1/'
    else
        echo "0"
    fi
}

# Function to find Java 17 installation
find_java17() {
    # Check Homebrew installation first (most common)
    local homebrew_paths=(
        "/opt/homebrew/opt/openjdk@17"
        "/usr/local/opt/openjdk@17"
    )
    
    for path in "${homebrew_paths[@]}"; do
        if [[ -x "$path/bin/java" ]]; then
            local version=$(get_java_version "$path/bin/java")
            if [[ "$version" == "17" ]]; then
                echo "$path"
                return 0
            fi
        fi
    done
    
    # Try to find Java 17 using java_home
    if command_exists "/usr/libexec/java_home"; then
        local java17_home=$(/usr/libexec/java_home -v 17 2>/dev/null || echo "")
        if [[ -n "$java17_home" && -x "$java17_home/bin/java" ]]; then
            echo "$java17_home"
            return 0
        fi
    fi
    
    # Check other common system paths
    local system_paths=(
        "/Library/Java/JavaVirtualMachines/openjdk-17.jdk/Contents/Home"
        "/Library/Java/JavaVirtualMachines/temurin-17.jdk/Contents/Home"
        "/Library/Java/JavaVirtualMachines/adoptopenjdk-17.jdk/Contents/Home"
    )
    
    for path in "${system_paths[@]}"; do
        if [[ -x "$path/bin/java" ]]; then
            local version=$(get_java_version "$path/bin/java")
            if [[ "$version" == "17" ]]; then
                echo "$path"
                return 0
            fi
        fi
    done
    
    return 1
}

# Check current Java version
current_java_version=$(get_java_version "java")
echo "📋 Current Java version: $current_java_version"

if [[ "$current_java_version" == "17" ]]; then
    echo "✅ Java 17 is already active!"
    export JAVA_HOME="${JAVA_HOME:-$(dirname $(dirname $(which java)))}"
else
    echo "⚠️  Java 17 is required but Java $current_java_version is active"
    echo "🔍 Searching for Java 17 installation..."
    
    java17_home=$(find_java17)
    if [[ -n "$java17_home" ]]; then
        echo "✅ Found Java 17 at: $java17_home"
        export JAVA_HOME="$java17_home"
        export PATH="$JAVA_HOME/bin:$PATH"
        echo "🔄 Switched to Java 17"
    else
        echo "❌ Java 17 not found!"
        echo ""
        echo "Please install Java 17 using one of these methods:"
        echo "1. Using Homebrew: brew install openjdk@17"
        echo "2. Using SDKMAN: sdk install java 17.0.9-tem"
        echo "3. Download from: https://adoptium.net/"
        echo ""
        exit 1
    fi
fi

# Verify the setup
echo ""
echo "🔍 Verifying Java environment:"
echo "JAVA_HOME: $JAVA_HOME"
java -version

# Export environment variables for the session
cat > .java-env << EOF
# Java 17 Environment Configuration for BizSecure Portal
export JAVA_HOME="$JAVA_HOME"
export PATH="\$JAVA_HOME/bin:\$PATH"
EOF

echo ""
echo "✅ Java environment configured successfully!"
echo "📄 Environment settings saved to .java-env"
echo "💡 Run 'source .java-env' to activate this environment in new terminal sessions"
echo ""
