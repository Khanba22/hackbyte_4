import { CodeDataInterface } from "@/interfaces/codeGeneratorInterfaces/CodeDataInterface";
import CodeFactory from "./CodeFactory";
import { ModelInterface } from "@/interfaces/entities/entity_blueprints/ModelInterface";
import { ModelPropertyInterface, ModelPropertyType } from "@/interfaces/entities/entity_blueprints/ModelPropertyInterface";

/**
 * Generates Zod validation schemas for data validation and serialization.
 * Similar to PythonSchemaFactory but for TypeScript/Node.js using Zod.
 */
class ValidatorFactory extends CodeFactory {
    generateCode(): CodeDataInterface[] {
        const codeDataArr: CodeDataInterface[] = [];

        // 1. Generate a schema file for each model
        if (this.models) {
            for (const model of this.models) {
                codeDataArr.push({
                    fileName: `${model.name}Schema.ts`,
                    code: this.generateZodSchema(model),
                    filePath: "src/validators"
                });
            }
        }

        // 2. Generate schemas for authentication if enabled
        if (this.metaData?.authentication) {
            // Find the User model to generate dynamic RegisterInput fields
            const userModel = this.models?.find(
                (m) => m.name.toLowerCase() === "user"
            );

            codeDataArr.push({
                fileName: "authSchema.ts",
                filePath: "src/validators",
                code: this.generateAuthSchemas(userModel),
            });
        }

        // 3. Generate a central index.ts to easily import all schemas
        codeDataArr.push({
            fileName: "index.ts",
            filePath: "src/validators",
            code: this.generateValidatorsIndex(this.models || [], Boolean(this.metaData?.authentication)),
        });

        return codeDataArr;
    }

    private generateZodSchema = (model: ModelInterface) => {
        const toZodType = (prop: ModelPropertyInterface): string => {
            let zodType = '';
            switch (prop.type) {
                case ModelPropertyType.String:
                    zodType = 'z.string()';
                    if (prop.minLength) zodType += `.min(${prop.minLength})`;
                    if (prop.maxLength) zodType += `.max(${prop.maxLength})`;
                    if (prop.enum && prop.enum.length > 0) {
                        zodType = `z.enum([${prop.enum.map((e: unknown) => `'${String(e).toUpperCase()}'`).join(', ')}])`;
                    }
                    if (prop.match) zodType += `.regex(new RegExp('${prop.match}'))`;
                    break;
                case ModelPropertyType.Integer:
                    zodType = 'z.number().int()';
                    if (prop.min !== undefined) zodType += `.min(${prop.min})`;
                    if (prop.max !== undefined) zodType += `.max(${prop.max})`;
                    break;
                case ModelPropertyType.Float:
                    zodType = 'z.number()';
                    if (prop.min !== undefined) zodType += `.min(${prop.min})`;
                    if (prop.max !== undefined) zodType += `.max(${prop.max})`;
                    break;
                case ModelPropertyType.Boolean:
                    zodType = 'z.boolean()';
                    break;
                case ModelPropertyType.Reference:
                    // Force coerce to number for foreign keys (IDs)
                    zodType = 'z.coerce.number().int().positive()';
                    break;
                case ModelPropertyType.File:
                    zodType = 'z.string()';
                    if (prop.minLength) zodType += `.min(${prop.minLength})`;
                    if (prop.maxLength) zodType += `.max(${prop.maxLength})`;
                    break;
                case ModelPropertyType.Date:
                    zodType = 'z.coerce.date()';
                    break;
                default:
                    zodType = 'z.any()';
            }
            if (prop.isArray) {
                zodType = `z.array(${zodType})`;
            }
            if (prop.required === false) {
                zodType += '.optional()';
            }
            return zodType;
        };

        const fields = model.properties.map(
            prop => `  ${prop.name}: ${toZodType(prop)}`
        ).join(',\n');

        return `import { z } from 'zod';

export const ${model.name}Schema = z.object({
${fields}
});

export const ${model.name}PatchSchema = ${model.name}Schema.partial();
// PUT requests require full resource replacement, so we use the full schema
export const ${model.name}UpdateSchema = ${model.name}Schema;

`;
    }

