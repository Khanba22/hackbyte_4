import {
  awsFileServiceTemplate,
  azureFileServiceTemplate,
  googleFileServiceTemplate,
} from "@/generators/nodeCodeGenerator/templates/serviceTemplates/fileServiceTemplates";
import { CodeDataInterface } from "@/interfaces/codeGeneratorInterfaces/CodeDataInterface";
import CodeFactory from "./CodeFactory";
import { StorageType } from "@/interfaces";

class ServiceCodeFactory extends CodeFactory {
  /**
   * Generates file service code based on storage type configuration.
   * Similar to PythonServiceCodeFactory but for TypeScript/Node.js.
   */
  generateCode(): CodeDataInterface[] {
    const codeDataArr: CodeDataInterface[] = [];

    // Only generate file service if file storage is enabled in metadata
    if (this.metaData?.fileStorage) {
      // STRICT ADHERENCE: Single file name and path
      const generatedCode = this.generateFileService();

      if (generatedCode) {
        codeDataArr.push({
          fileName: "FileService.ts", // MUST BE FileService.ts
          code: generatedCode,
          filePath: "src/services", // MUST BE src/services
        });
      }
    }

    return codeDataArr;
  }

  private generateFileService(): string {
    if (this.metaData?.storageType === StorageType.AWS_S3) {
      return this.generateAWSFileService();
    } else if (this.metaData?.storageType === StorageType.GOOGLE_CLOUD) {
      return this.generateGoogleFileService();
    } else if (this.metaData?.storageType === StorageType.AZURE_FILE_STORAGE) {
      return this.generateAzureFileService();
    }
    return "";
  }

  private generateAWSFileService(): string {
    return awsFileServiceTemplate;
  }

  private generateGoogleFileService(): string {
    return googleFileServiceTemplate;
  }

  private generateAzureFileService(): string {
    return azureFileServiceTemplate;
  }
}

export default ServiceCodeFactory;
