
FROM node:20-alpine

WORKDIR /app

# Install build dependencies for native modules
RUN apk add --no-cache python3 make g++ 

# Copy package files
COPY package*.json ./

# Install dependencies and rebuild sqlite3
RUN npm ci && npm rebuild sqlite3 --build-from-source

# Copy project files
COPY . .

# Expose API port
EXPOSE 5000

# Start server
CMD ["npm", "start"]
