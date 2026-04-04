import { CodeDataInterface } from "@/interfaces/codeGeneratorInterfaces/CodeDataInterface";
import { ModelInterface } from "@/interfaces/entities/entity_blueprints/ModelInterface";
import { ModelPropertyInterface, ModelPropertyType } from "@/interfaces/entities/entity_blueprints/ModelPropertyInterface";
import CodeFactory from "./CodeFactory";
import { toSnakeCase } from "@/generators/pythonCodeGenerator/utils/normalise";

/**
 * Replaces both ValidatorFactory and InterfaceFactory for Python.
 * Generates Pydantic schemas for data validation and serialization.
 */
class PythonSchemaFactory extends CodeFactory {
  generateCode(): CodeDataInterface[] {
    const codeDataArr: CodeDataInterface[] = [];

    // 1. Generate a schema file for each model
    for (const model of this.models) {
      codeDataArr.push({
        fileName: `${toSnakeCase(model.name)}_schema.py`,
        filePath: "src/schemas",
        code: this.generatePydanticSchemasForModel(model),
      });
    }

    // 2. Generate schemas for authentication if enabled
    if (this.metaData.authentication) {
      // Find the User model to generate dynamic RegisterInput fields
      const userModel = this.models.find(
        (m) => m.name.toLowerCase() === "user"
      );

      codeDataArr.push({
        fileName: "auth_schema.py",
        filePath: "src/schemas",
        code: this.generateAuthSchemas(userModel),
      });
    }

    // 3. Generate a central __init__.py to easily import all schemas
    codeDataArr.push({
      fileName: "__init__.py",
      filePath: "src/schemas",
      code: this.generateSchemasInit(this.models, this.metaData.authentication),
    });

    return codeDataArr;
  }

  /**
   * Maps a property type from the generic interface to a Python/Pydantic type.
   */
  private mapToPydanticType(property: ModelPropertyInterface): string {
    switch (property.type) {

      case ModelPropertyType.String:
        return "str";
      case ModelPropertyType.Integer:
        return "int";
      case ModelPropertyType.Float:
        return "float";
      case ModelPropertyType.Boolean:
        return "bool";
      case ModelPropertyType.Date:
        return "datetime";
      case ModelPropertyType.File:
        return "str"; // File paths/URLs are strings
      case ModelPropertyType.Reference:
        return "int"; // Foreign keys are represented by IDs
      default:
        return "Any";
    }
  }

