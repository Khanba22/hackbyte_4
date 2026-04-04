import { BackendState } from '@/interfaces/codeeditingservice/ConfigInterfaces';
import CodeManagingTool from '@/tools/codeManagingTool';
import { EndPointInterface } from '@/interfaces/entities/entity_blueprints/EndPointInterface';
import { FunctionInterface } from '@/interfaces/entities/entity_blueprints/FunctionInterface';
import { getEndpointSkeletonTemplate } from '@/generators/javaCodeGenerator/templates/skeletonTemplates/endpointSkeletonTemplate';
import { logM } from '@/managers/LogManager';

/**
 * AI Task Markers for Java skeleton code
 */
export const AI_TASK_MARKERS = {
  SKELETON_FILE_HEADER: '// @AI-GENERATED: SKELETON_FILE',
  NEEDS_IMPLEMENTATION: '// @AI-TODO: IMPLEMENT_HANDLER',
  NEEDS_CLEANUP: '// @AI-TODO: CLEANUP_SYNTAX',
  APPENDED_SKELETON: '// @AI-TODO: MERGE_APPENDED_SKELETON',
  VERIFY_ROUTE: '// @AI-TODO: VERIFY_ROUTE_REGISTRATION',
  APPEND_SECTION_START: '// ========== @AI-APPENDED: NEW_SKELETON_CODE_START ==========',
  APPEND_SECTION_END: '// ========== @AI-APPENDED: NEW_SKELETON_CODE_END ==========',
};

/**
 * Extracts resource name from endpoint path.
 * E.g., "/api/users/:id" -> "users", "/api/user-engagement" -> "user-engagement"
 */
function extractResourceName(path: string): string {
  const segments = path.split('/').filter(seg => seg && !seg.startsWith(':') && !seg.startsWith('{'));
  const startIndex = segments[0]?.toLowerCase() === 'api' ? 1 : 0;
  return (segments[startIndex] || 'default').toLowerCase();
}

/**
 * Converts kebab-case to PascalCase
 */
function toPascalCase(name: string): string {
  return name
    .split(/[-_]/)
    .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join('');
}

/**
 * Groups endpoints by resource name
 */
function groupEndpointsByResource(endpoints: EndPointInterface[]): Map<string, EndPointInterface[]> {
  const groups = new Map<string, EndPointInterface[]>();
  endpoints.forEach(endpoint => {
    const resourceName = extractResourceName(endpoint.path);
    if (!groups.has(resourceName)) {
      groups.set(resourceName, []);
    }
    groups.get(resourceName)!.push(endpoint);
  });
  return groups;
}

export default class JavaEndpointSkeletonBuilder {
  codeManagingTool: CodeManagingTool;
  backendState: BackendState;

  constructor(codeManagingTool: CodeManagingTool, backendState: BackendState) {
    this.codeManagingTool = codeManagingTool;
    this.backendState = backendState;
  }

  buildSkeleton(): void {
    if (!this.backendState.endpoints || this.backendState.endpoints.length === 0) {
      return;
    }

    const endpointGroups = groupEndpointsByResource(this.backendState.endpoints);

    endpointGroups.forEach((endpoints, resourceName) => {
      logM.log(`Building Java skeleton for resource: ${resourceName} (${endpoints.length} endpoints)`);
      this.buildControllerFile(resourceName, endpoints);
    });
  }

  private generateFileHeader(resourceName: string, endpointCount: number): string {
    const timestamp = new Date().toISOString();
    return `${AI_TASK_MARKERS.SKELETON_FILE_HEADER}
// Generated: ${timestamp}
// Resource: ${resourceName}
// Endpoints: ${endpointCount}
// 
// ${AI_TASK_MARKERS.NEEDS_IMPLEMENTATION}
// ${AI_TASK_MARKERS.NEEDS_CLEANUP}
//
// AI Instructions:
// 1. Implement all handler methods marked with @AI-TODO
// 2. Fix any syntax errors or incomplete code
// 3. Add proper error handling and validation
// 4. Remove these markers once implementation is complete
// ============================================================

`;
  }

  private buildControllerFile(resourceName: string, endpoints: EndPointInterface[]): void {
    const pascalName = toPascalCase(resourceName);
    const fileName = `${pascalName}CustomController.java`;
    const filePath = `src/main/java/controllers`; // Will be adjusted by the orchestrator
    const fullPathKey = `${filePath}/${fileName}`;

    const fileExists = this.codeManagingTool.fileExists(filePath, fileName) &&
                       this.codeManagingTool.getLineCount(filePath, fileName) > 0;

    // Generate controller content with all endpoint methods
    let controllerContent = '';
    controllerContent += `import org.springframework.http.ResponseEntity;\n`;
    controllerContent += `import org.springframework.web.bind.annotation.*;\n`;
    controllerContent += `import lombok.RequiredArgsConstructor;\n\n`;

    controllerContent += `/**\n`;
    controllerContent += ` * Custom ${pascalName} Controller — AI-generated skeleton.\n`;
    controllerContent += ` * @skeleton true\n`;
    controllerContent += ` */\n`;
    controllerContent += `@RestController\n`;
    controllerContent += `@RequestMapping("/api/${resourceName}")\n`;
    controllerContent += `@RequiredArgsConstructor\n`;
    controllerContent += `public class ${pascalName}CustomController {\n\n`;

    endpoints.forEach(endpoint => {
      let handlerFunction: FunctionInterface | undefined;
      if (endpoint.functionId && this.backendState.functions) {
        handlerFunction = this.backendState.functions.find(f => f.id === endpoint.functionId);
      }

      const methodContent = getEndpointSkeletonTemplate(endpoint, handlerFunction, this.backendState);
      // Indent all lines by 4 spaces for class body
      const indentedContent = methodContent
        .split('\n')
        .map(line => line.trim() ? `    ${line}` : '')
        .join('\n');

      controllerContent += indentedContent + '\n';
    });

    controllerContent += `}\n`;

    if (fileExists) {
      logM.log(`Controller file exists, appending skeleton: ${fullPathKey}`);
      const appendMarker = `\n\n${AI_TASK_MARKERS.APPEND_SECTION_START}\n`;
      const appendEndMarker = `\n${AI_TASK_MARKERS.APPEND_SECTION_END}\n`;
      const appendContent = appendMarker + controllerContent.trim() + appendEndMarker;

      const lineCount = this.codeManagingTool.getLineCount(filePath, fileName);
      this.codeManagingTool.insertCodeAtLine(filePath, lineCount + 1, appendContent, fileName);
    } else {
      const header = this.generateFileHeader(resourceName, endpoints.length);
      const fullContent = header + controllerContent.trim() + '\n';

      this.codeManagingTool.createCodeFile(filePath, fileName);
      this.codeManagingTool.insertCodeAtLine(filePath, 1, fullContent, fileName);
      logM.log(`Created Java controller skeleton: ${fullPathKey}`);
    }
  }
}
