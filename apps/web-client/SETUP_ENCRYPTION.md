# Setup Frontend Encryption

## Quick Setup

Create a `.env` file in this directory with the following content:

```bash
# Enable Client-Side Encryption
VITE_ENABLE_CLIENT_ENCRYPTION=true

# Encryption Master Key (should match backend)
VITE_ENCRYPTION_MASTER_KEY=default-master-key-change-in-production

# API Configuration
VITE_API_URL=http://localhost:3001/api

# WebSocket Configuration
VITE_ENABLE_WEBSOCKET=true
VITE_WS_URL=ws://localhost:3001
```

## Create .env File

Run this command in the terminal:

```bash
cd bizsecure-portal/apps/web-client

cat > .env << 'ENVFILE'
VITE_ENABLE_CLIENT_ENCRYPTION=true
VITE_ENCRYPTION_MASTER_KEY=default-master-key-change-in-production
VITE_API_URL=http://localhost:3001/api
VITE_ENABLE_WEBSOCKET=true
VITE_WS_URL=ws://localhost:3001
ENVFILE
```

## Restart Dev Server

After creating the .env file:

```bash
npm run dev
```

## Verify Encryption is Enabled

1. Open browser console
2. You should see: `VITE_ENABLE_CLIENT_ENCRYPTION: true`
3. Check Network tab - API responses should show encrypted data
4. Products should display correctly (auto-decrypted)

## Disable Encryption (if needed)

Set in `.env`:
```bash
VITE_ENABLE_CLIENT_ENCRYPTION=false
```

Or in browser console:
```javascript
localStorage.setItem('disable_encryption', 'true');
// Reload page
```

## Production Setup

**⚠️ IMPORTANT:** Change the master key before deploying to production!

```bash
VITE_ENCRYPTION_MASTER_KEY="your-very-secure-production-key-here"
```

The key should:
- Be at least 32 characters
- Include random characters
- Never be committed to Git
- Match the backend encryption key (if using compatible encryption)
