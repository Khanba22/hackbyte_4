import { EndPointInterface } from "@/interfaces/entities/entity_blueprints/EndPointInterface";

/**
 * Maps HTTP method to Express route method
 */
const getHttpMethod = (method: string): string => {
  return method.toLowerCase();
};

/**
 * Sanitizes identifier names to be valid JavaScript identifiers
 */
const sanitizeIdentifier = (name: string): string => {
  if (!name || name.trim().length === 0) {
    return 'item';
  }
  const parts = name.replace(/[^a-zA-Z0-9_$]/g, '_').split('_').filter(part => part.length > 0);
  if (parts.length === 0) {
    return 'item';
  }
  const camelCase = parts[0].toLowerCase() +
    parts.slice(1).map(part => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase()).join('');
  return /^[0-9]/.test(camelCase) ? '_' + camelCase : camelCase || 'item';
};

/**
 * Generates Express route file for a group of endpoints
 */
export const getRouteSkeletonTemplate = (
  resourceName: string,
  endpoints: EndPointInterface[],
  controllerFileName: string
): string => {
  // Collect all handler names and middlewares
  const handlerImports: Set<string> = new Set();
  const middlewareImports: Set<string> = new Set();

  // Process all endpoints to collect imports
  endpoints.forEach(endpoint => {
    // Add handler function name
    const functionName = endpoint.name.replace(/[^a-zA-Z0-9]/g, '');
    handlerImports.add(functionName);

    // Collect middleware
    if (endpoint.middlewareIds && endpoint.middlewareIds.length > 0) {
      endpoint.middlewareIds.forEach(middlewareId => {
        middlewareImports.add(middlewareId);
      });
    }

    // Also check deprecated middlewareRequired
    if ((endpoint as any).middlewareRequired && (endpoint as any).middlewareRequired.length > 0) {
      (endpoint as any).middlewareRequired.forEach((middlewareId: string) => {
        middlewareImports.add(middlewareId);
      });
    }
  });

  // Generate import statements
  let template = '';
  template += `import { Router } from 'express';\n`;

  // Import handlers from controller
  if (handlerImports.size > 0) {
    const handlers = Array.from(handlerImports).join(',\n  ');
    template += `import {\n  ${handlers},\n} from '../controllers/${controllerFileName.replace('.ts', '')}';\n`;
  }

  // Middleware imports
  if (middlewareImports.size > 0) {
    middlewareImports.forEach(middlewareId => {
      const sanitizedMiddleware = sanitizeIdentifier(middlewareId);
      // Special handling for authMiddleware - use .middleware.ts suffix
      if (middlewareId === 'authMiddleware') {
        template += `import { ${sanitizedMiddleware} } from '@/src/middlewares/authMiddleware';\n`;
      } else {
        const middlewareFileName = middlewareId
          .split(/[-_]/)
          .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
          .join('');
        template += `import { ${sanitizedMiddleware} } from '@/src/middlewares/${middlewareFileName}';\n`;
      }
    });
  }

  template += '\n';
  template += `const router = Router();\n\n`;

  // Generate route registrations for each endpoint
  endpoints.forEach(endpoint => {
    const method = getHttpMethod(endpoint.method);
    const functionName = endpoint.name.replace(/[^a-zA-Z0-9]/g, '');

    // Extract relative path (remove base path if present)
    let routePath = endpoint.path;
    // Try to extract the relative path from the full path
    const pathParts = routePath.split('/').filter(p => p);
    if (pathParts.length > 2 && pathParts[0] === 'api') {
      // Remove /api/{resource} prefix to get relative path
      routePath = '/' + pathParts.slice(2).join('/') || '/';
    }
    if (routePath === '') routePath = '/';

    // Add route documentation with AI task marker
    template += `/**\n`;
    template += ` * @route   ${endpoint.method} ${endpoint.path}\n`;
    if (endpoint.description) {
      template += ` * @desc    ${endpoint.description}\n`;
    } else {
      template += ` * @desc    @AI-TODO: Add description\n`;
    }
    template += ` * @access  ${endpoint.accessLevel || (endpoint.requiresAuth ? 'Private' : 'Public')}\n`;
    if (endpoint.access && endpoint.access.length > 0) {
      template += ` * @roles   ${endpoint.access.join(', ')}\n`;
    }
    template += ` * @skeleton true - Handler needs implementation\n`;
    template += ` */\n`;

    // Build middleware chain
    const middlewareChain: string[] = [];

    // Add auth middleware if required
    if (endpoint.requiresAuth && middlewareImports.has('authMiddleware')) {
      middlewareChain.push('authMiddleware');
    }

    // Add other middlewares
    if (endpoint.middlewareIds && endpoint.middlewareIds.length > 0) {
      endpoint.middlewareIds.forEach(middlewareId => {
        if (middlewareId !== 'authMiddleware') {
          const sanitizedMiddleware = sanitizeIdentifier(middlewareId);
          middlewareChain.push(sanitizedMiddleware);
        }
      });
    }

    // Build route line
    const middlewareStr = middlewareChain.length > 0 ? middlewareChain.join(', ') + ', ' : '';
    template += `router.${method}('${routePath}', ${middlewareStr}${functionName});\n\n`;
  });

  // Add custom routes placeholder
  template += `/**\n`;
  template += ` * Custom routes\n`;
  template += ` * Add your custom route definitions below\n`;
  template += ` */\n`;
  template += `// **CUSTOM_ROUTE_CODE**\n\n`;

  template += `export default router;\n`;

  return template;
};
