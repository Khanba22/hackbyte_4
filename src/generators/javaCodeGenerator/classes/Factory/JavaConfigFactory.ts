import { CodeDataInterface } from '@/interfaces/codeGeneratorInterfaces/CodeDataInterface';
import CodeFactory from './CodeFactory';
import {
  databaseConfigTemplate,
  webConfigTemplate,
  swaggerConfigTemplate,
  beanConfigTemplate,
} from '@/generators/javaCodeGenerator/templates/configTemplates';
import { getJavaSourcePath, getDefaultJavaConfig } from '@/generators/javaCodeGenerator/utils/javaTypeMapper';

/**
 * Generates Spring Boot configuration classes:
 * - DatabaseConfig.java
 * - WebConfig.java (CORS)
 * - SwaggerConfig.java (if springdoc-openapi)
 * - BeanConfig.java
 */
class JavaConfigFactory extends CodeFactory {
  generateCode(): CodeDataInterface[] {
    const javaConfig = this.metaData.javaConfig || getDefaultJavaConfig();
    const srcPath = getJavaSourcePath(javaConfig.basePackage);
    const configPath = `${srcPath}/config`;
    const codeDataArr: CodeDataInterface[] = [];

    // DatabaseConfig
    codeDataArr.push({
      code: databaseConfigTemplate(javaConfig.basePackage),
      fileName: 'DatabaseConfig.java',
      filePath: configPath,
    });

    // WebConfig (CORS)
    if (this.metaData.corsEnabled) {
      codeDataArr.push({
        code: webConfigTemplate(this.metaData, javaConfig.basePackage),
        fileName: 'WebConfig.java',
        filePath: configPath,
      });
    }

    // Always generate SwaggerConfig.java as a core feature
    codeDataArr.push({
      code: swaggerConfigTemplate(this.metaData, javaConfig.basePackage),
      fileName: 'SwaggerConfig.java',
      filePath: configPath,
    });

    // BeanConfig
    codeDataArr.push({
      code: beanConfigTemplate(javaConfig.basePackage),
      fileName: 'BeanConfig.java',
      filePath: configPath,
    });

    return codeDataArr;
  }
}

export default JavaConfigFactory;
