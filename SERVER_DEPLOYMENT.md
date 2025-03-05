# Server Deployment Guide

This guide provides specific instructions for deploying the application on a remote server.

## Prerequisites

- A server with Docker and Docker Compose installed
- SSH access to the server
- Domain name (optional but recommended)

## Deployment Steps

1. **Clone the repository on your server**:
   ```bash
   git clone <your-repository-url>
   cd <repository-directory>
   ```

2. **Update the configuration for server deployment**:

   Edit `docker-compose.yml` to replace `your-server-ip` with your actual server IP or domain name:
   
   ```yaml
   # In the frontend service:
   args:
     - VITE_API_URL=http://your-actual-server-ip-or-domain:5000/api
   
   # And in the environment section:
   environment:
     - NODE_ENV=production
     - VITE_API_URL=http://your-actual-server-ip-or-domain:5000/api
   ```

3. **Update the CORS configuration**:

   Edit `server/server.js` to add your server's domain to the allowed origins:
   
   ```javascript
   const allowedOrigins = [
     'http://localhost:8083',
     'http://localhost:8082',
     'http://your-actual-server-ip-or-domain:8083',
     // Add any other domains that need access to the API
   ];
   ```

4. **Build and start the containers**:
   ```bash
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

## Using a Reverse Proxy (Recommended)

For production deployments, it's recommended to use a reverse proxy like Nginx:

1. **Install Nginx**:
   ```bash
   # Ubuntu
   sudo apt update
   sudo apt install nginx
   
   # CentOS
   sudo yum install epel-release
   sudo yum install nginx
   ```

2. **Create a Nginx configuration file**:
   ```bash
   sudo nano /etc/nginx/sites-available/bizsecure
   ```

3. **Add the following configuration**:
   ```nginx
   server {
       listen 80;
       server_name your-domain.com;
   
       location / {
           proxy_pass http://localhost:8083;
           proxy_http_version 1.1;
           proxy_set_header Upgrade $http_upgrade;
           proxy_set_header Connection 'upgrade';
           proxy_set_header Host $host;
           proxy_cache_bypass $http_upgrade;
       }
   
       location /api {
           proxy_pass http://localhost:5000;
           proxy_http_version 1.1;
           proxy_set_header Upgrade $http_upgrade;
           proxy_set_header Connection 'upgrade';
           proxy_set_header Host $host;
           proxy_cache_bypass $http_upgrade;
       }
   }
   ```

4. **Enable the site and restart Nginx**:
   ```bash
   # Ubuntu
   sudo ln -s /etc/nginx/sites-available/bizsecure /etc/nginx/sites-enabled/
   sudo nginx -t
   sudo systemctl restart nginx
   
   # CentOS
   sudo ln -s /etc/nginx/sites-available/bizsecure /etc/nginx/conf.d/
   sudo nginx -t
   sudo systemctl restart nginx
   ```

5. **Update the VITE_API_URL in docker-compose.yml**:
   ```yaml
   - VITE_API_URL=http://your-domain.com/api
   ```

## SSL Configuration (Recommended)

For secure HTTPS connections, install Certbot to obtain a free SSL certificate:

```bash
# Ubuntu
sudo apt install certbot python3-certbot-nginx
sudo certbot --nginx -d your-domain.com

# CentOS
sudo yum install certbot python3-certbot-nginx
sudo certbot --nginx -d your-domain.com
```

After installing the certificate, update the VITE_API_URL to use HTTPS:

```yaml
- VITE_API_URL=https://your-domain.com/api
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
   curl http://your-server-ip:5000/api/health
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

7. **Test CORS with a browser tool**:
   Use a browser extension like "CORS Unblock" to test if CORS issues are preventing API access.

Remember to replace `your-domain.com` and `your-server-ip` with your actual domain name or server IP address throughout this guide. 