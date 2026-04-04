import { BackendState } from "@/interfaces/codeeditingservice/ConfigInterfaces";
import CodeManagingTool from "@/tools/codeManagingTool";
import { EndPointInterface } from "@/interfaces/entities/entity_blueprints/EndPointInterface";
import { FunctionInterface } from "@/interfaces/entities/entity_blueprints/FunctionInterface";
import { getEndpointSkeletonTemplate } from "@/generators/pythonCodeGenerator/templates/skeletonTemplates/endpointSkeletonTemplate.py";
import { logM } from "@/managers/LogManager";

/**
 * Extract API prefix from endpoint path
 * e.g., "/api/analytics/user-engagement" -> "analytics"
 * e.g., "/api/user/profile" -> "user"
 */
function extractApiPrefix(path: string): string {
  const segments = path.split('/').filter(seg => seg && seg !== 'api');
  return segments.length > 0 ? segments[0].toLowerCase() : 'custom';
}

/**
 * Convert to snake_case for Python file names
 */
function toSnakeCase(str: string): string {
  return str
    .replace(/([A-Z])/g, '_$1')
    .toLowerCase()
    .replace(/^_/, '')
    .replace(/[-_]+/g, '_');
}

/**
 * Groups endpoints by their API prefix
 */
function groupEndpointsByPrefix(endpoints: EndPointInterface[]): Map<string, EndPointInterface[]> {
  const groups = new Map<string, EndPointInterface[]>();
  
  endpoints.forEach(endpoint => {
    let routePrefix;
    if (endpoint.modelName) {
      // Use exact model name converted to snake case (e.g. ProductVariant -> product_variant)
      routePrefix = toSnakeCase(endpoint.modelName);
    } else {
      // Fallback to extracting from path if no model is mapped
      const prefix = extractApiPrefix(endpoint.path);
      routePrefix = toSnakeCase(prefix);
    }
    
    if (!groups.has(routePrefix)) {
      groups.set(routePrefix, []);
    }
    groups.get(routePrefix)!.push(endpoint);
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
   * Builds skeleton endpoint files from backend state
   * Groups endpoints by API prefix (e.g., /api/analytics/* -> analytics_routes.py)
   */
  buildSkeleton(): void {
    if (!this.backendState.endpoints || this.backendState.endpoints.length === 0) {
      return;
    }

    // Group endpoints by API prefix
    const endpointGroups = groupEndpointsByPrefix(this.backendState.endpoints);

    // Process each group
    endpointGroups.forEach((endpoints, routePrefix) => {
      logM.log(`Building skeleton for route prefix: ${routePrefix} (${endpoints.length} endpoints)`);

      // Route file name based on prefix, not endpoint name
      const fileName = `${routePrefix}_routes.py`;
      const filePath = 'src/routes';
      const fullPathKey = `${filePath}/${fileName}`;

      // Check if file already exists
      const fileExists = this.codeManagingTool.fileExists(filePath, fileName) && 
                         this.codeManagingTool.getLineCount(filePath, fileName) > 0;

      if (fileExists) {
        // File exists - append skeleton code for each endpoint
        logM.log(`Route file exists, appending ${endpoints.length} endpoint(s) to: ${fullPathKey}`);
        
        endpoints.forEach((endpoint) => {
          // Find handler function if functionId is provided
          let handlerFunction: FunctionInterface | undefined;
          if (endpoint.functionId && this.backendState.functions) {
            handlerFunction = this.backendState.functions.find(f => f.id === endpoint.functionId);
          }

          // Generate skeleton using template
          const skeletonContent = getEndpointSkeletonTemplate(endpoint, handlerFunction, this.backendState);
          
          const appendMarker = `\n\n# ========== @AI-APPENDED: SKELETON_CODE_START (${endpoint.name}) ==========\n`;
          const appendEndMarker = `\n# ========== @AI-APPENDED: SKELETON_CODE_END (${endpoint.name}) ==========\n`;
          const appendContent = appendMarker + skeletonContent.trim() + appendEndMarker;
          
          // Append to the end of the file
          const lineCount = this.codeManagingTool.getLineCount(filePath, fileName);
          this.codeManagingTool.insertCodeAtLine(filePath, lineCount + 1, appendContent, fileName);
        });
        
        logM.log(`Appended ${endpoints.length} endpoint skeleton(s) to existing file: ${fullPathKey}`);
      } else {
        // Create new file with all endpoints for this prefix
        logM.log(`Creating new route file: ${fullPathKey} with ${endpoints.length} endpoint(s)`);
        this.codeManagingTool.createCodeFile(filePath, fileName);
        
        // Collect all unique imports from all endpoints
        const allImports = new Set<string>();
        const routeHandlers: string[] = [];
        
        endpoints.forEach((endpoint) => {
      // Find handler function if functionId is provided
      let handlerFunction: FunctionInterface | undefined;
      if (endpoint.functionId && this.backendState.functions) {
        handlerFunction = this.backendState.functions.find(f => f.id === endpoint.functionId);
      }

          // Generate skeleton using template
      const skeletonContent = getEndpointSkeletonTemplate(endpoint, handlerFunction, this.backendState);

          // Extract imports (everything before the router declaration)
          const routerMatch = skeletonContent.match(/router\s*=\s*APIRouter/);
          if (routerMatch) {
            const importsSection = skeletonContent.substring(0, routerMatch.index).trim();
            // Split imports by line and add unique ones
            importsSection.split('\n').forEach(line => {
              const trimmed = line.trim();
              if (trimmed && (trimmed.startsWith('from ') || trimmed.startsWith('import '))) {
                allImports.add(trimmed);
              }
            });
            
            // Extract route handler (everything from router declaration onwards)
            const routerStart = skeletonContent.indexOf(routerMatch[0]);
            const routeContent = skeletonContent.substring(routerStart);
            
            // Extract only the route decorator and function (skip router declaration for subsequent endpoints)
            const routePattern = /@router\.\w+\([^)]+\)[\s\S]*?(?=@router\.\w+\(|$)/;
            const routeMatch = routeContent.match(routePattern);
            if (routeMatch) {
              routeHandlers.push(routeMatch[0].trim());
            } else {
              // Fallback: use everything after router declaration
              const handlerStart = routeContent.indexOf('@router.');
              if (handlerStart >= 0) {
                routeHandlers.push(routeContent.substring(handlerStart).trim());
              }
            }
          } else {
            // Fallback: if no router found, use full content
            routeHandlers.push(skeletonContent.trim());
          }
        });
        
        // Build combined content with deduplicated imports
        let combinedContent = '';
        
        // Add all unique imports
        const sortedImports = Array.from(allImports).sort();
        sortedImports.forEach(importLine => {
          combinedContent += importLine + '\n';
        });
        
        // Add router declaration (from first endpoint)
        if (routeHandlers.length > 0) {
          const firstHandler = routeHandlers[0];
          const routerMatch = firstHandler.match(/router\s*=\s*APIRouter[^\n]*/);
          if (routerMatch) {
            combinedContent += '\n' + routerMatch[0] + '\n\n';
          } else {
            // Fallback: add default router
            combinedContent += '\nrouter = APIRouter(prefix="/api", tags=["analytics"])\n\n';
          }
        }
        
        // Add all route handlers (without router declaration for subsequent ones)
        routeHandlers.forEach((handler, index) => {
          if (index === 0) {
            // First handler - include everything
            const handlerStart = handler.indexOf('@router.');
            if (handlerStart >= 0) {
              combinedContent += handler.substring(handlerStart);
            } else {
              combinedContent += handler;
            }
          } else {
            // Subsequent handlers - skip router declaration
            const handlerStart = handler.indexOf('@router.');
            if (handlerStart >= 0) {
              combinedContent += '\n\n' + handler.substring(handlerStart);
            } else {
              combinedContent += '\n\n' + handler;
            }
          }
        });
        
        this.codeManagingTool.insertCodeAtLine(filePath, 1, combinedContent.trim(), fileName);
        logM.log(`Created new route file: ${fullPathKey} with ${endpoints.length} endpoint(s)`);
      }
    });
  }
}
