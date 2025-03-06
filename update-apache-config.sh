#!/bin/bash

# Script to update Apache configuration with Docker container IPs

# Get container IPs
FRONTEND_IP=$(docker inspect -f '{{range .NetworkSettings.Networks}}{{.IPAddress}}{{end}}' $(docker-compose -f docker-compose.simple.yml ps -q frontend))
BACKEND_IP=$(docker inspect -f '{{range .NetworkSettings.Networks}}{{.IPAddress}}{{end}}' $(docker-compose -f docker-compose.simple.yml ps -q backend))

echo "Frontend container IP: $FRONTEND_IP"
echo "Backend container IP: $BACKEND_IP"

# Check if IPs were found
if [ -z "$FRONTEND_IP" ] || [ -z "$BACKEND_IP" ]; then
    echo "Error: Could not get container IPs. Make sure containers are running."
    exit 1
fi

# Path to Apache configuration file
APACHE_CONFIG_FILE="/etc/apache2/sites-available/ubermensch-staging.conf"

# Check if Apache config file exists
if [ ! -f "$APACHE_CONFIG_FILE" ]; then
    echo "Error: Apache configuration file not found at $APACHE_CONFIG_FILE"
    echo "Please specify the correct path to your Apache configuration file."
    exit 1
fi

# Create backup of Apache config
cp "$APACHE_CONFIG_FILE" "${APACHE_CONFIG_FILE}.bak"
echo "Created backup of Apache config at ${APACHE_CONFIG_FILE}.bak"

# Update Apache config with new IPs
sed -i "s/ProxyPass \/ http:\/\/[0-9.]*:8082\//ProxyPass \/ http:\/\/$FRONTEND_IP:8082\//g" "$APACHE_CONFIG_FILE"
sed -i "s/ProxyPassReverse \/ http:\/\/[0-9.]*:8082\//ProxyPassReverse \/ http:\/\/$FRONTEND_IP:8082\//g" "$APACHE_CONFIG_FILE"
sed -i "s/ProxyPass \/ http:\/\/[0-9.]*:5000\//ProxyPass \/ http:\/\/$BACKEND_IP:5000\//g" "$APACHE_CONFIG_FILE"
sed -i "s/ProxyPassReverse \/ http:\/\/[0-9.]*:5000\//ProxyPassReverse \/ http:\/\/$BACKEND_IP:5000\//g" "$APACHE_CONFIG_FILE"

echo "Updated Apache configuration with new container IPs"
echo "Please check the configuration and restart Apache:"
echo "sudo apache2ctl configtest"
echo "sudo systemctl restart apache2" 