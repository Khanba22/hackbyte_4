import { ETLInterfaceModel } from "@/interfaces/codeGeneratorInterfaces/ETLInterfaces";
import { ModelInterface } from "@/interfaces/entities/entity_blueprints/ModelInterface";
import { ModelPropertyInterface, ModelPropertyType } from "@/interfaces/entities/entity_blueprints/ModelPropertyInterface";

export class PreProcessInterfaces {

  /**
   * Generates imports for a model based on its dependencies
   */
  private static generateImports(model: ModelInterface, dependencies: string[]): string {
    if (dependencies.length === 0) return "";

    const imports = dependencies
      .filter(dep => dep !== model.name) // Exclude self-references
      .map(dep => `import type { ${dep}Interface } from './${dep}.interface';`)
      .join("\n");

    return imports ? `${imports}\n\n` : "";
  }

  /**
   * Maps ModelPropertyInterface type to TypeScript type with proper handling of foreign keys
   */
  private static tsTypeForProperty(property: ModelPropertyInterface, modelName: string): string {
    let baseType: string;

    switch (property.type) {
      case ModelPropertyType.String:
        baseType = "string";
        break;
      case ModelPropertyType.Integer:
        baseType = "number";
        break;
      case ModelPropertyType.Float:
        baseType = "number";
        break;
      case ModelPropertyType.Boolean:
        baseType = "boolean";
        break;
      case ModelPropertyType.Date:
        baseType = "Date | string"; // Allow both Date object and ISO string
        break;
      case ModelPropertyType.File:
        baseType = "string"; // URL or file path
        break;
      case ModelPropertyType.Reference:
        if (!property.reference) {
          baseType = "unknown";
        } else {
          // For foreign keys: can be the ID (number) or the full object
          // Following Prisma pattern where relation can be included or just the ID
          const referenceName = property.reference;
          baseType = `number | ${referenceName}Interface`;
        }
        break;
      default:
        baseType = "unknown";
    }

    // Handle arrays
    if (property.isArray) {
      baseType = `${baseType}[]`;
    }

    // Handle optional properties
    return property.required ? baseType : `${baseType} | null | undefined`;
  }

  /**
   * Generates a single property declaration with proper typing
   */
  private static generatePropertyDeclaration(property: ModelPropertyInterface, modelName: string): string {
    const optionalMarker = property.required ? "" : "?";
    const tsType = this.tsTypeForProperty(property, modelName);

    // Add JSDoc comment for additional context
    let comment = "";
    if (property.type === ModelPropertyType.Reference && property.reference) {
      comment = `  /** Foreign key: Can be ${property.reference} ID or full ${property.reference} object */\n`;
    }

    return `${comment}  ${property.name}${optionalMarker}: ${tsType};`;
  }

  /**
   * Generates complete interface with imports and proper typing
   */
  private static generateInterface(model: ModelInterface, dependencies: string[]): string {
    const imports = this.generateImports(model, dependencies);

    const properties = model.properties
      .map(property => this.generatePropertyDeclaration(property, model.name))
      .join("\n");

    // Add timestamps if configured
    const timestampProperties = model.options?.timestamps
      ? `\n  /** Timestamp: Auto-generated creation date */\n  createdAt?: Date | string;\n  /** Timestamp: Auto-generated update date */\n  updatedAt?: Date | string;`
      : "";

    return `${imports}export interface ${model.name}Interface {
${properties}${timestampProperties}
}`;
  }

  /**
   * Gets unique dependencies for a model
   */
  private static getDependencies(model: ModelInterface): string[] {
    return model.properties
      .filter(property => property.type === ModelPropertyType.Reference && property.reference)
      .map(property => property.reference!)
      .filter((reference, index, self) => self.indexOf(reference) === index);
  }

  /**
   * Counts number of reference dependencies
   */
  private static getDependenciesCount(model: ModelInterface): number {
    return model.properties.filter(property => property.type === ModelPropertyType.Reference).length;
  }

  /**
   * Builds ETL interface models with proper typing and imports
   */
  public static buildETLInterfaces(models: ModelInterface[]): ETLInterfaceModel[] {
    return models.map(model => {
      const dependencies = this.getDependencies(model);
      const interface_ = this.generateInterface(model, dependencies);

      return {
        model: model,
        interface: interface_,
        dependencies: dependencies,
        dependenciesCount: this.getDependenciesCount(model)
      };
    });
  }
}