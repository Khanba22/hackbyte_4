import { BackendState } from '@/interfaces/codeeditingservice/ConfigInterfaces';
import CodeManagingTool from '@/tools/codeManagingTool';
import { getMiddlewareSkeletonTemplate } from '@/generators/javaCodeGenerator/templates/skeletonTemplates/middlewareSkeletonTemplate';
import { logM } from '@/managers/LogManager';

/**
 * Java Middleware Skeleton Builder.
 * Creates OncePerRequestFilter class skeletons from backend state middleware definitions.
 */
export default class JavaMiddlewareSkeletonBuilder {
  codeManagingTool: CodeManagingTool;
  backendState: BackendState;

  constructor(codeManagingTool: CodeManagingTool, backendState: BackendState) {
    this.codeManagingTool = codeManagingTool;
    this.backendState = backendState;
  }

  buildSkeleton(): void {
    if (!this.backendState.middlewares || this.backendState.middlewares.length === 0) {
      return;
    }

    this.backendState.middlewares.forEach((middleware) => {
      logM.log(`Building Java skeleton for middleware: ${middleware.middlewareName}`);

      const className = middleware.middlewareName.charAt(0).toUpperCase() +
        middleware.middlewareName.slice(1).replace(/[^a-zA-Z0-9]/g, '') + 'Filter';
      const fileName = `${className}.java`;
      const filePath = 'src/main/java/filters';
      const fullPathKey = `${filePath}/${fileName}`;

      // Find handler function if functionId is provided
      let handlerFunction;
      if (middleware.functionId && this.backendState.functions) {
        handlerFunction = this.backendState.functions.find(f => f.id === middleware.functionId);
      }

      const skeletonContent = getMiddlewareSkeletonTemplate(middleware, handlerFunction, this.backendState);

      // Check if file already exists
      if (this.codeManagingTool.fileExists(filePath, fileName) &&
          this.codeManagingTool.getLineCount(filePath, fileName) > 0) {
        logM.log(`File already exists, skipping skeleton generation for: ${fullPathKey}`);
        return;
      }

      this.codeManagingTool.createCodeFile(filePath, fileName);
      this.codeManagingTool.insertCodeAtLine(filePath, 1, skeletonContent, fileName);
      logM.log(`Created Java middleware skeleton: ${fullPathKey}`);
    });
  }
}
