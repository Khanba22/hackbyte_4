import { pythonControllerTemplate } from "@/generators/pythonCodeGenerator/templates/pythonControllerTemplate";
import { CodeDataInterface } from "@/interfaces/codeGeneratorInterfaces/CodeDataInterface";
import CodeFactory from "./CodeFactory";
import { ModelInterface } from "@/interfaces/entities/entity_blueprints/ModelInterface";
import { toSnakeCase } from "@/generators/pythonCodeGenerator/utils/normalise";

class PythonControllerFactory extends CodeFactory {
  /**
   * Generates controller files for all models, containing the
   * business logic for CRUD operations, and an __init__.py file.
   */
  generateCode(): CodeDataInterface[] {
    const codeDataArr: CodeDataInterface[] = [];

    for (const model of this.models) {
      // Generate the Python controller code from the template
      const content = pythonControllerTemplate({ model });

      const fileName = `${toSnakeCase(model.name)}_controller.py`;
      const filePath = "src/controllers";

      codeDataArr.push({
        code: content,
        fileName,
        filePath
      });
    }

    // Create an __init__.py file to make the controllers directory a Python package
    codeDataArr.push({
      fileName: "__init__.py",
      filePath: "src/controllers",
      code: this.generateControllersInit(this.models),
    });

    return codeDataArr;
  }

  /**
   * Generates the content for the __init__.py file, exporting all controller instances.
   */
  private generateControllersInit(models: ModelInterface[]): string {
    const imports = models
      .map(model => {
        const snakeCaseName = toSnakeCase(model.name);
        // e.g., from .user_controller import user
        return `from . import ${snakeCaseName}_controller as ${snakeCaseName}`;
      })
      .join("\n");
    return `# This file makes the 'controllers' folder a Python package.
# It also exports all controller instances for easy access throughout the application.

${imports}
`;
  }
}

export default PythonControllerFactory;

