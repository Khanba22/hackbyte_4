import {
  awsFileServiceTemplate,
  azureFileServiceTemplate,
  googleFileServiceTemplate,
} from "@/generators/pythonCodeGenerator/templates/serviceTemplates/fileServiceTemplates";
import { CodeDataInterface } from "@/interfaces/codeGeneratorInterfaces/CodeDataInterface";
import CodeFactory from "./CodeFactory";
import { StorageType } from "@/interfaces";

class PythonServiceCodeFactory extends CodeFactory {
  generateCode(): CodeDataInterface[] {
    const codeDataArr: CodeDataInterface[] = [];

    // Only generate file service if file storage is enabled in metadata
    if (this.metaData?.fileStorage) {
      // STRICT ADHERENCE: Single file name and path
      const generatedCode = this.generateFileService();

      if (generatedCode) {
        codeDataArr.push({
          fileName: "file_service.py", // MUST BE fileService.py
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
    // Return the Python-translated AWS template content
    return awsFileServiceTemplate;
  }

  private generateGoogleFileService(): string {
    // Return the Python-translated Google template content
    return googleFileServiceTemplate;
  }

  private generateAzureFileService(): string {
    // Return the Python-translated Azure template content
    return azureFileServiceTemplate;
  }
}

export default PythonServiceCodeFactory;