  /**
   * Generates the full Python code for a model's Pydantic schemas.
   */
  private generatePydanticSchemasForModel(model: ModelInterface): string {
    const imports = new Set(["BaseModel"]);
    const baseFields: string[] = [];
    const createFields: string[] = [];
    const updateFields: string[] = [];
    let hasDate = false;

    const addTypingImport = (typeStr: string) => {
      if (typeStr.includes("Optional")) imports.add("Optional");
      if (typeStr.includes("List")) imports.add("List");
      if (typeStr.includes("Any")) imports.add("Any");
    };

    model.properties.forEach((prop) => {
      if (
        prop.name.toLowerCase() === "id" ||
        (prop.type === ModelPropertyType.Reference && prop.isArray)
      ) {
        return; // Skip ID and array-based relations for base/create schemas
      }

      // Use original property name (no snake_case conversion)
      const fieldName = prop.name;
      
      // Determine if this is a number type (Integer or Float)
      // If property has min/max constraints, it must be a number type
      const isNumberType = prop.type === ModelPropertyType.Integer || 
                          prop.type === ModelPropertyType.Float ||
                          (prop.min !== undefined || prop.max !== undefined);
      
      // If it's a number type but not explicitly Integer or Float, determine the type
      // Check if min/max values suggest it should be an integer (no decimals)
      let effectiveType = prop.type;
      if (isNumberType && prop.type !== ModelPropertyType.Integer && prop.type !== ModelPropertyType.Float) {
        // Determine if it should be int or float based on min/max values
        const hasDecimalMin = prop.min !== undefined && prop.min % 1 !== 0;
        const hasDecimalMax = prop.max !== undefined && prop.max % 1 !== 0;
        effectiveType = (hasDecimalMin || hasDecimalMax) ? ModelPropertyType.Float : ModelPropertyType.Integer;
      }
      
      // Handle enum types - use Literal for validation
      let pydanticType = this.mapToPydanticType({ ...prop, type: effectiveType });
      if (prop.enum && prop.enum.length > 0) {
        imports.add("Literal");
        // Format enum values properly - convert to uppercase to match test data generator
        // Handle strings, numbers, and ensure proper quoting
        const enumValues = prop.enum.map(e => {
          const str = String(e);
          // Convert to uppercase and replace spaces/hyphens with underscores
          const upperStr = str.toUpperCase().replace(/[\s-]/g, "_");
          return `"${upperStr}"`;
        }).join(", ");
        pydanticType = `Literal[${enumValues}]`;
      }
      
      // For arrays, the type is List[Type]
      let baseType = prop.isArray ? `List[${pydanticType}]` : pydanticType;

      if (prop.type === ModelPropertyType.Date) {
        hasDate = true;
      }

      // --- Validation Logic ---
      const validationArgs: string[] = [];

      // String Validations
      if (prop.type === ModelPropertyType.String) {
        if (prop.minLength !== undefined) validationArgs.push(`min_length=${prop.minLength}`);
        if (prop.maxLength !== undefined) validationArgs.push(`max_length=${prop.maxLength}`);
        if (prop.match) validationArgs.push(`pattern=r"${prop.match}"`);
      }

      // Number Validations (Integer, Float, or properties with min/max)
      if (isNumberType) {
        if (prop.min !== undefined) validationArgs.push(`ge=${prop.min}`);
        if (prop.max !== undefined) validationArgs.push(`le=${prop.max}`);
      }

      // Array Validations
      if (prop.isArray) {
        // Pydantic uses min_length/max_length for lists as well
        if (prop.minItems !== undefined) validationArgs.push(`min_length=${prop.minItems}`);
        if (prop.maxItems !== undefined) validationArgs.push(`max_length=${prop.maxItems}`);
      }

      // Determine default value and Field wrapper
      let fieldDefinition = "";
      const isRequired = prop.required;

      if (validationArgs.length > 0) {
        imports.add("Field");
        // If required, use ... (Ellipsis) as default in Field
        // If optional, use None as default in Field
        // NOTE: For updates, everything is optional, so we'll handle that separately below
        const defaultVal = isRequired ? "..." : "None";
        fieldDefinition = ` = Field(${defaultVal}, ${validationArgs.join(", ")})`;
      } else if (!isRequired) {
        fieldDefinition = " = None";
      }

      // --- Base Schema Field ---
      // Use original property name (no conversion)
      const baseFieldName = fieldName;

      // Base schema mirrors the model definition (required is required, etc.)
      let finalBaseType = baseType;
      if (!isRequired) {
        finalBaseType = `Optional[${baseType}]`;
      }

      addTypingImport(finalBaseType);
      
      // Determine assignment for base
      // If it has validations, use fieldDefinition. 
      // If it's optional and no validations, fieldDefinition is " = None".
      // If it's required and no validations, fieldDefinition is empty string.
      baseFields.push(`    ${baseFieldName}: ${finalBaseType}${fieldDefinition}`);

      // --- Create Schema Field ---
      const createFieldName = fieldName;

      let finalCreateType = baseType;
      if (!isRequired) {
        finalCreateType = `Optional[${baseType}]`;
      }
      addTypingImport(finalCreateType);

      // Create schema also mirrors model definition
      createFields.push(`    ${createFieldName}: ${finalCreateType}${fieldDefinition}`);

      // --- Update Schema Field (all optional) ---
      const updateFieldName = fieldName;

      // Update fields are ALWAYS Optional
      const finalUpdateType = `Optional[${baseType}]`;
      addTypingImport(finalUpdateType);

      // Construction for Update:
      // Must be Optional, Default is None.
      // Validations must be preserved, but default MUST be None because the user might not send it.
      let updateAssignment = " = None";
      if (validationArgs.length > 0) {
        imports.add("Field");
        updateAssignment = ` = Field(None, ${validationArgs.join(", ")})`;
      }

      updateFields.push(`    ${updateFieldName}: ${finalUpdateType}${updateAssignment}`);
    });

    const typingImports = [...imports]
      .filter((i) => i !== "BaseModel" && i !== "datetime" && i !== "Field")
      .sort()
      .join(", ");
    const typingImportLine = typingImports
      ? `from typing import ${typingImports}`
      : "";
    const dateImportLine = hasDate ? "from datetime import datetime" : "";

    let pydanticImports = "from pydantic import BaseModel";
    if (imports.has("Field")) {
      pydanticImports += ", Field";
    }

    const importStatements = `${pydanticImports}
${typingImportLine}
${dateImportLine}`;

    return `${importStatements.trim()}

# Properties to share across different schemas
class ${model.name}Base(BaseModel):
${baseFields.join("\n") || "    pass"}

# Properties to receive via API on creation
class ${model.name}Create(${model.name}Base):
${createFields.length > baseFields.length ? createFields.join("\n") : "    pass"}

# Properties to receive via API on update
class ${model.name}Update(BaseModel):
${updateFields.join("\n") || "    pass"}

# Properties to return to client
class ${model.name}Read(${model.name}Base):
    id: int

    class Config:
        from_attributes = True
`;
  }

