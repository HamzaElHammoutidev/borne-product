# Use Node.js base image
FROM node:18-alpine

# Create app directory
WORKDIR /app

# Install required dependencies for scripts
RUN apk add --no-cache bash

# Copy package.json and package-lock.json files
COPY package*.json ./

# Install dependencies
RUN npm install

# Copy scripts directory for environment check first
COPY scripts ./scripts/

# Copy app source code
COPY . .

# Ensure the setup script has proper permissions
RUN chmod 755 docker-setup.sh && \
    sed -i 's/\r$//' docker-setup.sh && \
    ls -la docker-setup.sh

# Create a volume for the database to persist data
VOLUME /app/data

# Expose the port the app runs on
EXPOSE 5000

# Create data directory explicitly
RUN mkdir -p /app/data && chmod 777 /app/data

# Run setup on container start instead of build time
CMD ["sh", "-c", "node scripts/docker-check.js && sh docker-setup.sh && node server.js"]
