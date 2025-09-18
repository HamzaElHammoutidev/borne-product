# Use Node.js as the build environment
FROM node:20-alpine as build

# Set working directory
WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies with increased network timeout and retry
RUN npm config set registry https://registry.npmjs.org/ && \
    npm config set fetch-retry-mintimeout 20000 && \
    npm config set fetch-retry-maxtimeout 120000 && \
    npm install --no-fund --no-audit --prefer-offline

# Copy project files
COPY . .

# Build the application with environment variable to ensure mock services are used in production build
RUN VITE_USE_MOCK_SERVICES=true npm run build

# Production stage using Nginx
FROM nginx:alpine

# Copy built files from build stage
COPY --from=build /app/dist /usr/share/nginx/html

# Copy nginx configuration
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Expose port
EXPOSE 8082

# Start Nginx
CMD ["nginx", "-g", "daemon off;"]
