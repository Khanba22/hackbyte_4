import { CodeDataInterface } from '@/interfaces/codeGeneratorInterfaces/CodeDataInterface';
import CodeFactory from './CodeFactory';
import { controllerTemplate } from '@/generators/javaCodeGenerator/templates/controllerTemplate';
import { getJavaSourcePath, getDefaultJavaConfig } from '@/generators/javaCodeGenerator/utils/javaTypeMapper';

/**
 * Generates Spring Boot RestController classes for all models.
 */
class JavaControllerFactory extends CodeFactory {
  generateCode(): CodeDataInterface[] {
    const javaConfig = this.metaData.javaConfig || getDefaultJavaConfig();
    const srcPath = getJavaSourcePath(javaConfig.basePackage);
    const codeDataArr: CodeDataInterface[] = [];

    for (const model of this.models) {
      const code = controllerTemplate(model, javaConfig.basePackage);
      codeDataArr.push({
        code,
        fileName: `${model.name}Controller.java`,
        filePath: `${srcPath}/features/${model.name.toLowerCase()}`,
      });
    }

    return codeDataArr;
  }
}

export default JavaControllerFactory;
