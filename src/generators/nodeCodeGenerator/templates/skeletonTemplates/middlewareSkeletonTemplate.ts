import { MiddlewareInterface } from "@/interfaces/entities/entity_blueprints/MiddlewareInterface";
import { FunctionInterface } from "@/interfaces/entities/entity_blueprints/FunctionInterface";
import { BackendState } from "@/interfaces/codeeditingservice/ConfigInterfaces";

/**
 * Generates Express middleware function
 */
export const getMiddlewareSkeletonTemplate = (
  middleware: MiddlewareInterface,
  handlerFunction?: FunctionInterface,
  backendState?: BackendState
): string => {
  // Collect all imports
  const modelImports: Set<string> = new Set();
  const serviceImports: Set<string> = new Set();
  const sdkImports: Set<string> = new Set();
  const externalFunctionImports: Set<string> = new Set();
  const packageImports: Set<string> = new Set();

  // Collect from middleware dependencies
  if (middleware.dependencies?.packages && middleware.dependencies.packages.length > 0) {
    middleware.dependencies.packages.forEach(pkg => {
      packageImports.add(pkg.name);
    });
  }

  // Collect from middleware servicesRequired
  if (middleware.servicesRequired && middleware.servicesRequired.length > 0) {
    middleware.servicesRequired.forEach(serviceId => {
      serviceImports.add(serviceId);
    });
  }

  // Collect from middleware dependencies.services
  if (middleware.dependencies?.services && middleware.dependencies.services.length > 0) {
    middleware.dependencies.services.forEach(serviceId => {
      serviceImports.add(serviceId);
    });
  }

  // Collect from handler function
  if (handlerFunction) {
    // SDKs from handler function
    if (handlerFunction.sdkUsed && handlerFunction.sdkUsed.length > 0) {
      handlerFunction.sdkUsed.forEach(sdk => {
        sdkImports.add(sdk);
      });
    }

    // Models from handler function
    if (handlerFunction.modelsRequired && handlerFunction.modelsRequired.length > 0) {
      handlerFunction.modelsRequired.forEach(model => {
        modelImports.add(model);
      });
    }

    // Services from handler function
    if (handlerFunction.servicesNeeded && handlerFunction.servicesNeeded.length > 0) {
      handlerFunction.servicesNeeded.forEach(serviceName => {
        serviceImports.add(serviceName);
      });
    }

    // External functions from handler function
    if (handlerFunction.externalFunctionsNeeded && handlerFunction.externalFunctionsNeeded.length > 0) {
      handlerFunction.externalFunctionsNeeded.forEach(funcIdOrName => {
        // Try to resolve function ID to function name
        if (backendState?.functions) {
          const foundFunction = backendState.functions.find(f => f.id === funcIdOrName);
          if (foundFunction) {
            externalFunctionImports.add(foundFunction.functionName);
          } else {
            // If not found by ID, assume it's already a function name
            externalFunctionImports.add(funcIdOrName);
          }
        } else {
          // No backendState, assume it's already a function name
          externalFunctionImports.add(funcIdOrName);
        }
      });
    }

    // Packages from handler function dependencies
    if (handlerFunction.dependencies?.packages && handlerFunction.dependencies.packages.length > 0) {
      handlerFunction.dependencies.packages.forEach(pkg => {
        // FunctionInterface packages are strings, not objects
        packageImports.add(pkg);
      });
    }
  }

  // Generate import statements
  let template = '';
  template += `import { Request, Response, NextFunction } from 'express';\n`;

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

  // Model imports - models are in interfaces folder with .interface.ts extension
  if (modelImports.size > 0) {
    modelImports.forEach(model => {
      // Models are stored as PascalCase in interfaces folder
      const modelName = model.charAt(0).toUpperCase() + model.slice(1).replace(/[^a-zA-Z0-9]/g, '');
      template += `import { ${modelName}Interface } from '@/interfaces/${modelName}.interface';\n`;
    });
  }

  // Service imports - services use PascalCase filenames
  if (serviceImports.size > 0) {
    serviceImports.forEach(serviceName => {
      // Convert service name to PascalCase to match actual filename
      template += `import { ${serviceName} } from '@/services/${serviceName}';\n`;
    });
  }

  // Package imports
  if (packageImports.size > 0) {
    packageImports.forEach(pkg => {
      const sanitizedPkg = sanitizeIdentifier(pkg);
      template += `import ${sanitizedPkg} from '${pkg}';\n`;
    });
  }

  // SDK imports
  if (sdkImports.size > 0) {
    sdkImports.forEach(sdk => {
      // Handle scoped packages
      if (sdk.includes('/')) {
        const sdkName = sdk.split('/').pop()?.replace('@', '').replace(/-/g, '_') || 'sdk';
        template += `import * as ${sdkName} from '${sdk}';\n`;
      } else {
        const sanitizedSdk = sanitizeIdentifier(sdk);
        template += `import ${sanitizedSdk} from '${sdk}';\n`;
      }
    });
  }

  // Handler function import
  if (handlerFunction) {
    template += `import { ${handlerFunction.functionName} } from '@/utils/${handlerFunction.functionName}';\n`;
  }

  // External function imports - functions use exact functionName as filename
  if (externalFunctionImports.size > 0) {
    externalFunctionImports.forEach(funcName => {
      const sanitizedFunc = sanitizeIdentifier(funcName);
      // Use the exact functionName for the file path (it's already camelCase)
      template += `import { ${sanitizedFunc} } from '@/utils/${funcName}';\n`;
    });
  }

  template += '\n';

  // Middleware description
  if (middleware.description) {
    template += `/**\n * ${middleware.description}\n * Type: ${middleware.middlewareType}\n`;
    if (middleware.config && Object.keys(middleware.config).length > 0) {
      template += ` * Config: ${JSON.stringify(middleware.config)}\n`;
    }
    template += ` */\n`;
  }

  // Middleware configuration (if available)
  if (middleware.config && Object.keys(middleware.config).length > 0) {
    template += `const middlewareConfig = ${JSON.stringify(middleware.config, null, 2)};\n\n`;
  }

  // Middleware function
  template += `export const ${middleware.middlewareName} = async (req: Request, res: Response, next: NextFunction): Promise<void> => {\n`;
  template += `  try {\n`;

  // Use implementation steps from middleware
  let hasHandlerCall = false;
  if (middleware.implementationSteps && middleware.implementationSteps.length > 0) {
    middleware.implementationSteps.forEach(step => {
      const stepLower = step.toLowerCase().trim();

      // Check if step is already valid code
      if (step.trim().endsWith(';') || step.trim().endsWith('}')) {
        template += `    ${step}\n`;
      } else if (stepLower.includes('extract') || stepLower.includes('get')) {
        // Extraction steps
        template += `    // TODO: ${step}\n`;
      } else if (stepLower.includes('check') || stepLower.includes('compare') || stepLower.includes('validate')) {
        // Validation/checking steps
        template += `    // TODO: ${step}\n`;
      } else if (stepLower.includes('increment') || stepLower.includes('add') || stepLower.includes('set')) {
        // State modification steps
        template += `    // TODO: ${step}\n`;
      } else if (stepLower.includes('allow') || stepLower.includes('reject')) {
        // Decision steps
        template += `    // TODO: ${step}\n`;
      } else {
        // Generic step
        template += `    // ${step}\n`;
      }
    });
  }

  // Handler function execution
  if (handlerFunction && !hasHandlerCall) {
    const params = handlerFunction.inputParameters?.map(p => {
      // Extract from request based on parameter name
      if (p.parameterName.includes('token') || p.parameterName.includes('auth')) {
        return `req.headers.authorization`;
      }
      if (p.parameterName.includes('ip') || p.parameterName.includes('Ip')) {
        return `req.ip || req.socket.remoteAddress`;
      }
      if (p.parameterName.includes('user') || p.parameterName.includes('userId')) {
        return `req.user?.id || req.headers['user-id']`;
      }
      return `req.${p.parameterName}`;
    }).join(', ') || '';

    template += `    const result = await ${handlerFunction.functionName}(${params});\n`;
    hasHandlerCall = true;

    // Use handler function implementation steps if middleware doesn't have steps
    if ((!middleware.implementationSteps || middleware.implementationSteps.length === 0) &&
      handlerFunction.implementationSteps && handlerFunction.implementationSteps.length > 0) {
      handlerFunction.implementationSteps.forEach(step => {
        const stepLower = step.toLowerCase().trim();
        if (stepLower.includes('extract') || stepLower.includes('get')) {
          template += `    // TODO: ${step}\n`;
        } else if (stepLower.includes('check') || stepLower.includes('compare')) {
          template += `    // TODO: ${step}\n`;
        } else {
          template += `    // ${step}\n`;
        }
      });
    }
  } else if (!hasHandlerCall) {
    template += `    // TODO: Implement middleware logic\n`;
  }

  // Success response handling
  if (middleware.successResponses && middleware.successResponses.length > 0) {
    const successResponse = middleware.successResponses[0];
    template += `    if (result !== false && result !== null) {\n`;
    template += `      res.status(${successResponse.statusCode});\n`;
    if (successResponse.message) {
      template += `      res.locals.message = '${successResponse.message}';\n`;
    }
    // Add headers if mentioned in implementation steps
    if (middleware.implementationSteps?.some(step => step.toLowerCase().includes('header'))) {
      template += `      // TODO: Add rate limit headers to response\n`;
    }
    template += `      next();\n`;
    template += `      return;\n`;
    template += `    }\n`;
  }

  // Error response handling
  if (middleware.failedResponses && middleware.failedResponses.length > 0) {
    const failedResponse = middleware.failedResponses[0];
    template += `    res.status(${failedResponse.statusCode}).json({\n`;
    template += `      error: '${failedResponse.message || 'Middleware validation failed'}'\n`;
    template += `    });\n`;
    template += `    return;\n`;
  } else {
    template += `    next();\n`;
  }

  template += `  } catch (error) {\n`;
  template += `    next(error);\n`;
  template += `  }\n`;
  template += `};\n`;

  return template;
};

