import { CodeDataInterface } from '@/interfaces/codeGeneratorInterfaces/CodeDataInterface';
import CodeFactory from './CodeFactory';
import { pomTemplate } from '@/generators/javaCodeGenerator/templates/pomTemplate';
import { applicationTemplate } from '@/generators/javaCodeGenerator/templates/applicationTemplate';
import { applicationYmlTemplate } from '@/generators/javaCodeGenerator/templates/applicationYmlTemplate';
import { getJavaSourcePath, getDefaultJavaConfig } from '@/generators/javaCodeGenerator/utils/javaTypeMapper';

/**
 * Generates boilerplate files for a Spring Boot project:
 * - pom.xml
 * - Application.java
 * - application.yml
 */
class JavaBoilerPlateFactory extends CodeFactory {
  generateCode(): CodeDataInterface[] {
    const javaConfig = this.metaData.javaConfig || getDefaultJavaConfig();
    const srcPath = getJavaSourcePath(javaConfig.basePackage);

    return [
      {
        code: pomTemplate(this.metaData),
        fileName: 'pom.xml',
        filePath: '',
      },
      {
        code: applicationTemplate(javaConfig),
        fileName: 'Application.java',
        filePath: srcPath,
      },
      {
        code: applicationYmlTemplate(this.metaData),
        fileName: 'application.yml',
        filePath: 'src/main/resources',
      },
    ];
  }
}

export default JavaBoilerPlateFactory;
