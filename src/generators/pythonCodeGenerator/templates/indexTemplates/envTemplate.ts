import { DatabaseType, MetaDataInterface,StorageType } from "@/interfaces";

export const pythonEnvTemplate = (metadata: MetaDataInterface): string => {
    let envConfig = `# Environment variables for the FastAPI application\n\n`;
  
    // Database Configuration
    let defaultUrl = "";
    switch (metadata.databaseType) {
      case DatabaseType.POSTGRESQL:
        defaultUrl = "postgresql://postgres:postgres@localhost:5432";
        break;
      case DatabaseType.MYSQL:
        defaultUrl = "mysql+pymysql://user:password@localhost:3306/mydatabase";
        break;
      case DatabaseType.SQLITE:
        defaultUrl = "sqlite:///./sql_app.db";
        break;
      default:
        defaultUrl = "sqlite:///./sql_app.db"; // Default to SQLite
    }
    envConfig += `# 1. Database Configuration\n`;
    envConfig += `DATABASE_URL=${defaultUrl}\n\n`;
  
    // Authentication Configuration
    if (metadata.authentication) {
      envConfig += `# 2. Authentication (JWT) Configuration\n`;
      envConfig += `JWT_SECRET=your-super-secret-key-change-this-in-production\n`;
      envConfig += `JWT_REFRESH_SECRET=your-super-secret-refresh-key-change-this\n`;
      envConfig += `JWT_EXPIRES_IN_MINUTES=15\n`;
      envConfig += `JWT_REFRESH_EXPIRES_DAYS=7\n\n`;
      
      if (metadata.authenticationMethods.googleAuth) {
          envConfig += `# 3. Google OAuth Configuration\n`;
          envConfig += `GOOGLE_CLIENT_ID=your-google-client-id-here.apps.googleusercontent.com\n\n`;
      }
    }
  
    // File Storage Configuration
    if (metadata.fileStorage) {
      envConfig += `# 4. File Storage Configuration\n`;
      switch (metadata.storageType) {
        case StorageType.AWS_S3:
          envConfig += `STORAGE_TYPE=AWS_S3\n`;
          envConfig += `AWS_ACCESS_KEY_ID=your-aws-access-key-id\n`;
          envConfig += `AWS_SECRET_ACCESS_KEY=your-aws-secret-access-key\n`;
          envConfig += `AWS_S3_BUCKET_NAME=your-s3-bucket-name\n`;
          envConfig += `AWS_REGION=us-east-1\n\n`;
          break;
        // Add cases for Google Cloud and Azure if needed
      }
    }
    
    // Logging Configuration
    envConfig += `# 5. Logging Configuration\n`;
    envConfig += `LOGGING_ENABLED=true\n`;
    envConfig += `LOG_LEVEL=INFO\n`;
    envConfig += `LOG_DIR=logs\n`;
    envConfig += `LOG_FILE=app.log\n\n`;
    
    return envConfig;
  };