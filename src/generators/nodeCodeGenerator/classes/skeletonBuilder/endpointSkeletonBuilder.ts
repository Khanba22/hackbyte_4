import { BackendState } from "@/interfaces/codeeditingservice/ConfigInterfaces";
import CodeManagingTool from "@/tools/codeManagingTool";
import { EndPointInterface } from "@/interfaces/entities/entity_blueprints/EndPointInterface";
import { FunctionInterface } from "@/interfaces/entities/entity_blueprints/FunctionInterface";
import { getEndpointSkeletonTemplate } from "@/generators/nodeCodeGenerator/templates/skeletonTemplates/endpointSkeletonTemplate";
import { getRouteSkeletonTemplate } from "@/generators/nodeCodeGenerator/templates/skeletonTemplates/routeSkeletonTemplate";
import { logM } from "@/managers/LogManager";

/**
 * AI Task Markers - Used to flag generated code that needs AI attention
 */
export const AI_TASK_MARKERS = {
  /** File header indicating skeleton-generated code */
  SKELETON_FILE_HEADER: '// @AI-GENERATED: SKELETON_FILE',
  /** Marker for handlers that need implementation */
  NEEDS_IMPLEMENTATION: '// @AI-TODO: IMPLEMENT_HANDLER',
  /** Marker for code that needs syntax cleanup */
  NEEDS_CLEANUP: '// @AI-TODO: CLEANUP_SYNTAX',
  /** Marker for appended skeleton code that needs merging */
  APPENDED_SKELETON: '// @AI-TODO: MERGE_APPENDED_SKELETON',
  /** Marker for route registrations that need verification */
  VERIFY_ROUTE: '// @AI-TODO: VERIFY_ROUTE_REGISTRATION',
  /** Start of appended section */
  APPEND_SECTION_START: '// ========== @AI-APPENDED: NEW_SKELETON_CODE_START ==========',
  /** End of appended section */
  APPEND_SECTION_END: '// ========== @AI-APPENDED: NEW_SKELETON_CODE_END ==========',
};

/**
 * Extracts resource name from endpoint path in kebab-case
 * e.g., "/api/users/:id" -> "users"
 * e.g., "/api/user-engagement" -> "user-engagement"
 */
function extractResourceName(path: string): string {
  // Split path and get the first meaningful segment after /api/
  const segments = path.split('/').filter(seg => seg && !seg.startsWith(':'));
  
  // Skip 'api' prefix if present
  const startIndex = segments[0]?.toLowerCase() === 'api' ? 1 : 0;
  const resourceSegment = segments[startIndex] || 'default';
  
  // Keep as kebab-case (lowercase with hyphens)
  return resourceSegment.toLowerCase();
}

/**
 * Converts kebab-case to PascalCase for class/function names
 * e.g., "user-engagement" -> "UserEngagement"
 */
function toPascalCase(kebabName: string): string {
  return kebabName
    .split(/[-_]/)
    .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join('');
}

/**
 * Groups endpoints by their resource name
 */
function groupEndpointsByResource(endpoints: EndPointInterface[]): Map<string, EndPointInterface[]> {
  const groups = new Map<string, EndPointInterface[]>();
  
  endpoints.forEach(endpoint => {
    let resourceName;
    if (endpoint.modelName) {
      resourceName = endpoint.modelName; // Node.js static factory uses exact Model name, e.g. ProductVariant
    } else {
      resourceName = extractResourceName(endpoint.path); // Fallback to kebab-case from path, e.g. product-variant
    }
    
    if (!groups.has(resourceName)) {
      groups.set(resourceName, []);
    }
    groups.get(resourceName)!.push(endpoint);
  });
  
  return groups;
}

export default class EndpointSkeletonBuilder {
  codeManagingTool: CodeManagingTool;
  backendState: BackendState;

  constructor(codeManagingTool: CodeManagingTool, backendState: BackendState) {
    this.codeManagingTool = codeManagingTool;
    this.backendState = backendState;
  }

  /**
   * Builds skeleton endpoint files (controllers and routes) from backend state
   */
  buildSkeleton(): void {
    if (!this.backendState.endpoints || this.backendState.endpoints.length === 0) {
      return;
    }

    // Group endpoints by resource
    const endpointGroups = groupEndpointsByResource(this.backendState.endpoints);

    // Build controller and route files for each group
    endpointGroups.forEach((endpoints, resourceName) => {
      logM.log(`Building skeleton for resource: ${resourceName} (${endpoints.length} endpoints)`);

      // Build controller file
      this.buildControllerFile(resourceName, endpoints);

      // Build route file
      this.buildRouteFile(resourceName, endpoints);
    });
  }

