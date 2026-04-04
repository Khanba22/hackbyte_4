import { CodeDataInterface } from "@/interfaces/codeGeneratorInterfaces/CodeDataInterface";
import CodeFactory from "./CodeFactory";
import { fileHandlingMiddlewareTemplate } from "@/generators/pythonCodeGenerator/templates/middleWareTemplate/fileUploadMiddleware";
import { errorHandlersMiddlewareTemplate } from "@/generators/pythonCodeGenerator/templates/middleWareTemplate/errorMiddleWare";
import { authMiddlewareTemplate } from "@/generators/pythonCodeGenerator/templates/middleWareTemplate/authMiddleWare";
import { rbacAccessMiddlewareTemplate } from "@/generators/pythonCodeGenerator/templates/middleWareTemplate/rbacAccessMiddleware";
import { rbacKeyFilterMiddlewareTemplate } from "@/generators/pythonCodeGenerator/templates/middleWareTemplate/rbacKeyFilterMiddleware";

class PythonMiddlewareFactory extends CodeFactory {
  /**
   * Generates middleware and related handler files based on metadata configuration.
   */
  generateCode(): CodeDataInterface[] {
    const codeDataArr: CodeDataInterface[] = [];

    // 1. Generate auth middleware if authentication is enabled
    if (this.metaData?.authentication) {
      codeDataArr.push({
        fileName: "authMiddlware.py",
        filePath: "src/middlewares",
        code: authMiddlewareTemplate,
      });
    }

    // 2. Generate file handling helpers if file storage is enabled
    if (this.metaData?.fileStorage) {
      codeDataArr.push({
        fileName: "fileHandlingMiddleware.py",
        filePath: "src/middlewares", // Placed here for consistency with original structure
        code: fileHandlingMiddlewareTemplate,
      });
    }

    // 3. Always generate error handlers
    codeDataArr.push({
      fileName: "errorHandlersMiddleware.py",
      filePath: "src/middlewares",
      code: errorHandlersMiddlewareTemplate,
    });

    // 4. Generate RBAC middlewares if RBAC is enabled
    if (this.metaData?.rbac?.enabled) {
      codeDataArr.push({
        fileName: "rbac_access_middleware.py",
        filePath: "src/middlewares",
        code: rbacAccessMiddlewareTemplate,
      });
      codeDataArr.push({
        fileName: "rbac_key_filter_middleware.py",
        filePath: "src/middlewares",
        code: rbacKeyFilterMiddlewareTemplate,
      });
    }

    // 5. Create an __init__.py to make it a package
    codeDataArr.push({
      fileName: "__init__.py",
      filePath: "src/middlewares",
      code: this.generateMiddlewareInit(),
    });

    return codeDataArr;
  }

  /**
   * Generates the content for the __init__.py file in the middleware directory.
   */
  private generateMiddlewareInit(): string {
    const imports: string[] = [];

    if (this.metaData?.authentication) {
      imports.push("from .authMiddlware import get_current_user, get_current_user_id");
    }
    if (this.metaData?.fileStorage) {
      imports.push("from .fileHandlingMiddleware import save_upload_file, setup_file_handling");
    }
    imports.push("from .errorHandlersMiddleware import setup_error_handlers, AppError");
    if (this.metaData?.rbac?.enabled) {
      imports.push("from .rbac_access_middleware import rbac_access_middleware");
      imports.push("from .rbac_key_filter_middleware import rbac_key_filter_middleware, filter_keys_by_role");
    }

    return `# This file makes the 'middleware' folder a Python package.
# It also exports key functions for easy access.

${imports.join('\n')}
`;
  }
}

export default PythonMiddlewareFactory;

