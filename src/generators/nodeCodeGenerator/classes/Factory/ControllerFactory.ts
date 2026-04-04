import { CodeDataInterface } from "@/interfaces/codeGeneratorInterfaces/CodeDataInterface";
import { ModelInterface } from "@/interfaces/entities/entity_blueprints/ModelInterface";
import { sanitizeName } from "../../../coreGenerator/utils/sanitizeNames";
import CodeFactory from "./CodeFactory";
import { controllerTemplate } from "@/generators/nodeCodeGenerator/templates/controllerTemplate";


class ControllerFactory extends CodeFactory {
  /**
   * Generates controller files for all models, containing the
   * business logic for CRUD operations, and an index.ts file.
   */
  generateCode(): CodeDataInterface[] {
    const codeDataArr: CodeDataInterface[] = [];

    for (const model of this.models) {
      const sanitizedModelName = sanitizeName(model.name).replace(/^[a-z]/, (match) => match.toUpperCase());
      const content = controllerTemplate({
        model,
        className: sanitizedModelName,
        metaData: this.metaData,
      });
      const fileName = `${model.name}.controller.ts`;
      const filePath = "src/controllers";
      codeDataArr.push({ code: content, fileName, filePath });
    }

    // Create an index.ts file to make the controllers directory easier to import
    codeDataArr.push({
      fileName: "index.ts",
      filePath: "src/controllers",
      code: this.generateControllersIndex(this.models),
    });

    return codeDataArr;
  }

  /**
   * Generates the content for the index.ts file, exporting all controller instances.
   */
  private generateControllersIndex(models: ModelInterface[]): string {
    const exports = models
      .map(model => {
        // e.g., export * from './User.controller';
        return `export * from './${model.name}.controller';`;
      })
      .join("\n");
    return `// This file exports all controller instances for easy access throughout the application.

${exports}
`;
  }
}

export default ControllerFactory;