  /**
   * Generates the file header with AI task markers
   */
  private generateFileHeader(fileType: 'controller' | 'route', resourceName: string, endpointCount: number): string {
    const timestamp = new Date().toISOString();
    return `${AI_TASK_MARKERS.SKELETON_FILE_HEADER}
// Generated: ${timestamp}
// Resource: ${resourceName}
// Type: ${fileType}
// Endpoints: ${endpointCount}
// 
// ${AI_TASK_MARKERS.NEEDS_IMPLEMENTATION}
// ${AI_TASK_MARKERS.NEEDS_CLEANUP}
//
// AI Instructions:
// 1. Implement all handler functions marked with @AI-TODO
// 2. Fix any syntax errors or incomplete code
// 3. Add proper error handling and validation
// 4. Remove these markers once implementation is complete
// ============================================================

`;
  }

  /**
   * Generates the appended section header
   */
  private generateAppendHeader(endpointNames: string[]): string {
    const timestamp = new Date().toISOString();
    return `

${AI_TASK_MARKERS.APPEND_SECTION_START}
// Appended: ${timestamp}
// New endpoints: ${endpointNames.join(', ')}
// 
// ${AI_TASK_MARKERS.NEEDS_IMPLEMENTATION}
// ${AI_TASK_MARKERS.NEEDS_CLEANUP}
//
// AI Instructions:
// 1. Merge these new handlers with existing code
// 2. Deduplicate imports at the top of the file
// 3. Implement the handler logic
// 4. Remove this section marker once merged
// ============================================================

`;
  }

  /**
   * Builds a controller file for a group of endpoints
   * resourceName is already in kebab-case
   */
  private buildControllerFile(resourceName: string, endpoints: EndPointInterface[]): void {
    // Use kebab-case for file naming
    const fileName = `${resourceName}.controller.ts`;
    const filePath = 'src/controllers';
    const fullPathKey = `${filePath}/${fileName}`;

    const fileExists = this.codeManagingTool.fileExists(filePath, fileName) && 
                       this.codeManagingTool.getLineCount(filePath, fileName) > 0;

    // Generate controller content for all endpoints in this group
    let controllerContent = '';
    const endpointNames: string[] = [];

    endpoints.forEach((endpoint, index) => {
      endpointNames.push(endpoint.name);
      
      // Find handler function if functionId is provided
      let handlerFunction: FunctionInterface | undefined;
      if (endpoint.functionId && this.backendState.functions) {
        handlerFunction = this.backendState.functions.find(f => f.id === endpoint.functionId);
      }

      // Generate skeleton for this endpoint
      const skeletonContent = getEndpointSkeletonTemplate(endpoint, handlerFunction, this.backendState);

      if (index === 0) {
        // First endpoint - include all content including imports
        controllerContent = skeletonContent;
      } else {
        // Subsequent endpoints - extract only the function part (skip imports)
        const functionStartMatch = skeletonContent.match(/(?:\/\*\*[\s\S]*?\*\/\n)?export const \w+/);
        if (functionStartMatch) {
          const functionStart = skeletonContent.indexOf(functionStartMatch[0]);
          const functionContent = skeletonContent.substring(functionStart);
          // Remove the trailing route comment if present
          const cleanedContent = functionContent.replace(/\/\/ Register route:.*\n?$/, '');
          controllerContent += '\n' + cleanedContent;
        }
      }
    });

    // Remove individual route registration comments
    controllerContent = controllerContent.replace(/\/\/ Register route:.*\n/g, '');

    // Add AI task markers to each handler function
    controllerContent = this.addHandlerTaskMarkers(controllerContent);

    if (fileExists) {
      // File exists - append new skeleton code
      logM.log(`Controller file exists, appending skeleton: ${fullPathKey}`);
      
      const appendContent = this.generateAppendHeader(endpointNames) + controllerContent.trim() + '\n' + AI_TASK_MARKERS.APPEND_SECTION_END + '\n';
      
      // Append to the end of the file
      const lineCount = this.codeManagingTool.getLineCount(filePath, fileName);
      this.codeManagingTool.insertCodeAtLine(filePath, lineCount + 1, appendContent, fileName);
      
      logM.log(`Appended ${endpoints.length} endpoint(s) to controller: ${fullPathKey}`);
    } else {
      // New file - create with header
      const header = this.generateFileHeader('controller', resourceName, endpoints.length);
      const fullContent = header + controllerContent.trim() + '\n';

      this.codeManagingTool.createCodeFile(filePath, fileName);
      this.codeManagingTool.insertCodeAtLine(filePath, 1, fullContent, fileName);
      
      logM.log(`Created controller file: ${fullPathKey}`);
    }
  }

