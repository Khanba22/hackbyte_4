import { CodeDataInterface } from '@/interfaces/codeGeneratorInterfaces/CodeDataInterface';
import CodeFactory from './CodeFactory';
import { securityConfigTemplate } from '@/generators/javaCodeGenerator/templates/authTemplates/securityConfigTemplate';
import { jwtAuthFilterTemplate } from '@/generators/javaCodeGenerator/templates/authTemplates/jwtAuthFilterTemplate';
import { authControllerTemplate } from '@/generators/javaCodeGenerator/templates/authTemplates/authControllerTemplate';
import { authServiceTemplate, authUserEntityTemplate, authUserRepositoryTemplate, customUserDetailsServiceTemplate } from '@/generators/javaCodeGenerator/templates/authTemplates/authServiceTemplate';
import { jwtUtilsTemplate } from '@/generators/javaCodeGenerator/templates/authTemplates/jwtUtilsTemplate';
import { passwordUtilsTemplate } from '@/generators/javaCodeGenerator/templates/authTemplates/passwordUtilsTemplate';
import { googleAuthServiceTemplate } from '@/generators/javaCodeGenerator/templates/authTemplates/googleAuthServiceTemplate';
import { openApiConfigTemplate } from '@/generators/javaCodeGenerator/templates/authTemplates/openApiConfigTemplate';
import { getJavaSourcePath, getDefaultJavaConfig } from '@/generators/javaCodeGenerator/utils/javaTypeMapper';

/**
 * Factory for generating Spring Security authentication code.
 * Generates SecurityConfig, JwtAuthFilter, AuthController, AuthService,
 * JwtUtils, PasswordUtils, and optionally GoogleAuthService.
 */
class JavaAuthFactory extends CodeFactory {
  generateCode(): CodeDataInterface[] {
    // If authentication is not enabled, return empty array
    if (!this.metaData?.authentication) {
      return [];
    }

    const javaConfig = this.metaData.javaConfig || getDefaultJavaConfig();
    const srcPath = getJavaSourcePath(javaConfig.basePackage);
    const configPath = `${srcPath}/config`;
    const securityPath = `${srcPath}/security`;
    const authPath = `${srcPath}/auth`;
    const utilsPath = `${srcPath}/utils`;

    const emailPasswordEnabled = Boolean(this.metaData?.authenticationMethods?.emailPassword);
    const googleAuthEnabled = Boolean(this.metaData?.authenticationMethods?.googleAuth);

    const codeDataArr: CodeDataInterface[] = [];

    // 1. SecurityConfig.java
    codeDataArr.push({
      code: securityConfigTemplate(javaConfig.basePackage),
      fileName: 'SecurityConfig.java',
      filePath: configPath,
    });

    // 1.5 OpenApiConfig.java
    codeDataArr.push({
      code: openApiConfigTemplate(javaConfig.basePackage),
      fileName: 'OpenApiConfig.java',
      filePath: configPath,
    });

    // 2. JwtAuthFilter.java
    codeDataArr.push({
      code: jwtAuthFilterTemplate(javaConfig.basePackage),
      fileName: 'JwtAuthFilter.java',
      filePath: securityPath,
    });

    // 3. JwtUtils.java
    codeDataArr.push({
      code: jwtUtilsTemplate(javaConfig.basePackage),
      fileName: 'JwtUtils.java',
      filePath: utilsPath,
    });

    // 4. PasswordUtils.java (if email/password enabled)
    if (emailPasswordEnabled) {
      codeDataArr.push({
        code: passwordUtilsTemplate(javaConfig.basePackage),
        fileName: 'PasswordUtils.java',
        filePath: utilsPath,
      });
    }

    // 5. AuthController.java
    codeDataArr.push({
      code: authControllerTemplate(javaConfig.basePackage, {
        emailPasswordEnabled,
        googleAuthEnabled,
      }),
      fileName: 'AuthController.java',
      filePath: authPath,
    });

    // 6. AuthService.java
    codeDataArr.push({
      code: authServiceTemplate(javaConfig.basePackage, {
        emailPasswordEnabled,
        googleAuthEnabled,
      }),
      fileName: 'AuthService.java',
      filePath: authPath,
    });

    // 6.5 CustomUserDetailsService.java
    codeDataArr.push({
      code: customUserDetailsServiceTemplate(javaConfig.basePackage),
      fileName: 'CustomUserDetailsService.java',
      filePath: authPath,
    });

    // 7. AuthUserEntity.java (auth-specific user entity)
    codeDataArr.push({
      code: authUserEntityTemplate(javaConfig.basePackage),
      fileName: 'AuthUserEntity.java',
      filePath: authPath,
    });

    // 8. AuthUserRepository.java
    codeDataArr.push({
      code: authUserRepositoryTemplate(javaConfig.basePackage),
      fileName: 'AuthUserRepository.java',
      filePath: authPath,
    });

    // 9. GoogleAuthService.java (if Google auth enabled)
    if (googleAuthEnabled) {
      codeDataArr.push({
        code: googleAuthServiceTemplate(javaConfig.basePackage),
        fileName: 'GoogleAuthService.java',
        filePath: authPath,
      });
    }

    return codeDataArr;
  }
}

export default JavaAuthFactory;
