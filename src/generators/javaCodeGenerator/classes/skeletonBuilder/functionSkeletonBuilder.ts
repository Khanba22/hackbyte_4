import { BackendState } from '@/interfaces/codeeditingservice/ConfigInterfaces';
import CodeManagingTool from '@/tools/codeManagingTool';
import { getFunctionSkeletonTemplate } from '@/generators/javaCodeGenerator/templates/skeletonTemplates/functionSkeletonTemplate';
import { logM } from '@/managers/LogManager';

/**
 * Java Function Skeleton Builder.
 * Creates utility class skeletons for standalone functions.
 */
export default class JavaFunctionSkeletonBuilder {
  codeManagingTool: CodeManagingTool;
  backendState: BackendState;

  constructor(codeManagingTool: CodeManagingTool, backendState: BackendState) {
    this.codeManagingTool = codeManagingTool;
    this.backendState = backendState;
  }

  buildSkeleton(): void {
    if (!this.backendState.functions || this.backendState.functions.length === 0) {
      return;
    }

    this.backendState.functions.forEach((functionData) => {
      logM.log(`Building Java skeleton for function: ${functionData.functionName}`);

      const className = functionData.functionName.charAt(0).toUpperCase() + functionData.functionName.slice(1);
      const fileName = `${className}Utils.java`;
      const filePath = 'src/main/java/utils';
      const fullPathKey = `${filePath}/${fileName}`;

      const skeletonContent = getFunctionSkeletonTemplate(functionData, this.backendState);

      // Check if file already exists
      if (this.codeManagingTool.fileExists(filePath, fileName) &&
          this.codeManagingTool.getLineCount(filePath, fileName) > 0) {
        logM.log(`File already exists, skipping skeleton generation for: ${fullPathKey}`);
        return;
      }

      this.codeManagingTool.createCodeFile(filePath, fileName);
      this.codeManagingTool.insertCodeAtLine(filePath, 1, skeletonContent, fileName);
      logM.log(`Created Java function skeleton: ${fullPathKey}`);
    });
  }
}
