
FROM node:20-alpine

WORKDIR /app

# Install build dependencies for native modules and Python tools
RUN apk add --no-cache python3 make g++ py3-setuptools sqlite-dev

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm install

# Copy project files
COPY . .

# Expose API port
EXPOSE 5000

# Start server
CMD ["npm", "start"]