    /**
     * Generates Zod schemas required for authentication endpoints.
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
                    const fieldName = prop.name;
                    let zodType = '';

                    switch (prop.type) {
                        case ModelPropertyType.String:
                            zodType = 'z.string()';
                            if (prop.minLength) zodType += `.min(${prop.minLength})`;
                            if (prop.maxLength) zodType += `.max(${prop.maxLength})`;
                            if (prop.enum && prop.enum.length > 0) {
                                zodType = `z.enum([${prop.enum.map((e: unknown) => `'${String(e).toUpperCase()}'`).join(', ')}])`;
                            }
                            break;
                        case ModelPropertyType.Integer:
                            zodType = 'z.number().int()';
                            break;
                        case ModelPropertyType.Float:
                            zodType = 'z.number()';
                            break;
                        case ModelPropertyType.Boolean:
                            zodType = 'z.boolean()';
                            break;
                        case ModelPropertyType.Date:
                            zodType = 'z.coerce.date()';
                            break;
                        default:
                            zodType = 'z.string()';
                    }

                    // For Enum properties, set default to FIRST enum value in UPPERCASE
                    if (prop.enum && prop.enum.length > 0) {
                        const firstEnumValue = String(prop.enum[0]).toUpperCase();
                        additionalRegisterFields.push(`  ${fieldName}: ${zodType}.default('${firstEnumValue}')`);
                    } else if (prop.type === ModelPropertyType.Boolean) {
                        additionalRegisterFields.push(`  ${fieldName}: ${zodType}.default(false)`);
                    } else if (prop.type === ModelPropertyType.Integer) {
                        additionalRegisterFields.push(`  ${fieldName}: ${zodType}.default(0)`);
                    } else if (prop.type === ModelPropertyType.Float) {
                        additionalRegisterFields.push(`  ${fieldName}: ${zodType}.default(0.0)`);
                    } else {
                        additionalRegisterFields.push(`  ${fieldName}: ${zodType}.default('')`);
                    }
                }
            }
        }

        // Get username property from User model to apply constraints
        const usernameProp = userModel?.properties.find(p => p.name.toLowerCase() === 'username');
        let usernameField = "  username: z.string()";
        if (usernameProp) {
            if (usernameProp.minLength) usernameField += `.min(${usernameProp.minLength})`;
            if (usernameProp.maxLength) usernameField += `.max(${usernameProp.maxLength})`;
            if (usernameProp.match) usernameField += `.regex(new RegExp('${usernameProp.match}'))`;
        }

        const registerFieldsStr = [
            "  email: z.string().email()",
            "  password: z.string()",
            usernameField,
            ...additionalRegisterFields
        ].join(",\n");

        return `import { z } from 'zod';
import { UserSchema } from './UserSchema';

// --- Token Schemas ---
export const TokenPayloadSchema = z.object({
  id: z.number().int(),
  email: z.string().email(),
});

export const TokenRefreshResponseSchema = z.object({
  accessToken: z.string(),
});

export const TokenPairSchema = z.object({
  user: UserSchema,
  accessToken: z.string(),
  refreshToken: z.string(),
});

// --- Input Schemas ---
export const RegisterInputSchema = z.object({
${registerFieldsStr}
});

export const LoginInputSchema = z.object({
  email: z.string().email(),
  password: z.string(),
});

export const GoogleAuthInputSchema = z.object({
  token: z.string(),
});

export const RefreshTokenInputSchema = z.object({
  refreshToken: z.string(),
});
`;
    }

    /**
     * Generates the index.ts file to make the 'validators' directory easier to import.
     */
    private generateValidatorsIndex(models: ModelInterface[], authEnabled: boolean): string {
        const modelExports = models
            .map((model) => {
                return `export * from './${model.name}Schema';`;
            })
            .join("\n");

        const authExports = authEnabled
            ? `export * from './authSchema';
`
            : "";

        return `// This file exports all validation schemas for easy access throughout the application.

${modelExports}
${authExports}`;
    }
}

export default ValidatorFactory;