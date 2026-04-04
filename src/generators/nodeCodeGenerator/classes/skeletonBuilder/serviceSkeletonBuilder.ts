import { BackendState } from "@/interfaces/codeeditingservice/ConfigInterfaces";
import CodeManagingTool from "@/tools/codeManagingTool";
import { getServiceSkeletonTemplate } from "@/generators/nodeCodeGenerator/templates/skeletonTemplates/serviceSkeletonTemplate";
import { logM } from "@/managers/LogManager";

/**
 * Gets the service file name in PascalCase matching the serviceName
 * e.g., "AnalyticsService" -> "Analytics.service.ts", "UserEngagementService" -> "UserEngagement.service.ts"
 */
function getServiceFileName(serviceName: string): string {
  // Use serviceName directly (should already be PascalCase)
  // Remove 'Service' suffix if present for file name
  const nameWithoutSuffix = serviceName.replace(/Service$/i, '');
  return `${nameWithoutSuffix}.service.ts`;
}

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
      // Use PascalCase matching serviceName with .service.ts suffix
      const defaultFileName = getServiceFileName(service.serviceName);
      const fullPath = service.filePath || `src/services/${defaultFileName}`;
      const fileDir = fullPath.substring(0, fullPath.lastIndexOf('/')) || 'src/services';
      const fileName = fullPath.substring(fullPath.lastIndexOf('/') + 1) || defaultFileName;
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