  /**
   * Adds AI task markers to handler functions
   */
  private addHandlerTaskMarkers(content: string): string {
    // Add marker after each export const declaration for handlers
    return content.replace(
      /(export const \w+ = async \(req: Request, res: Response.*?\): Promise<void> => \{)\n(\s+try \{)/g,
      `$1\n    ${AI_TASK_MARKERS.NEEDS_IMPLEMENTATION}\n$2`
    );
  }

  /**
   * Builds a route file for a group of endpoints
   * resourceName is already in kebab-case
   */
  private buildRouteFile(resourceName: string, endpoints: EndPointInterface[]): void {
    // Use kebab-case for file naming
    const controllerFileName = `${resourceName}.controller.ts`;
    const fileName = `${resourceName}.routes.ts`;
    const filePath = 'src/routes';
    const fullPathKey = `${filePath}/${fileName}`;

    const fileExists = this.codeManagingTool.fileExists(filePath, fileName) && 
                       this.codeManagingTool.getLineCount(filePath, fileName) > 0;

    // Generate route file content
    const routeContent = getRouteSkeletonTemplate(resourceName, endpoints, controllerFileName);

    // Add AI task markers for route verification
    const markedRouteContent = this.addRouteTaskMarkers(routeContent);

    if (fileExists) {
      // File exists - append new routes
      logM.log(`Route file exists, appending skeleton: ${fullPathKey}`);
      
      const endpointNames = endpoints.map(e => e.name);
      
      // Extract just the route registrations (skip imports and router declaration)
      const routeRegistrations = this.extractRouteRegistrations(markedRouteContent);
      
      const appendContent = this.generateAppendHeader(endpointNames) + 
        `// New imports needed (merge with existing):\n` +
        this.extractImportsFromRoutes(routeContent) + '\n\n' +
        `// New route registrations:\n` +
        routeRegistrations + '\n' +
        AI_TASK_MARKERS.APPEND_SECTION_END + '\n';
      
      // Find the custom routes placeholder or end of file
      const lineCount = this.codeManagingTool.getLineCount(filePath, fileName);
      this.codeManagingTool.insertCodeAtLine(filePath, lineCount + 1, appendContent, fileName);
      
      logM.log(`Appended ${endpoints.length} route(s) to: ${fullPathKey}`);
    } else {
      // New file - create with header
      const header = this.generateFileHeader('route', resourceName, endpoints.length);
      const fullContent = header + markedRouteContent;

      this.codeManagingTool.createCodeFile(filePath, fileName);
      this.codeManagingTool.insertCodeAtLine(filePath, 1, fullContent, fileName);
      
      logM.log(`Created route file: ${fullPathKey}`);
    }
  }

  /**
   * Adds AI task markers to route registrations
   */
  private addRouteTaskMarkers(content: string): string {
    // Add verification marker before each route registration
    return content.replace(
      /(router\.\w+\('.*?',)/g,
      `${AI_TASK_MARKERS.VERIFY_ROUTE}\n$1`
    );
  }

  /**
   * Extracts just the route registrations from route content
   */
  private extractRouteRegistrations(content: string): string {
    const lines = content.split('\n');
    const routeLines: string[] = [];
    let inRoute = false;
    
    for (const line of lines) {
      if (line.includes('router.') || line.includes('@route') || line.includes('@desc') || 
          line.includes('@access') || line.includes('/**') || line.includes(' */') ||
          line.includes(AI_TASK_MARKERS.VERIFY_ROUTE)) {
        routeLines.push(line);
        inRoute = true;
      } else if (inRoute && line.trim() === '') {
        routeLines.push(line);
        inRoute = false;
      }
    }
    
    return routeLines.join('\n');
  }

  /**
   * Extracts import statements from route content
   */
  private extractImportsFromRoutes(content: string): string {
    const lines = content.split('\n');
    const importLines: string[] = [];
    
    for (const line of lines) {
      if (line.startsWith('import ')) {
        importLines.push('// ' + line); // Comment out for manual merge
      }
    }
    
    return importLines.join('\n');
  }
}
