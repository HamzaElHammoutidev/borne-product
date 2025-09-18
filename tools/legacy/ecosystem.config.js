module.exports = {
    apps: [{
        name: "invoice-api",
        script: "server.js",
        instances: 1,           // For local testing, one instance is enough
        autorestart: true,
        watch: true,            // Auto-reload on file changes (useful for development)
        max_memory_restart: "300M",
        env: {
            NODE_ENV: "development",
            PORT: 5000
        }
    }]
};