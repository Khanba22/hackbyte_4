import { CodeDataInterface } from '@/interfaces/codeGeneratorInterfaces/CodeDataInterface';
import CodeFactory from './CodeFactory';
import {
  globalExceptionHandlerTemplate,
  customExceptionTemplate,
  apiResponseTemplate,
  baseEntityTemplate,
  baseRepositoryTemplate,
} from '@/generators/javaCodeGenerator/templates/commonTemplates';
import { getJavaSourcePath, getDefaultJavaConfig } from '@/generators/javaCodeGenerator/utils/javaTypeMapper';

/**
 * Generates shared infrastructure classes:
 * - GlobalExceptionHandler.java
 * - CustomException.java
 * - ApiResponse.java
 * - BaseEntity.java
 * - BaseRepository.java
 */
class JavaCommonFactory extends CodeFactory {
  generateCode(): CodeDataInterface[] {
    const javaConfig = this.metaData.javaConfig || getDefaultJavaConfig();
    const srcPath = getJavaSourcePath(javaConfig.basePackage);
    const basePackage = javaConfig.basePackage;

    return [
      {
        code: globalExceptionHandlerTemplate(basePackage),
        fileName: 'GlobalExceptionHandler.java',
        filePath: `${srcPath}/common/exceptions`,
      },
      {
        code: customExceptionTemplate(basePackage),
        fileName: 'CustomException.java',
        filePath: `${srcPath}/common/exceptions`,
      },
      {
        code: apiResponseTemplate(basePackage),
        fileName: 'ApiResponse.java',
        filePath: `${srcPath}/common/response`,
      },
      {
        code: baseEntityTemplate(basePackage),
        fileName: 'BaseEntity.java',
        filePath: `${srcPath}/common/base`,
      },
      {
        code: baseRepositoryTemplate(basePackage),
        fileName: 'BaseRepository.java',
        filePath: `${srcPath}/common/base`,
      },
    ];
  }
}

export default JavaCommonFactory;
