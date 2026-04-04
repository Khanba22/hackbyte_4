// MiddlewareFactory.ts
import { authMiddlewareTemplate } from "@/generators/nodeCodeGenerator/templates/middleWareTemplate/authMiddleWare";
import { CodeDataInterface } from "@/interfaces/codeGeneratorInterfaces/CodeDataInterface";
import CodeFactory from "./CodeFactory";
import { fileUploadMiddlewareTemplate } from "@/generators/nodeCodeGenerator/templates/middleWareTemplate/fileUploadMiddleware";
import { validationMiddlewareTemplate } from "@/generators/nodeCodeGenerator/templates/middleWareTemplate/validationMiddleware";
import { errorMiddlewareTemplate } from "@/generators/nodeCodeGenerator/templates/middleWareTemplate/errorMiddleWare";
import { rbacAccessMiddlewareTemplate } from "@/generators/nodeCodeGenerator/templates/middleWareTemplate/rbacAccessMiddleware";
import { rbacKeyFilterMiddlewareTemplate } from "@/generators/nodeCodeGenerator/templates/middleWareTemplate/rbacKeyFilterMiddleware";


class MiddlewareFactory extends CodeFactory {
  /**
   * Generates middleware code files based on metadata configuration.
   * Similar to PythonMiddlewareFactory but for TypeScript/Node.js.
   */
  generateCode(): CodeDataInterface[] {
    const codeDataArr: CodeDataInterface[] = [];

    // 1. Generate auth middleware if authentication is enabled
    if (this.metaData?.authentication) {
      codeDataArr.push({
        fileName: "authMiddleware.ts",
        filePath: "src/middlewares",
        code: this.generateAuthMiddleware(),
      });
    }

    // 2. Generate file upload middleware if file storage is enabled
    if (this.metaData?.fileStorage) {
      codeDataArr.push({
        fileName: "fileUploadMiddleware.ts",
        filePath: "src/middlewares",
        code: this.generateFileUploadMiddleware(),
      });
    }

    // 3. Always generate validation middleware
    codeDataArr.push({
      fileName: "validationMiddleware.ts",
      filePath: "src/middlewares",
      code: this.generateValidationMiddleware(),
    });

    // 4. Always generate error middleware
    codeDataArr.push({
      fileName: "errorMiddleware.ts",
      filePath: "src/middlewares",
      code: this.generateErrorMiddleware(),
    });

    // 5. Generate RBAC middlewares if RBAC is enabled
    if (this.metaData?.rbac?.enabled) {
      codeDataArr.push({
        fileName: "rbacAccessMiddleware.ts",
        filePath: "src/middlewares",
        code: this.generateRBACAccessMiddleware(),
      });
      codeDataArr.push({
        fileName: "rbacKeyFilterMiddleware.ts",
        filePath: "src/middlewares",
        code: this.generateRBACKeyFilterMiddleware(),
      });
    }

    // 6. Create an index.ts to make it easier to import
    codeDataArr.push({
      fileName: "index.ts",
      filePath: "src/middlewares",
      code: this.generateMiddlewareIndex(),
    });

    return codeDataArr;
  }

  /**
   * Generates authentication middleware with JWT support
   */
  private generateAuthMiddleware = (): string => {
    return authMiddlewareTemplate(this.metaData?.rbac?.roles);
  };

  /**
   * Generates file upload middleware with multer
   */
  private generateFileUploadMiddleware = (): string => {
    return fileUploadMiddlewareTemplate;
  };

  /**
   * Generates validation middleware with Zod
   */
  private generateValidationMiddleware = (): string => {
    return validationMiddlewareTemplate;
  };

  /**
   * Generates error handling middleware
   */
  private generateErrorMiddleware = (): string => {
    return errorMiddlewareTemplate;
  };

  /**
   * Generates RBAC access control middleware
   */
  private generateRBACAccessMiddleware = (): string => {
    return rbacAccessMiddlewareTemplate;
  };

  /**
   * Generates RBAC key filtering middleware
   */
  private generateRBACKeyFilterMiddleware = (): string => {
    return rbacKeyFilterMiddlewareTemplate;
  };

  /**
   * Generates the content for the index.ts file in the middleware directory.
   * Exports key functions for easy access throughout the application.
   */
  private generateMiddlewareIndex(): string {
    const exports: string[] = [];

    if (this.metaData?.authentication) {
      exports.push("export { authMiddleware, getCurrentUser, getCurrentUserId } from '@/src/middlewares/authMiddleware';");
    }
    if (this.metaData?.fileStorage) {
      exports.push("export { fileUploadMiddleware, handleMulterError } from '@/src/middlewares/fileUploadMiddleware';");
    }
    exports.push("export { validateRequest } from '@/src/middlewares/validationMiddleware';");
    exports.push("export { errorMiddleware, AppError } from '@/src/middlewares/errorMiddleware';");
    if (this.metaData?.rbac?.enabled) {
      exports.push("export { rbacAccessMiddleware } from '@/src/middlewares/rbacAccessMiddleware';");
      exports.push("export { rbacKeyFilterMiddleware, filterKeysByRole, RBACRequest } from '@/src/middlewares/rbacKeyFilterMiddleware';");
    }

    return `// This file exports all middleware functions for easy access throughout the application.

${exports.join('\n')}
`;
  }
}

export default MiddlewareFactory;