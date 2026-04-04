import { CodeDataInterface } from '@/interfaces/codeGeneratorInterfaces/CodeDataInterface';
import CodeFactory from './CodeFactory';
import { repositoryTemplate } from '@/generators/javaCodeGenerator/templates/repositoryTemplate';
import { getJavaSourcePath, getDefaultJavaConfig } from '@/generators/javaCodeGenerator/utils/javaTypeMapper';

/**
 * Generates Spring Data JPA Repository interfaces for all models.
 */
class JavaRepositoryFactory extends CodeFactory {
  generateCode(): CodeDataInterface[] {
    const javaConfig = this.metaData.javaConfig || getDefaultJavaConfig();
    const srcPath = getJavaSourcePath(javaConfig.basePackage);
    const codeDataArr: CodeDataInterface[] = [];

    for (const model of this.models) {
      const code = repositoryTemplate(model, javaConfig.basePackage);
      codeDataArr.push({
        code,
        fileName: `${model.name}Repository.java`,
        filePath: `${srcPath}/features/${model.name.toLowerCase()}`,
      });
    }

    return codeDataArr;
  }
}

export default JavaRepositoryFactory;
