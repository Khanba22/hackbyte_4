import { MetaDataInterface } from "../../interfaces/MetaDataInterface";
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

const s3 = new AWS.S3({
  accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
  secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
  region: process.env.AWS_REGION!,
});

export async function uploadFile(file: Express.Multer.File): Promise<string> {
  const params = {
    Bucket: process.env.AWS_S3_BUCKET_NAME!,
    Key: \`\${Date.now()}-\${file.originalname}\`,
    Body: file.buffer,
    ContentType: file.mimetype,
    ACL: 'public-read',
  };
  const data = await s3.upload(params).promise();
  return data.Location;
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
}
`;
  }

  private generateAzureFileService(): string {
    return `import { BlobServiceClient } from '@azure/storage-blob';
import { Express } from 'express';

const blobServiceClient = BlobServiceClient.fromConnectionString(process.env.AZURE_STORAGE_CONNECTION_STRING!);
const containerName = process.env.AZURE_CONTAINER_NAME!;

export async function uploadFile(file: Express.Multer.File): Promise<string> {
  const containerClient = blobServiceClient.getContainerClient(containerName);
  const blobName = \`\${Date.now()}-\${file.originalname}\`;
  const blockBlobClient = containerClient.getBlockBlobClient(blobName);
  await blockBlobClient.uploadData(file.buffer, {
    blobHTTPHeaders: { blobContentType: file.mimetype },
  });
  return blockBlobClient.url;
}
`;
  }
}

export default ServiceCodeFactory;