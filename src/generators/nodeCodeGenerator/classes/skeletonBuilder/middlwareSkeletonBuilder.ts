import { BackendState } from "@/interfaces/codeeditingservice/ConfigInterfaces";
import CodeManagingTool from "@/tools/codeManagingTool";
import { FunctionInterface } from "@/interfaces/entities/entity_blueprints/FunctionInterface";
import { getMiddlewareSkeletonTemplate } from "@/generators/nodeCodeGenerator/templates/skeletonTemplates/middlewareSkeletonTemplate";
import { logM } from "@/managers/LogManager";
import { toPascalCaseFromKebabCase } from "@/generators/coreGenerator/utils/nameUtils";

/**
 * Converts a PascalCase or camelCase middleware name to kebab-case
 * e.g., "RateLimitMiddleware" -> "rate-limit", "AuthMiddleware" -> "auth"
 */

export default class MiddlewareSkeletonBuilder {
  codeManagingTool: CodeManagingTool;
  backendState: BackendState;

  constructor(codeManagingTool: CodeManagingTool, backendState: BackendState) {
    this.codeManagingTool = codeManagingTool;
    this.backendState = backendState;
  }

  /**
   * Builds skeleton middleware files from backend state
   */
  buildSkeleton(): void {
    if (!this.backendState.middlewares || this.backendState.middlewares.length === 0) {
      return;
    }

    this.backendState.middlewares.forEach((middleware) => {
      logM.log(`Building skeleton for middleware: ${middleware.middlewareName}`);

      // Determine file path and name separately - middlewares typically go in middlewares folder
      // Use kebab-case with .middleware.ts suffix for consistency
      const kebabName = toPascalCaseFromKebabCase(middleware.middlewareName);
      const defaultFileName = `${kebabName}.middleware.ts`;
      const fullPath = middleware.filePath || `src/middlewares/${defaultFileName}`;
      const fileDir = fullPath.substring(0, fullPath.lastIndexOf('/')) || 'src/middlewares';
      const fileName = fullPath.substring(fullPath.lastIndexOf('/') + 1) || defaultFileName;
      const filePath = fileDir; // Use directory only for filePath
      const fullPathKey = `${filePath}/${fileName}`;

      // Find handler function if functionId is provided
      let handlerFunction: FunctionInterface | undefined;
      if (middleware.functionId && this.backendState.functions) {
        handlerFunction = this.backendState.functions.find(f => f.id === middleware.functionId);
      } else if ((middleware as any).handlerFunction?.functionId && this.backendState.functions) {
        handlerFunction = this.backendState.functions.find(f => f.id === (middleware as any).handlerFunction?.functionId);
      }

      // Generate skeleton using template with backendState for function name resolution
      const skeletonContent = getMiddlewareSkeletonTemplate(middleware, handlerFunction, this.backendState);

      // Check if file already exists
      const fileExists = this.codeManagingTool.fileExists(filePath, fileName) &&
        this.codeManagingTool.getLineCount(filePath, fileName) > 0;

      if (fileExists) {
        // File exists - append skeleton code instead of overwriting
        logM.log(`File already exists, appending skeleton to: ${fullPathKey}`);
        const appendMarker = `\n\n// ========== @AI-APPENDED: SKELETON_CODE_START ==========\n`;
        const appendEndMarker = `\n// ========== @AI-APPENDED: SKELETON_CODE_END ==========\n`;
        const appendContent = appendMarker + skeletonContent.trim() + appendEndMarker;

        // Append to the end of the file
        const lineCount = this.codeManagingTool.getLineCount(filePath, fileName);
        this.codeManagingTool.insertCodeAtLine(filePath, lineCount + 1, appendContent, fileName);
        logM.log(`Appended skeleton code to existing file: ${fullPathKey}`);
      } else {
        // Create the file and insert content
        this.codeManagingTool.createCodeFile(filePath, fileName);
        this.codeManagingTool.insertCodeAtLine(filePath, 1, skeletonContent, fileName);
        logM.log(`Created new skeleton file: ${fullPathKey}`);
      }
    });
  }
}
