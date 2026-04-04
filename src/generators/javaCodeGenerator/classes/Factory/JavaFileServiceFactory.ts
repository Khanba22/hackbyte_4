import {
  awsFileServiceTemplate,
  azureFileServiceTemplate,
  googleFileServiceTemplate,
} from '@/generators/javaCodeGenerator/templates/serviceTemplates/fileServiceTemplates';
import { CodeDataInterface } from '@/interfaces/codeGeneratorInterfaces/CodeDataInterface';
import CodeFactory from './CodeFactory';
import { StorageType } from '@/interfaces';
import { getJavaSourcePath, getDefaultJavaConfig } from '@/generators/javaCodeGenerator/utils/javaTypeMapper';

/**
 * Generates file service code for Java/Spring Boot based on storage type.
 */
class JavaFileServiceFactory extends CodeFactory {
  generateCode(): CodeDataInterface[] {
    const codeDataArr: CodeDataInterface[] = [];

    // Only generate file service if file storage is enabled in metadata
    if (this.metaData?.fileStorage) {
      const javaConfig = this.metaData.javaConfig || getDefaultJavaConfig();
      const srcPath = getJavaSourcePath(javaConfig.basePackage);
      const servicesPath = `${srcPath}/services`;

      const generatedCode = this.generateFileService(javaConfig.basePackage);

      if (generatedCode) {
        codeDataArr.push({
          fileName: 'FileService.java',
          code: generatedCode,
          filePath: servicesPath,
        });
      }
    }

    return codeDataArr;
  }

  private generateFileService(basePackage: string): string {
    if (this.metaData?.storageType === StorageType.AWS_S3) {
      return awsFileServiceTemplate(basePackage);
    } else if (this.metaData?.storageType === StorageType.GOOGLE_CLOUD) {
      return googleFileServiceTemplate(basePackage);
    } else if (this.metaData?.storageType === StorageType.AZURE_FILE_STORAGE) {
      return azureFileServiceTemplate(basePackage);
    }
    return '';
  }
}

export default JavaFileServiceFactory;
