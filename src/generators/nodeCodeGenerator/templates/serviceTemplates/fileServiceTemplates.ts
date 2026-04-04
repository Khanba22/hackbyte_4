export const awsFileServiceTemplate = `
import AWS from "aws-sdk";
import { Express } from "express";
import logger from "@/src/utils/logger";
// Validate required environment variables
if (!process.env.AWS_ACCESS_KEY_ID) {
  throw new Error("AWS_ACCESS_KEY_ID environment variable is required");
}
if (!process.env.AWS_SECRET_ACCESS_KEY) {
  throw new Error("AWS_SECRET_ACCESS_KEY environment variable is required");
}
if (!process.env.AWS_REGION) {
  throw new Error("AWS_REGION environment variable is required");
}
if (!process.env.AWS_S3_BUCKET_NAME) {
  throw new Error("AWS_S3_BUCKET_NAME environment variable is required");
}

// Configure AWS SDK
AWS.config.update({
  accessKeyId: process.env.AWS_ACCESS_KEY_ID,
  secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  region: process.env.AWS_REGION,
});

class FileService {
  private s3 = new AWS.S3();
  async uploadFile(file: Express.Multer.File): Promise<string> {
    try {
      const params = {
        Bucket: process.env.AWS_S3_BUCKET_NAME,
        Key: \`\${Date.now()}-\${file.originalname}\`,
        Body: file.buffer,
        ContentType: file.mimetype,
      };

      const data = await this.s3.upload(params).promise();
      return data.Location;
    } catch (error) {
      logger.error("AWS S3 upload error:", error);
      throw new Error("Failed to upload file to S3");
    }
  }

  async deleteFile(fileUrl: string): Promise<void> {
    try {
      const url = new URL(fileUrl);
      const key = url.pathname.substring(1); // Remove leading slash

      const params = {
        Bucket: process.env.AWS_S3_BUCKET_NAME,
        Key: key,
      };

      await this.s3.deleteObject(params).promise();
    } catch (error) {
      logger.error("AWS S3 delete error:", error);
      throw new Error("Failed to delete file from S3");
    }
  }
}
const fileService = new FileService();
export default fileService;
`;

export const googleFileServiceTemplate = `
import { Storage } from "@google-cloud/storage";
import { Express } from "express";
import logger from "@/src/utils/logger";

// Validate required environment variables
if (!process.env.GCLOUD_PROJECT_ID) {
  throw new Error("GCLOUD_PROJECT_ID environment variable is required");
}
if (!process.env.GCLOUD_CLIENT_EMAIL) {
  throw new Error("GCLOUD_CLIENT_EMAIL environment variable is required");
}
if (!process.env.GCLOUD_PRIVATE_KEY) {
  throw new Error("GCLOUD_PRIVATE_KEY environment variable is required");
}
if (!process.env.GCLOUD_BUCKET_NAME) {
  throw new Error("GCLOUD_BUCKET_NAME environment variable is required");
}

const storage = new Storage({
  projectId: process.env.GCLOUD_PROJECT_ID,
  credentials: {
    client_email: process.env.GCLOUD_CLIENT_EMAIL,
    private_key: process.env.GCLOUD_PRIVATE_KEY.replace(/\\\\n/g, String.fromCharCode(10)),
  },
});
const bucket = storage.bucket(process.env.GCLOUD_BUCKET_NAME);

class FileService {
  async uploadFile(file: Express.Multer.File): Promise<string> {
    try {
      const blob = bucket.file(\`\${Date.now()}-\${file.originalname}\`);
      const blobStream = blob.createWriteStream({
        resumable: false,
        contentType: file.mimetype,
        public: true,
      });

      await new Promise((resolve, reject) => {
        blobStream.on('finish', resolve);
        blobStream.on('error', reject);
        blobStream.end(file.buffer);
      });

      return \`https://storage.googleapis.com/\${bucket.name}/\${blob.name}\`;
    } catch (error) {
      logger.error("Google Cloud Storage upload error:", error);
      throw new Error("Failed to upload file to Google Cloud Storage");
    }
  }

  async deleteFile(fileUrl: string): Promise<void> {
    try {
      const url = new URL(fileUrl);
      const fileName = url.pathname.split('/').pop()!;
      const fileObj = bucket.file(fileName);

      await fileObj.delete();
    } catch (error) {
      logger.error("Google Cloud Storage delete error:", error);
      throw new Error("Failed to delete file from Google Cloud Storage");
    }
  }
}
const fileService = new FileService();
export default fileService;
`;

export const azureFileServiceTemplate = `
import { BlobServiceClient } from "@azure/storage-blob";
import { Express } from "express";
import logger from "@/src/utils/logger";

// Validate required environment variables
if (!process.env.AZURE_STORAGE_CONNECTION_STRING) {
  throw new Error("AZURE_STORAGE_CONNECTION_STRING environment variable is required");
}
if (!process.env.AZURE_CONTAINER_NAME) {
  throw new Error("AZURE_CONTAINER_NAME environment variable is required");
}

const blobServiceClient = BlobServiceClient.fromConnectionString(process.env.AZURE_STORAGE_CONNECTION_STRING);
const containerName = process.env.AZURE_CONTAINER_NAME;

class FileService {
  async uploadFile(file: Express.Multer.File): Promise<string> {
    try {
      const containerClient = blobServiceClient.getContainerClient(containerName);
      const blobName = \`\${Date.now()}-\${file.originalname}\`;
      const blockBlobClient = containerClient.getBlockBlobClient(blobName);

      await blockBlobClient.uploadData(file.buffer, {
        blobHTTPHeaders: { blobContentType: file.mimetype },
      });

      return blockBlobClient.url;
    } catch (error) {
      logger.error("Azure Blob Storage upload error:", error);
      throw new Error("Failed to upload file to Azure Blob Storage");
    }
  }

  async deleteFile(fileUrl: string): Promise<void> {
    try {
      const url = new URL(fileUrl);
      const blobName = url.pathname.split('/').pop()!;
      const containerClient = blobServiceClient.getContainerClient(containerName);
      const blockBlobClient = containerClient.getBlockBlobClient(blobName);

      await blockBlobClient.delete();
    } catch (error) {
      logger.error("Azure Blob Storage delete error:", error);
      throw new Error("Failed to delete file from Azure Blob Storage");
    }
  }
}
const fileService = new FileService();
export default fileService;
`;
