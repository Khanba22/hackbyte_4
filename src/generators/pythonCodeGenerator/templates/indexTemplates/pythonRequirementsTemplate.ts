import { MetaDataInterface,DatabaseType,StorageType } from "@/interfaces";

export const pythonRequirementsTemplate = (
    metaData: MetaDataInterface
  ): string => {
    const baseDeps = [
      "fastapi",
      "uvicorn[standard]",
      "SQLAlchemy",
      "python-dotenv",
    ];
  
    if (metaData.authentication) {
      baseDeps.push(
        "passlib[bcrypt]",
        "python-jose[cryptography]"
      );

      // Include Google auth dependency if Google auth is enabled
      if (metaData.authenticationMethods?.googleAuth) {
        baseDeps.push("google-auth");
      }
    }
  
    // Add database driver based on type
    switch (metaData.databaseType) {
      case DatabaseType.POSTGRESQL:
        baseDeps.push("psycopg2-binary");
        break;
      case DatabaseType.MYSQL:
        baseDeps.push("pymysql");
        break;
      // SQLite is built-in, no extra driver needed
    }
    
    // Add file storage dependencies
    if (metaData.fileStorage) {
      switch (metaData.storageType) {
        case StorageType.AWS_S3:
          baseDeps.push("boto3");
          break;
        case StorageType.GOOGLE_CLOUD:
          baseDeps.push("google-cloud-storage");
          break;
        case StorageType.AZURE_FILE_STORAGE:
          baseDeps.push("azure-storage-blob");
          break;
      }
    }
  
    return baseDeps.join("\n");
  };