import { CodeDataInterface } from '@/interfaces/codeGeneratorInterfaces/CodeDataInterface';
import CodeFactory from './CodeFactory';
import { entityTemplate } from '@/generators/javaCodeGenerator/templates/entityTemplate';
import { getJavaSourcePath, getDefaultJavaConfig } from '@/generators/javaCodeGenerator/utils/javaTypeMapper';

/**
 * Generates JPA Entity classes for all models.
 * Each entity is placed under features/{modelName}/ directory.
 */
class JavaEntityFactory extends CodeFactory {
  generateCode(): CodeDataInterface[] {
    const javaConfig = this.metaData.javaConfig || getDefaultJavaConfig();
    const srcPath = getJavaSourcePath(javaConfig.basePackage);
    const codeDataArr: CodeDataInterface[] = [];

    for (const model of this.models) {
      const code = entityTemplate(model, javaConfig.basePackage);
      codeDataArr.push({
        code,
        fileName: `${model.name}Entity.java`,
        filePath: `${srcPath}/features/${model.name.toLowerCase()}`,
      });
    }

    return codeDataArr;
  }
}

export default JavaEntityFactory;
