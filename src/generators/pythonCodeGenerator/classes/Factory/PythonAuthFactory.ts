import { CodeDataInterface } from "@/interfaces/codeGeneratorInterfaces/CodeDataInterface";
import CodeFactory from "./CodeFactory";
import { authControllerTemplate } from "@/generators/pythonCodeGenerator/templates/authTemplates/authController";
import { authServiceTemplate } from "@/generators/pythonCodeGenerator/templates/authTemplates/authService";
import { authRoutesTemplate } from "@/generators/pythonCodeGenerator/templates/authTemplates/authRoutes";
import { jwtUtilsTemplate } from "@/generators/pythonCodeGenerator/templates/authTemplates/jwtUtils";
import { googleAuthServiceTemplate } from "@/generators/pythonCodeGenerator/templates/authTemplates/googleAuthService";
import { passwordUtilsTemplate } from "@/generators/pythonCodeGenerator/templates/authTemplates/passwordUtils";
import { ModelInterface } from "@/interfaces/entities/entity_blueprints/ModelInterface";
import { ModelPropertyType } from "@/interfaces/entities/entity_blueprints/ModelPropertyInterface";

/**
 * Auth configuration type
 */
interface AuthConfig {
  fileName: string;
  templateGenerator: (options: AuthTemplateOptions) => string;
  enabled: boolean;
  filePath: string;
}

/**
 * Options passed to auth templates
 */
interface AuthTemplateOptions {
  emailPasswordEnabled: boolean;
  googleAuthEnabled: boolean;
  additionalUserFields?: AdditionalUserField[];
}

/**
 * Represents an additional required field on the User model
 */
interface AdditionalUserField {
  fieldName: string;
  defaultValue: string;
}

class PythonAuthFactory extends CodeFactory {
  /**
   * Generates authentication code files based on metadata configuration
   */
  generateCode(): CodeDataInterface[] {
    // If authentication is not enabled, return empty array
    if (!this.metaData?.authentication) {
      return [];
    }

    // Extract authentication method flags once at the top level
    const emailPasswordEnabled = Boolean(
      this.metaData?.authenticationMethods?.emailPassword
    );
    const googleAuthEnabled = Boolean(
      this.metaData?.authenticationMethods?.googleAuth
    );

    // Find the User model to extract additional required fields
    const userModel = this.models.find(
      (m) => m.name.toLowerCase() === "user"
    );
    const additionalUserFields = this.extractAdditionalUserFields(userModel);

    const options: AuthTemplateOptions = {
      emailPasswordEnabled,
      googleAuthEnabled,
      additionalUserFields,
    };

    const authConfigs: AuthConfig[] = [
      {
        fileName: "auth_controller.py",
        templateGenerator: this.generateAuthController,
        enabled: true, // Always generated when auth is enabled
        filePath: "src/controllers",
      },
      {
        fileName: "auth_service.py",
        templateGenerator: this.generateAuthService,
        enabled: true, // Always generated when auth is enabled
        filePath: "src/services",
      },
      {
        fileName: "auth_routes.py",
        templateGenerator: this.generateAuthRoutes,
        enabled: true, // Always generated when auth is enabled
        filePath: "src/routes",
      },
      {
        fileName: "jwt_utils.py",
        templateGenerator: this.generateJwtUtils,
        enabled: true, // Always generated when auth is enabled
        filePath: "src/utils/auth",
      },
      {
        fileName: "password_utils.py",
        templateGenerator: this.generatePasswordUtils,
        enabled: emailPasswordEnabled,
        filePath: "src/utils/auth",
      },
      {
        fileName: "google_auth_service.py",
        templateGenerator: this.generateGoogleAuthService,
        enabled: googleAuthEnabled,
        filePath: "src/services",
      },
      {
        fileName: "__init__.py",
        templateGenerator: () => this.generateUtilsAuthInit(emailPasswordEnabled),
        enabled: true, // Always generated when auth is enabled
        filePath: "src/utils/auth",
      },
    ];

    return authConfigs
      .filter((config) => config.enabled)
      .map((config) => ({
        fileName: config.fileName,
        code: config.templateGenerator(options),
        filePath: config.filePath,
      }));
  }

  /**
   * Extracts additional required fields from the User model that need to be
   * included in the registration process.
   */
  private extractAdditionalUserFields(userModel?: ModelInterface): AdditionalUserField[] {
    if (!userModel) return [];

    const coreFields = ["id", "email", "password", "username"];
    const additionalFields: AdditionalUserField[] = [];

    for (const prop of userModel.properties) {
      // Skip core auth fields (already handled in templates)
      if (coreFields.includes(prop.name.toLowerCase())) continue;

      // Skip array and reference fields (not needed for registration)
      if (prop.isArray || prop.type === ModelPropertyType.Reference) continue;

      // Only add REQUIRED fields that would cause registration to fail
      if (prop.required) {
        // Use original property name (no conversion)
        const fieldName = prop.name;
        let defaultValue: string;

        // For Enum properties, default to FIRST enum value in UPPERCASE
        if (prop.enum && prop.enum.length > 0) {
          defaultValue = `"${String(prop.enum[0]).toUpperCase()}"`;
        } else if (prop.type === ModelPropertyType.Boolean) {
          defaultValue = "False";
        } else if (prop.type === ModelPropertyType.Integer) {
          defaultValue = "0";
        } else if (prop.type === ModelPropertyType.Float) {
          defaultValue = "0.0";
        } else {
          defaultValue = '""';
        }

        additionalFields.push({ fieldName, defaultValue });
      }
    }

    return additionalFields;
  }

  /**
   * Generates authentication controller logic (FastAPI endpoint functions)
   */
  private generateAuthController = (options: AuthTemplateOptions): string => {
    return authControllerTemplate(options);
  };

  /**
   * Generates authentication service with business logic
   */
  private generateAuthService = (options: AuthTemplateOptions): string => {
    return authServiceTemplate(options);
  };

  /**
   * Generates authentication routes (FastAPI APIRouter definition)
   */
  private generateAuthRoutes = (options: AuthTemplateOptions): string => {
    return authRoutesTemplate(options);
  };

  /**
   * Generates JWT utility functions (sign, verify, etc.)
   */
  private generateJwtUtils = (options: AuthTemplateOptions): string => {
    return jwtUtilsTemplate(options);
  };

  /**
   * Generates password utility functions (hash, compare)
   */
  private generatePasswordUtils = (options: AuthTemplateOptions): string => {
    return passwordUtilsTemplate(options);
  };

  /**
   * Generates Google OAuth service
   */
  private generateGoogleAuthService = (options: AuthTemplateOptions): string => {
    return googleAuthServiceTemplate(options);
  };

  /**
   * Generates __init__.py for src/utils/auth folder
   */
  private generateUtilsAuthInit = (emailPasswordEnabled: boolean): string => {
    const imports: string[] = ["from .jwt_utils import generate_access_token, generate_refresh_token, verify_access_token, verify_refresh_token"];
    if (emailPasswordEnabled) {
      imports.push("from .password_utils import hash_password, compare_password");
    }
    return `# This file makes the 'utils/auth' folder a Python package.
# It also exports key functions for easy access.

${imports.join('\n')}
`;
  };
}

export default PythonAuthFactory;
