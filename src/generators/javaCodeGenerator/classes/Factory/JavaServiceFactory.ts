import { CodeDataInterface } from '@/interfaces/codeGeneratorInterfaces/CodeDataInterface';
import CodeFactory from './CodeFactory';
import { serviceTemplate } from '@/generators/javaCodeGenerator/templates/serviceTemplate';
import { getJavaSourcePath, getDefaultJavaConfig } from '@/generators/javaCodeGenerator/utils/javaTypeMapper';

/**
 * Generates Spring Service classes for all models with CRUD operations.
 */
class JavaServiceFactory extends CodeFactory {
  generateCode(): CodeDataInterface[] {
    const javaConfig = this.metaData.javaConfig || getDefaultJavaConfig();
    const srcPath = getJavaSourcePath(javaConfig.basePackage);
    const codeDataArr: CodeDataInterface[] = [];

    for (const model of this.models) {
      const code = serviceTemplate(model, javaConfig.basePackage);
      codeDataArr.push({
        code,
        fileName: `${model.name}Service.java`,
        filePath: `${srcPath}/features/${model.name.toLowerCase()}`,
      });
    }

    return codeDataArr;
  }
}

export default JavaServiceFactory;
