import { CodeDataInterface } from "../../interfaces/CodeDataInterface";
import CodeFactory from "./CodeFactory";

class ServiceCodeFactory extends CodeFactory {
  generateCode(): CodeDataInterface[] {
    const codeDataArr: CodeDataInterface[] = [];
    
    // Only generate file service if file storage is enabled in metadata
    if (this.metaData?.fileStorage) {
      codeDataArr.push({
        fileName: "fileService.ts",
        code: this.generateFileService()
      });
    }
    
    return codeDataArr;
  }

  private generateFileService(): string {
    if (this.metaData?.storageType === "AWS S3") {
      return this.generateAWSFileService();
    } else if (this.metaData?.storageType === "Google Cloud") {
      return this.generateGoogleFileService();
      } else if (this.metaData?.storageType === "Azure File Storage") {
      return this.generateAzureFileService();
    }
    return "";
  }

  private generateAWSFileService(): string {
    return `import AWS from 'aws-sdk';
import { Express } from 'express';

// Configure AWS SDK
AWS.config.update({
  accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
  secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
  region: process.env.AWS_REGION!,
});

const s3 = new AWS.S3();

export async function uploadFile(file: Express.Multer.File): Promise<string> {
  try {
    const params = {
      Bucket: process.env.AWS_S3_BUCKET_NAME!,
      Key: \`\${Date.now()}-\${file.originalname}\`,
      Body: file.buffer,
      ContentType: file.mimetype,
      ACL: 'public-read',
    };
    
    const data = await s3.upload(params).promise();
    return data.Location;
  } catch (error) {
    console.error('AWS S3 upload error:', error);
    throw new Error('Failed to upload file to S3');
  }
}

export async function deleteFile(fileUrl: string): Promise<void> {
  try {
    const url = new URL(fileUrl);
    const key = url.pathname.substring(1); // Remove leading slash
    
    const params = {
      Bucket: process.env.AWS_S3_BUCKET_NAME!,
      Key: key,
    };
    
    await s3.deleteObject(params).promise();
  } catch (error) {
    console.error('AWS S3 delete error:', error);
    throw new Error('Failed to delete file from S3');
  }
}
`;
  }

  private generateGoogleFileService(): string {
    return `import { Storage } from '@google-cloud/storage';
import { Express } from 'express';

const storage = new Storage({
  projectId: process.env.GCLOUD_PROJECT_ID!,
  credentials: {
    client_email: process.env.GCLOUD_CLIENT_EMAIL!,
    private_key: process.env.GCLOUD_PRIVATE_KEY!.replace(/\\n/g, '\n'),
  },
});
const bucket = storage.bucket(process.env.GCLOUD_BUCKET_NAME!);

export async function uploadFile(file: Express.Multer.File): Promise<string> {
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
    console.error('Google Cloud Storage upload error:', error);
    throw new Error('Failed to upload file to Google Cloud Storage');
  }
}

export async function deleteFile(fileUrl: string): Promise<void> {
  try {
    const url = new URL(fileUrl);
    const fileName = url.pathname.split('/').pop()!;
    const file = bucket.file(fileName);
    
    await file.delete();
  } catch (error) {
    console.error('Google Cloud Storage delete error:', error);
    throw new Error('Failed to delete file from Google Cloud Storage');
  }
}
`;
  }

  private generateAzureFileService(): string {
    return `import { BlobServiceClient } from '@azure/storage-blob';
import { Express } from 'express';

const blobServiceClient = BlobServiceClient.fromConnectionString(process.env.AZURE_STORAGE_CONNECTION_STRING!);
const containerName = process.env.AZURE_CONTAINER_NAME!;

export async function uploadFile(file: Express.Multer.File): Promise<string> {
  try {
    const containerClient = blobServiceClient.getContainerClient(containerName);
    const blobName = \`\${Date.now()}-\${file.originalname}\`;
    const blockBlobClient = containerClient.getBlockBlobClient(blobName);
    
    await blockBlobClient.uploadData(file.buffer, {
      blobHTTPHeaders: { blobContentType: file.mimetype },
    });
    
    return blockBlobClient.url;
  } catch (error) {
    console.error('Azure Blob Storage upload error:', error);
    throw new Error('Failed to upload file to Azure Blob Storage');
  }
}

export async function deleteFile(fileUrl: string): Promise<void> {
  try {
    const url = new URL(fileUrl);
    const blobName = url.pathname.split('/').pop()!;
    const containerClient = blobServiceClient.getContainerClient(containerName);
    const blockBlobClient = containerClient.getBlockBlobClient(blobName);
    
    await blockBlobClient.delete();
  } catch (error) {
    console.error('Azure Blob Storage delete error:', error);
    throw new Error('Failed to delete file from Azure Blob Storage');
  }
}
`;
  }
}

export default ServiceCodeFactory;