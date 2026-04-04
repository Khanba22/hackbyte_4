import { CodeDataInterface } from "@/interfaces/codeGeneratorInterfaces/CodeDataInterface";
import CodeFactory from "./CodeFactory";
import { authControllerTemplate } from "@/generators/nodeCodeGenerator/templates/authTemplates/authController";
import { authServiceTemplate } from "@/generators/nodeCodeGenerator/templates/authTemplates/authService";
import { authRoutesTemplate } from "@/generators/nodeCodeGenerator/templates/authTemplates/authRoutes";
import { jwtUtilsTemplate } from "@/generators/nodeCodeGenerator/templates/authTemplates/jwtUtils";
import { googleAuthServiceTemplate } from "@/generators/nodeCodeGenerator/templates/authTemplates/googleAuthService";
import { passwordUtilsTemplate } from "@/generators/nodeCodeGenerator/templates/authTemplates/passwordUtils";

/**
 * Auth configuration type
 */
interface AuthConfig {
  fileName: string;
  templateGenerator: () => string;
  enabled: boolean;
}

class AuthFactory extends CodeFactory {
  /**
   * Generates authentication code files based on metadata configuration
   */
  generateCode(): CodeDataInterface[] {
    // If authentication is not enabled, return empty array
    if (!this.metaData?.authentication) {
      return [];
    }

    // Extract authentication method flags once at the top level
    const emailPasswordEnabled = Boolean(this.metaData?.authenticationMethods?.emailPassword);
    const googleAuthEnabled = Boolean(this.metaData?.authenticationMethods?.googleAuth);

    // Find User model to get username constraints
    const userModel = this.models?.find(m => m.name.toLowerCase() === 'user');
    const usernameProp = userModel?.properties.find(p => p.name.toLowerCase() === 'username');

    const authConfigs: Array<AuthConfig & { filePath: string }> = [
      {
        fileName: "AuthService.service.ts",
        templateGenerator: () => this.generateAuthService({ emailPasswordEnabled, googleAuthEnabled }),
        enabled: true, // Always generated when auth is enabled
        filePath: "src/services",
      },
      {
        fileName: "auth.routes.ts",
        templateGenerator: () => this.generateAuthRoutes({ 
          emailPasswordEnabled, 
          googleAuthEnabled,
          usernameConstraints: usernameProp ? {
            minLength: usernameProp.minLength,
            maxLength: usernameProp.maxLength,
            match: usernameProp.match,
          } : undefined,
        }),
        enabled: true, // Always generated when auth is enabled
        filePath: "src/routes",
      },
      {
        fileName: "jwtUtils.ts",
        templateGenerator: () => this.generateJwtUtils(),
        enabled: true, // Always generated when auth is enabled
        filePath: "src/utils/auth",
      },
      {
        fileName: "passwordUtils.ts",
        templateGenerator: () => this.generatePasswordUtils(),
        enabled: emailPasswordEnabled,
        filePath: "src/utils/auth",
      },
      {
        fileName: "GoogleAuthService.service.ts",
        templateGenerator: () => this.generateGoogleAuthService(),
        enabled: googleAuthEnabled,
        filePath: "src/services",
      },
    ];

    return authConfigs
      .filter((config) => config.enabled)
      .map((config) => ({
        fileName: config.fileName,
        code: config.templateGenerator(),
        filePath: config.filePath,
      }));
  }

  /**
   * Generates authentication controller with login, register, etc.
   */
  private generateAuthController = ({ emailPasswordEnabled, googleAuthEnabled }: { emailPasswordEnabled: boolean; googleAuthEnabled: boolean }): string => {
    return authControllerTemplate({
      emailPasswordEnabled,
      googleAuthEnabled,
    });
  };

  /**
   * Generates authentication service with business logic
   */
  private generateAuthService = ({ emailPasswordEnabled, googleAuthEnabled }: { emailPasswordEnabled: boolean; googleAuthEnabled: boolean }): string => {
    return authServiceTemplate({
      emailPasswordEnabled,
      googleAuthEnabled,
    });
  };

  /**
   * Generates authentication routes
   */
  private generateAuthRoutes = ({ 
    emailPasswordEnabled, 
    googleAuthEnabled,
    usernameConstraints 
  }: { 
    emailPasswordEnabled: boolean; 
    googleAuthEnabled: boolean;
    usernameConstraints?: {
      minLength?: number;
      maxLength?: number;
      match?: string;
    };
  }): string => {
    return authRoutesTemplate({
      emailPasswordEnabled,
      googleAuthEnabled,
      usernameConstraints,
    });
  };

  /**
   * Generates JWT utility functions (sign, verify, etc.)
   */
  private generateJwtUtils = (): string => {
    return jwtUtilsTemplate;
  };

  /**
   * Generates password utility functions (hash, compare)
   */
  private generatePasswordUtils = (): string => {
    return passwordUtilsTemplate;
  };

  /**
   * Generates Google OAuth service
   */
  private generateGoogleAuthService = (): string => {
    return googleAuthServiceTemplate;
  };
}

export default AuthFactory;