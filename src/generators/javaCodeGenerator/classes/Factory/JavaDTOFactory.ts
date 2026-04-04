import { CodeDataInterface } from '@/interfaces/codeGeneratorInterfaces/CodeDataInterface';
import CodeFactory from './CodeFactory';
import { dtoTemplate, mapperTemplate } from '@/generators/javaCodeGenerator/templates/dtoTemplate';
import { getJavaSourcePath, getDefaultJavaConfig } from '@/generators/javaCodeGenerator/utils/javaTypeMapper';

/**
 * Generates DTO and Mapper classes for all models.
 */
class JavaDTOFactory extends CodeFactory {
  generateCode(): CodeDataInterface[] {
    const javaConfig = this.metaData.javaConfig || getDefaultJavaConfig();
    const srcPath = getJavaSourcePath(javaConfig.basePackage);
    const codeDataArr: CodeDataInterface[] = [];

    for (const model of this.models) {
      // Generate DTO
      codeDataArr.push({
        code: dtoTemplate(model, javaConfig.basePackage),
        fileName: `${model.name}DTO.java`,
        filePath: `${srcPath}/features/${model.name.toLowerCase()}`,
      });

      // Generate Mapper
      codeDataArr.push({
        code: mapperTemplate(model, javaConfig.basePackage),
        fileName: `${model.name}Mapper.java`,
        filePath: `${srcPath}/features/${model.name.toLowerCase()}`,
      });
    }

    return codeDataArr;
  }
}

export default JavaDTOFactory;