  /**
   * Generates Pydantic schemas required for authentication endpoints.
   * 
   * DYNAMIC FIELDS: If the User model has additional required fields 
   * (e.g., `role` with an Enum), they are added to RegisterInput with 
   * a default value (first enum value in UPPERCASE for enums).
   */
  private generateAuthSchemas(userModel?: ModelInterface): string {
    const additionalRegisterFields: string[] = [];
    const coreFields = ["id", "email", "password", "username"];

    if (userModel) {
      for (const prop of userModel.properties) {
        // Skip core auth fields (already handled)
        if (coreFields.includes(prop.name.toLowerCase())) continue;

        // Skip array and reference fields (not needed for registration)
        if (prop.isArray || prop.type === ModelPropertyType.Reference) continue;

        // Only add REQUIRED fields that would cause registration to fail
        if (prop.required) {
          // Use original property name (no conversion)
          const fieldName = prop.name;
          const pydanticType = this.mapToPydanticType(prop);

          // For Enum properties, set default to FIRST enum value in UPPERCASE
          if (prop.enum && prop.enum.length > 0) {
            const firstEnumValue = String(prop.enum[0]).toUpperCase();
            additionalRegisterFields.push(`    ${fieldName}: ${pydanticType} = "${firstEnumValue}"`);
          } else if (prop.type === ModelPropertyType.Boolean) {
            // Boolean defaults
            additionalRegisterFields.push(`    ${fieldName}: ${pydanticType} = False`);
          } else if (prop.type === ModelPropertyType.Integer) {
            // Number defaults
            additionalRegisterFields.push(`    ${fieldName}: ${pydanticType} = 0`);
          } else if (prop.type === ModelPropertyType.Float) {
            // Number defaults
            additionalRegisterFields.push(`    ${fieldName}: ${pydanticType} = 0.0`);
          } else {
            // String and other defaults
            additionalRegisterFields.push(`    ${fieldName}: ${pydanticType} = ""`);
          }
        }
      }
    }

    const registerFieldsStr = [
      "    email: EmailStr",
      "    password: str",
      "    username: str",
      ...additionalRegisterFields
    ].join("\n");

    return `from pydantic import BaseModel, EmailStr
from typing import Optional
from .user_schema import UserRead # Assumes a User model and schema exist

# --- Token Schemas ---
class TokenPayload(BaseModel):
    id: int
    email: EmailStr

class TokenRefreshResponse(BaseModel):
    accessToken: str

class TokenPair(BaseModel):
    user: UserRead
    accessToken: str
    refreshToken: str

# --- Input Schemas ---
class RegisterInput(BaseModel):
${registerFieldsStr}

class LoginInput(BaseModel):
    email: EmailStr
    password: str

class GoogleAuthInput(BaseModel):
    token: str

class RefreshTokenInput(BaseModel):
    refreshToken: str
`;
  }

  /**
   * Generates the __init__.py file to make the 'schemas' directory a package.
   */
  private generateSchemasInit(models: ModelInterface[], authEnabled: boolean): string {
    const modelExports = models
      .map((model) => {
        const modelName = model.name;
        const snakeCaseName = toSnakeCase(modelName);
        return `from .${snakeCaseName}_schema import ${modelName}Base, ${modelName}Create, ${modelName}Update, ${modelName}Read`;
      })
      .join("\n");

    const authExports = authEnabled
      ? `from .auth_schema import (
    TokenPayload, TokenRefreshResponse, TokenPair,
    RegisterInput, LoginInput, GoogleAuthInput, RefreshTokenInput
)
`
      : "";

    return `# This file makes the 'schemas' folder a Python package and exports all schemas

${modelExports}
${authExports}
`;
  }
}

export default PythonSchemaFactory;
