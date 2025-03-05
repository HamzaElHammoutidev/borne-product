# Server Deployment Guide for ubermensch-staging.com

This guide provides specific instructions for deploying the application on your server with the domain ubermensch-staging.com.

## Prerequisites

- A server with Docker and Docker Compose installed
- SSH access to the server
- Domain name: ubermensch-staging.com (already configured)

## Deployment Steps

1. **Clone the repository on your server**:
   ```bash
   git clone <your-repository-url>
   cd <repository-directory>
   ```

2. **Verify the configuration for server deployment**:

   The `docker-compose.yml` file should have these settings:
   
   ```yaml
   # In the frontend service:
   args:
     - VITE_API_URL=http://ubermensch-staging.com:5000/api
   
   # And in the environment section:
   environment:
     - NODE_ENV=production
     - VITE_API_URL=http://ubermensch-staging.com:5000/api
   ```

3. **Verify the CORS configuration**:

   The `server/server.js` file should include your domain in the allowed origins:
   
   ```javascript
   const allowedOrigins = [
     'http://localhost:8083',
     'http://localhost:8082',
     'http://92.112.193.67:8083',
     'http://ubermensch-staging.com:8083',
     'https://ubermensch-staging.com:8083',
     'http://ubermensch-staging.com',
     'https://ubermensch-staging.com',
   ];
   ```

4. **Build and start the containers**:
   ```bash
   docker-compose down
   docker-compose up -d --build
   ```

5. **Verify the services are running**:
   ```bash
   docker-compose ps
   ```

## Firewall Configuration

Ensure your server's firewall allows traffic on the required ports:

```bash
# For UFW (Ubuntu)
sudo ufw allow 8083/tcp
sudo ufw allow 5000/tcp

# For firewalld (CentOS/RHEL)
sudo firewall-cmd --permanent --add-port=8083/tcp
sudo firewall-cmd --permanent --add-port=5000/tcp
sudo firewall-cmd --reload
```

## Using Nginx as a Reverse Proxy (Recommended)

For better security and flexibility, set up Nginx as a reverse proxy:

1. **Install Nginx** (if not already installed):
   ```bash
   # Ubuntu
   sudo apt update
   sudo apt install nginx
   
   # CentOS
   sudo yum install epel-release
   sudo yum install nginx
   ```

2. **Use the provided Nginx configuration file**:
   ```bash
   sudo cp nginx-ubermensch.conf /etc/nginx/sites-available/ubermensch
   ```

3. **Enable the site and restart Nginx**:
   ```bash
   # Ubuntu
   sudo ln -s /etc/nginx/sites-available/ubermensch /etc/nginx/sites-enabled/
   sudo nginx -t
   sudo systemctl restart nginx
   
   # CentOS
   sudo cp /etc/nginx/sites-available/ubermensch /etc/nginx/conf.d/
   sudo nginx -t
   sudo systemctl restart nginx
   ```

4. **Update the VITE_API_URL in docker-compose.yml** (if using Nginx):
   ```yaml
   - VITE_API_URL=http://ubermensch-staging.com/api
   ```

## SSL Configuration (Recommended)

For secure HTTPS connections, install Certbot to obtain a free SSL certificate:

```bash
# Ubuntu
sudo apt install certbot python3-certbot-nginx
sudo certbot --nginx -d ubermensch-staging.com

# CentOS
sudo yum install certbot python3-certbot-nginx
sudo certbot --nginx -d ubermensch-staging.com
```

After installing the certificate, update the VITE_API_URL to use HTTPS:

```yaml
- VITE_API_URL=https://ubermensch-staging.com/api
```

## Troubleshooting Server Deployment

1. **Check if the containers are running**:
   ```bash
   docker-compose ps
   ```

2. **View the container logs**:
   ```bash
   docker-compose logs
   ```

3. **Check if the ports are accessible**:
   ```bash
   # Test the backend API
   curl http://localhost:5000/api/health
   
   # Test from another machine
   curl http://ubermensch-staging.com:5000/api/health
   ```

4. **Check the server's firewall status**:
   ```bash
   # UFW
   sudo ufw status
   
   # firewalld
   sudo firewall-cmd --list-all
   ```

5. **Verify Nginx configuration**:
   ```bash
   sudo nginx -t
   ```

6. **Check Nginx error logs**:
   ```bash
   sudo tail -f /var/log/nginx/error.log
   ```

7. **Browser Issues**:
   - The error "net::ERR_BLOCKED_BY_CLIENT" might be caused by browser extensions (like ad blockers)
   - Try disabling browser extensions or using an incognito window
   - Clear browser cache and cookies

8. **Test CORS with a browser tool**:
   Use a browser extension like "CORS Unblock" to test if CORS issues are preventing API access.

## Specific Issues with ubermensch-staging.com

If you're still having issues with the domain, try these additional steps:

1. **DNS Verification**:
   ```bash
   nslookup ubermensch-staging.com
   ```
   Make sure it resolves to your server's IP address.

2. **Test direct IP access**:
   Try accessing the application using the IP address directly to rule out DNS issues:
   ```
   http://92.112.193.67:8083
   ```

3. **Check for domain restrictions**:
   Some hosting providers or firewalls might have restrictions on domains. Check your hosting provider's documentation.

4. **Update frontend build with correct domain**:
   If you're still having issues, try rebuilding the frontend with the domain hardcoded:
   ```bash
   docker-compose down
   docker-compose build --build-arg VITE_API_URL=http://ubermensch-staging.com:5000/api frontend
   docker-compose up -d
   ``` 