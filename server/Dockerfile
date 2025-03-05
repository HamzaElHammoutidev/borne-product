FROM node:20-alpine

# Set working directory
WORKDIR /app

# Install build dependencies for SQLite3
# Add py3-setuptools which includes distutils needed for node-gyp
RUN apk add --no-cache python3 py3-setuptools make g++ sqlite-dev

# Copy package files
COPY package*.json ./

# Install dependencies with rebuild flag for SQLite3
RUN npm ci --build-from-source

# Copy project files
COPY . .

# Expose API port
EXPOSE 5000

# Start the server
CMD ["npm", "start"] 