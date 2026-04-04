import { BackendState } from '@/interfaces/codeeditingservice/ConfigInterfaces';
import CodeManagingTool from '@/tools/codeManagingTool';
import { getServiceSkeletonTemplate } from '@/generators/javaCodeGenerator/templates/skeletonTemplates/serviceSkeletonTemplate';
import { logM } from '@/managers/LogManager';

/**
 * Java Service Skeleton Builder.
 * Creates @Service class skeletons from backend state service definitions.
 */
export default class JavaServiceSkeletonBuilder {
  codeManagingTool: CodeManagingTool;
  backendState: BackendState;

  constructor(codeManagingTool: CodeManagingTool, backendState: BackendState) {
    this.codeManagingTool = codeManagingTool;
    this.backendState = backendState;
  }

  buildSkeleton(): void {
    if (!this.backendState.services || this.backendState.services.length === 0) {
      return;
    }

    this.backendState.services.forEach((service) => {
      logM.log(`Building Java skeleton for service: ${service.serviceName}`);

      const className = service.serviceName.charAt(0).toUpperCase() + service.serviceName.slice(1);
      const fileName = `${className}.java`;
      const defaultFilePath = `src/main/java/services`;
      const filePath = service.filePath
        ? service.filePath.substring(0, service.filePath.lastIndexOf('/')) || defaultFilePath
        : defaultFilePath;
      const fullPathKey = `${filePath}/${fileName}`;

      const skeletonContent = getServiceSkeletonTemplate(service, this.backendState);

      const fileExists = this.codeManagingTool.fileExists(filePath, fileName) &&
                         this.codeManagingTool.getLineCount(filePath, fileName) > 0;

      if (fileExists) {
        logM.log(`File already exists, appending skeleton to: ${fullPathKey}`);
        const appendMarker = `\n\n// ========== @AI-APPENDED: SKELETON_CODE_START ==========\n`;
        const appendEndMarker = `\n// ========== @AI-APPENDED: SKELETON_CODE_END ==========\n`;
        const appendContent = appendMarker + skeletonContent.trim() + appendEndMarker;

        const lineCount = this.codeManagingTool.getLineCount(filePath, fileName);
        this.codeManagingTool.insertCodeAtLine(filePath, lineCount + 1, appendContent, fileName);
        logM.log(`Appended skeleton code to existing file: ${fullPathKey}`);
      } else {
        this.codeManagingTool.createCodeFile(filePath, fileName);
        this.codeManagingTool.insertCodeAtLine(filePath, 1, skeletonContent, fileName);
        logM.log(`Created new skeleton file: ${fullPathKey}`);
      }
    });
  }
}
