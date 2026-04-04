import CodeFactory from "./CodeFactory";
import { CodeDataInterface } from "@/interfaces/codeGeneratorInterfaces/CodeDataInterface";
import { ETLInterfaceModel } from "@/interfaces/codeGeneratorInterfaces/ETLInterfaces";
import { PreProcessInterfaces } from "../ETL_Pipeline/PreProcessInterfaces";

class InterfaceFactory extends CodeFactory {
  generateCode(): CodeDataInterface[] {
    const files: CodeDataInterface[] = [];

    // Build interfaces with proper preprocessing
    const preProcessInterfaces = PreProcessInterfaces.buildETLInterfaces(this.models);

    // Generate individual interface files
    for (const modelInterface of preProcessInterfaces) {
      const fileName = `${modelInterface.model.name}.interface.ts`;
      const filePath = "src/interfaces";
      const code = modelInterface.interface;

      files.push({
        fileName,
        filePath,
        code
      });
    }

    // Generate barrel exports for easy importing
    const barrelIndexCode = this.generateBarrelIndex(preProcessInterfaces);

    // Create models.ts barrel file
    files.push({
      fileName: "models.ts",
      filePath: "src/interfaces",
      code: barrelIndexCode
    });

    // Create interfaces.ts barrel file (same content)
    files.push({
      fileName: "interfaces.ts",
      filePath: "src/interfaces",
      code: barrelIndexCode
    });

    // Generate RoleEnum if RBAC roles are defined
    if (this.metaData?.rbac?.enabled && this.metaData.rbac.roles?.length > 0) {
      files.push({
        fileName: "RoleEnum.ts",
        filePath: "src/interfaces",
        code: this.generateRoleEnum(this.metaData.rbac.roles),
      });
    }

    return files;
  }

  /**
   * Generates the RoleEnum enum file from RBAC role definitions.
   * Each role's `type` becomes an enum key (UPPER_SNAKE_CASE) and value (original string).
   */
  private generateRoleEnum(roles: { type: string }[]): string {
    const enumValues = roles.map(role => {
      // Convert role type to UPPER_SNAKE_CASE for enum key
      const enumKey = role.type
        .replace(/([a-z])([A-Z])/g, '$1_$2')  // camelCase -> camel_Case
        .replace(/[\s-]+/g, '_')                // spaces/hyphens -> underscores
        .toUpperCase();
      return `  ${enumKey} = "${role.type}"`;
    }).join(',\n');

    return `/**
 * RoleEnum - Auto-generated from RBAC configuration
 * This enum defines all valid roles in the system.
 * Any role not defined here will be rejected by the auth middleware.
 */
export enum RoleEnum {
${enumValues}
}
`;
  }

  /**
   * Generates barrel index file that exports all interfaces
   */
  private generateBarrelIndex(models: ETLInterfaceModel[]): string {
    const exports: string[] = [];

    for (const modelInterface of models) {
      exports.push(
        `export type { ${modelInterface.model.name}Interface } from './${modelInterface.model.name}.interface';`
      );
    }

    // Export RoleEnum if RBAC roles are defined
    if (this.metaData?.rbac?.enabled && this.metaData.rbac.roles?.length > 0) {
      exports.push(`export { RoleEnum } from './RoleEnum';`);
    }

    return exports.join("\n");
  }
}

export default InterfaceFactory;