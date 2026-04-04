import { BackendState } from "@/interfaces/codeeditingservice/ConfigInterfaces";
import CodeManagingTool from "@/tools/codeManagingTool";
import { getFunctionSkeletonTemplate } from "@/generators/pythonCodeGenerator/templates/skeletonTemplates/functionSkeletonTemplate.py";
import { logM } from "@/managers/LogManager";

export default class FunctionSkeletonBuilder {
  codeManagingTool: CodeManagingTool;
  backendState: BackendState;

  constructor(codeManagingTool: CodeManagingTool, backendState: BackendState) {
    this.codeManagingTool = codeManagingTool;
    this.backendState = backendState;
  }

  /**
   * Builds skeleton function files from backend state
   */
  buildSkeleton(): void {
    if (!this.backendState.functions || this.backendState.functions.length === 0) {
      return;
    }

    this.backendState.functions.forEach((functionData) => {
      logM.log(`Building skeleton for function: ${functionData.functionName}`);

      // Determine file path and name separately - standalone functions typically go in utils
      // Function file names should be camelCase (e.g., generateCacheKey.py)
      const fileName = `${functionData.functionName}.py`;
      const filePath = 'src/utils'; // Directory only
      const fullPathKey = `${filePath}/${fileName}`;

      // Generate skeleton using template with backendState for function name resolution
      const skeletonContent = getFunctionSkeletonTemplate(functionData, this.backendState);

      // Check if file already exists
      if (this.codeManagingTool.fileExists(filePath, fileName) && this.codeManagingTool.getLineCount(filePath, fileName) > 0) {
        logM.log(`File already exists, skipping skeleton generation for: ${fullPathKey}`);
        return;
      }

      // Create the file and insert content
      this.codeManagingTool.createCodeFile(filePath, fileName);
      this.codeManagingTool.insertCodeAtLine(filePath, 1, skeletonContent, fileName);
    });
  }
}
