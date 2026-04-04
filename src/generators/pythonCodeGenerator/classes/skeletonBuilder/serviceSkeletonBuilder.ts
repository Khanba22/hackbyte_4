import { BackendState } from "@/interfaces/codeeditingservice/ConfigInterfaces";
import CodeManagingTool from "@/tools/codeManagingTool";
import { getServiceSkeletonTemplate } from "@/generators/pythonCodeGenerator/templates/skeletonTemplates/serviceSkeletonTemplate.py";
import { logM } from "@/managers/LogManager";
import { toSnakeCase } from "@/generators/coreGenerator";

export default class ServiceSkeletonBuilder {
  codeManagingTool: CodeManagingTool;
  backendState: BackendState;

  constructor(codeManagingTool: CodeManagingTool, backendState: BackendState) {
    this.codeManagingTool = codeManagingTool;
    this.backendState = backendState;
  }

  /**
   * Builds skeleton service files from backend state
   */
  buildSkeleton(): void {
    if (!this.backendState.services || this.backendState.services.length === 0) {
      return;
    }

    this.backendState.services.forEach((service) => {
      logM.log(`Building skeleton for service: ${service.serviceName}`);

      // Determine file path and name separately
      // Service file names should be PascalCase (e.g., RedisService.py)
      const serviceFileName = `${toSnakeCase(service.serviceName)}.py`;
      const fullPath = service.filePath || `src/services/${serviceFileName}`;
      const fileDir = fullPath.substring(0, fullPath.lastIndexOf('/')) || 'src/services';
      const fileName = fullPath.substring(fullPath.lastIndexOf('/') + 1) || serviceFileName;
      const filePath = fileDir; // Use directory only for filePath
      const fullPathKey = `${filePath}/${fileName}`;

      // Generate skeleton using template with backendState for function name resolution
      const skeletonContent = getServiceSkeletonTemplate(service, this.backendState);

      // Check if file already exists
      const fileExists = this.codeManagingTool.fileExists(filePath, fileName) && 
                         this.codeManagingTool.getLineCount(filePath, fileName) > 0;

      if (fileExists) {
        // File exists - append skeleton code instead of overwriting
        logM.log(`File already exists, appending skeleton to: ${fullPathKey}`);
        const appendMarker = `\n\n# ========== @AI-APPENDED: SKELETON_CODE_START ==========\n`;
        const appendEndMarker = `\n# ========== @AI-APPENDED: SKELETON_CODE_END ==========\n`;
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
