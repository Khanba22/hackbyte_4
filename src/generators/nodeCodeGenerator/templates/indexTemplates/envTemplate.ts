import { DatabaseType, StorageType, MetaDataInterface } from "@/interfaces";

const getTemplate = (metadata: MetaDataInterface): string => {
    const db_type = metadata.databaseType;
    let envConfig = "";

    // Database Configuration
    let defaultUrl = "";
    switch (db_type) {
        case DatabaseType.MONGODB:
            defaultUrl = "mongodb://localhost:27017/your-database-name";
            envConfig += `# Database Configuration\n`;
            envConfig += `DATABASE_URL=${defaultUrl}\n`;
            envConfig += `MONGODB_HOST=localhost\n`;
            envConfig += `MONGODB_PORT=27017\n`;
            envConfig += `MONGODB_DATABASE=your-database-name\n`;
            envConfig += `MONGODB_USERNAME=\n`;
            envConfig += `MONGODB_PASSWORD=\n\n`;
            break;
        case DatabaseType.POSTGRESQL:
            defaultUrl = "postgresql://postgres:postgres@localhost:5432/my-database";
            envConfig += `# Database Configuration\n`;
            envConfig += `DATABASE_URL=${defaultUrl}\n`;
            envConfig += `# Optional: Individual database connection parameters\n`;
            envConfig += `# POSTGRES_HOST=localhost\n`;
            envConfig += `# POSTGRES_PORT=5432\n`;
            envConfig += `# POSTGRES_DATABASE=my-database\n`;
            envConfig += `# POSTGRES_USERNAME=postgres\n`;
            envConfig += `# POSTGRES_PASSWORD=postgres\n\n`;
            break;
        case DatabaseType.MYSQL:
            defaultUrl = "mysql://username:password@localhost:3306/your-database-name";
            envConfig += `# Database Configuration\n`;
            envConfig += `DATABASE_URL=${defaultUrl}\n`;
            envConfig += `MYSQL_HOST=localhost\n`;
            envConfig += `MYSQL_PORT=3306\n`;
            envConfig += `MYSQL_DATABASE=your-database-name\n`;
            envConfig += `MYSQL_USERNAME=username\n`;
            envConfig += `MYSQL_PASSWORD=password\n\n`;
            break;
        case DatabaseType.SQLITE:
            defaultUrl = "file:./dev.db";
            envConfig += `# Database Configuration\n`;
            envConfig += `DATABASE_URL=${defaultUrl}\n`;
            envConfig += `SQLITE_PATH=./dev.db\n\n`;
            break;
    }

    // Authentication Configuration
    if (metadata.authentication) {
        envConfig += `# Authentication Configuration\n`;
        envConfig += `AUTH_ENABLED=true\n`;
        envConfig += `JWT_SECRET=your-super-secret-jwt-key-change-this-in-production\n`;
        envConfig += `JWT_EXPIRES_IN=7d\n`;
        envConfig += `REFRESH_TOKEN_SECRET=your-refresh-token-secret-change-this\n`;
        envConfig += `REFRESH_TOKEN_EXPIRES_IN=30Days\n`;
        
        if (metadata.authenticationMethods.emailPassword) {
            envConfig += `EMAIL_PASSWORD_AUTH=true\n`;
            envConfig += `PASSWORD_SALT_ROUNDS=12\n`;
        }
        
        if (metadata.authenticationMethods.googleAuth) {
            envConfig += `GOOGLE_AUTH_ENABLED=true\n`;
            envConfig += `GOOGLE_CLIENT_ID=your-google-client-id\n`;
            envConfig += `GOOGLE_CLIENT_SECRET=your-google-client-secret\n`;
            envConfig += `GOOGLE_REDIRECT_URI=http://localhost:4000/auth/google/callback\n`;
        }
        envConfig += `\n`;
    }

    // File Storage Configuration
    if (metadata.fileStorage) {
        envConfig += `# File Storage Configuration\n`;
        envConfig += `FILE_STORAGE_ENABLED=true\n`;
        
        switch (metadata.storageType) {
            case StorageType.AWS_S3:
                envConfig += `STORAGE_TYPE=AWS_S3\n`;
                envConfig += `AWS_ACCESS_KEY_ID=your-aws-access-key-id\n`;
                envConfig += `AWS_SECRET_ACCESS_KEY=your-aws-secret-access-key\n`;
                envConfig += `AWS_REGION=us-east-1\n`;
                envConfig += `AWS_S3_BUCKET_NAME=your-s3-bucket-name\n`;
                envConfig += `# Optional: For custom S3-compatible endpoints (e.g., DigitalOcean Spaces, MinIO)\n`;
                envConfig += `# AWS_S3_ENDPOINT=\n`;
                envConfig += `# AWS_S3_FORCE_PATH_STYLE=false\n`;
                break;
            case StorageType.GOOGLE_CLOUD:
                envConfig += `STORAGE_TYPE=GOOGLE_CLOUD\n`;
                envConfig += `GCLOUD_PROJECT_ID=your-project-id\n`;
                envConfig += `GCLOUD_CLIENT_EMAIL=your-service-account-email@your-project.iam.gserviceaccount.com\n`;
                envConfig += `GCLOUD_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\\nYour-Private-Key-Here\\n-----END PRIVATE KEY-----"\n`;
                envConfig += `GCLOUD_BUCKET_NAME=your-gcs-bucket-name\n`;
                envConfig += `# Alternative: Use service account key file instead of individual credentials\n`;
                envConfig += `# GOOGLE_APPLICATION_CREDENTIALS=path/to/service-account-key.json\n`;
                break;
            case StorageType.AZURE_FILE_STORAGE:
                envConfig += `STORAGE_TYPE=AZURE_FILE_STORAGE\n`;
                envConfig += `AZURE_STORAGE_CONNECTION_STRING=DefaultEndpointsProtocol=https;AccountName=your-account;AccountKey=your-key;EndpointSuffix=core.windows.net\n`;
                envConfig += `AZURE_CONTAINER_NAME=your-container-name\n`;
                envConfig += `# Alternative: Use individual account name and key\n`;
                envConfig += `# AZURE_STORAGE_ACCOUNT_NAME=your-storage-account-name\n`;
                envConfig += `# AZURE_STORAGE_ACCOUNT_KEY=your-storage-account-key\n`;
                break;
        }
        
        envConfig += `MAX_FILE_SIZE=10485760\n`; // 10MB in bytes
        envConfig += `ALLOWED_FILE_TYPES=jpg,jpeg,png,gif,pdf,doc,docx,txt\n`;
        envConfig += `\n`;
    }

    // Rate Limiter Configuration
    if (metadata.rateLimiterEnabled && metadata.rateLimiterConfig) {
        envConfig += `# Rate Limiter Configuration\n`;
        envConfig += `RATE_LIMITER_ENABLED=true\n`;
        envConfig += `RATE_LIMITER_WINDOW_MS=${metadata.rateLimiterConfig.windowMs}\n`;
        envConfig += `RATE_LIMITER_MAX_REQUESTS=${metadata.rateLimiterConfig.maxRequests}\n`;
        envConfig += `RATE_LIMITER_MAX=${metadata.rateLimiterConfig.max}\n`;
        envConfig += `RATE_LIMITER_STANDARD_HEADERS=${metadata.rateLimiterConfig.standardHeaders || true}\n`;
        envConfig += `RATE_LIMITER_LEGACY_HEADERS=${metadata.rateLimiterConfig.legacyHeaders || false}\n`;
        envConfig += `RATE_LIMITER_SKIP_FAILED_REQUESTS=${metadata.rateLimiterConfig.skipFailedRequests || false}\n`;
        if (metadata.rateLimiterConfig.message) {
            envConfig += `RATE_LIMITER_MESSAGE=${metadata.rateLimiterConfig.message}\n`;
        }
        envConfig += `\n`;
    }

    // CORS Configuration
    if (metadata.corsEnabled && metadata.corsConfig) {
        envConfig += `# CORS Configuration\n`;
        envConfig += `CORS_ENABLED=true\n`;
        envConfig += `CORS_ALLOWED_ORIGINS=${metadata.corsConfig.allowedOrigins.join(',')}\n`;
        envConfig += `CORS_ALLOWED_METHODS=${metadata.corsConfig.allowedMethods.join(',')}\n`;
        envConfig += `CORS_ALLOWED_HEADERS=${metadata.corsConfig.allowedHeaders.join(',')}\n`;
        envConfig += `CORS_ALLOW_CREDENTIALS=${metadata.corsConfig.allowCredentials}\n`;
        if (metadata.corsConfig.maxAge) {
            envConfig += `CORS_MAX_AGE=${metadata.corsConfig.maxAge}\n`;
        }
        if (metadata.corsConfig.preflightContinue !== undefined) {
            envConfig += `CORS_PREFLIGHT_CONTINUE=${metadata.corsConfig.preflightContinue}\n`;
        }
        envConfig += `\n`;
    }

    // WebSocket Configuration
    if (metadata.websocketEnabled && metadata.websocketConfig) {
        envConfig += `# WebSocket Configuration\n`;
        envConfig += `WEBSOCKET_ENABLED=true\n`;
        envConfig += `WEBSOCKET_PATH=${metadata.websocketConfig.path}\n`;
        
        if (metadata.websocketConfig.corsConfig) {
            envConfig += `WEBSOCKET_CORS_ENABLED=true\n`;
            envConfig += `WEBSOCKET_CORS_ALLOWED_ORIGINS=${metadata.websocketConfig.corsConfig.allowedOrigins.join(',')}\n`;
            envConfig += `WEBSOCKET_CORS_ALLOWED_METHODS=${metadata.websocketConfig.corsConfig.allowedMethods.join(',')}\n`;
            envConfig += `WEBSOCKET_CORS_ALLOWED_HEADERS=${metadata.websocketConfig.corsConfig.allowedHeaders.join(',')}\n`;
            envConfig += `WEBSOCKET_CORS_ALLOW_CREDENTIALS=${metadata.websocketConfig.corsConfig.allowCredentials}\n`;
        }
        envConfig += `\n`;
    }

    // General Application Configuration
    envConfig += `# General Application Configuration\n`;
    envConfig += `NODE_ENV=development\n`;
    envConfig += `PORT=4000\n`;
    envConfig += `HOST=localhost\n`;
    envConfig += `API_PREFIX=/api\n`;
    envConfig += `API_VERSION=v1\n`;
    envConfig += `\n`;

    // Logging Configuration
    envConfig += `# Logging Configuration\n`;
    envConfig += `LOG_LEVEL=info\n`;
    envConfig += `LOG_FORMAT=json\n`;
    envConfig += `LOG_FILE_PATH=logs/app.log\n`;
    envConfig += `\n`;

    // Security Headers
    envConfig += `# Security Configuration\n`;
    envConfig += `HELMET_ENABLED=true\n`;
    envConfig += `TRUST_PROXY=false\n`;
    envConfig += `\n`;

    // Session Configuration (if authentication is enabled)
    if (metadata.authentication) {
        envConfig += `# Session Configuration\n`;
        envConfig += `SESSION_SECRET=your-session-secret-change-this-in-production\n`;
        envConfig += `SESSION_MAX_AGE=86400000\n`; // 24 hours in milliseconds
        envConfig += `SESSION_SECURE=false\n`; // Set to true in production with HTTPS
        envConfig += `SESSION_HTTP_ONLY=true\n`;
        envConfig += `\n`;
    }

    // Email Configuration (if email/password auth is enabled)
    if (metadata.authentication && metadata.authenticationMethods.emailPassword) {
        envConfig += `# Email Configuration\n`;
        envConfig += `EMAIL_ENABLED=false\n`;
        envConfig += `SMTP_HOST=smtp.gmail.com\n`;
        envConfig += `SMTP_PORT=587\n`;
        envConfig += `SMTP_SECURE=false\n`;
        envConfig += `SMTP_USER=your-email@gmail.com\n`;
        envConfig += `SMTP_PASSWORD=your-email-password\n`;
        envConfig += `FROM_EMAIL=noreply@yourapp.com\n`;
        envConfig += `FROM_NAME=Your App Name\n`;
        envConfig += `\n`;
    }

    return envConfig;
};



export { getTemplate };