import { EndPointInterface } from "@/interfaces/entities/entity_blueprints/EndPointInterface";
import { FunctionInterface } from "@/interfaces/entities/entity_blueprints/FunctionInterface";
import { HttpMethod } from "@/interfaces/entities/entity_blueprints/EndPointInterface";
import { BackendState } from "@/interfaces/codeeditingservice/ConfigInterfaces";
import { sanitizeServiceName } from "@/utils/sanitizeServiceName";

/**
 * Maps HTTP method to Express route method
 */
const getHttpMethod = (method: HttpMethod): string => {
  return method.toLowerCase();
};

/**
 * Generates Express route handler
 */
export const getEndpointSkeletonTemplate = (
  endpoint: EndPointInterface,
  handlerFunction?: FunctionInterface,
  backendState?: BackendState
): string => {
  // Collect all imports
  const modelImports: Set<string> = new Set();
  const middlewareImports: Set<string> = new Set();
  const serviceImports: Set<string> = new Set();
  const sdkImports: Set<string> = new Set();
  const externalFunctionImports: Set<string> = new Set();
  
  // Collect models from endpoint
  if (endpoint.modelsRequired && endpoint.modelsRequired.length > 0) {
    endpoint.modelsRequired.forEach(model => {
      modelImports.add(model);
    });
  }
  
  // Also check deprecated modelName
  if (endpoint.modelName) {
    modelImports.add(endpoint.modelName);
  }
  
  // Collect middleware from endpoint
  if (endpoint.middlewareIds && endpoint.middlewareIds.length > 0) {
    endpoint.middlewareIds.forEach(middlewareId => {
      middlewareImports.add(middlewareId);
    });
  }
  
  // Collect services from endpoint
  if (endpoint.servicesRequired && endpoint.servicesRequired.length > 0) {
    endpoint.servicesRequired.forEach(serviceId => {
      serviceImports.add(serviceId);
    });
  }
  
  // Collect from handler function
  if (handlerFunction) {
    // Models from handler function
    if (handlerFunction.modelsRequired && handlerFunction.modelsRequired.length > 0) {
      handlerFunction.modelsRequired.forEach(model => {
        modelImports.add(model);
      });
    }
    
    // SDKs from handler function
    if (handlerFunction.sdkUsed && handlerFunction.sdkUsed.length > 0) {
      handlerFunction.sdkUsed.forEach(sdk => {
        sdkImports.add(sdk);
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
  
  // Middleware imports - middlewares use PascalCase filenames
  if (middlewareImports.size > 0) {
    middlewareImports.forEach(middlewareId => {
      // Convert middleware ID to PascalCase to match actual filename
      const middlewareFileName = middlewareId
        .split(/[-_]/)
        .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
        .join('');
      const sanitizedMiddleware = sanitizeIdentifier(middlewareId);
      template += `import { ${sanitizedMiddleware} } from '@/middlewares/${middlewareFileName}';\n`;
    });
  }
  
  // Service imports - services use PascalCase filenames
  if (serviceImports.size > 0) {
    serviceImports.forEach(serviceId => {
      const sanitizedService = sanitizeServiceName(serviceId);
      template += `import { ${sanitizedService} } from '@/src/services/${sanitizedService}';\n`;
    });
  }
  
  // SDK imports
  if (sdkImports.size > 0) {
    sdkImports.forEach(sdk => {
      if (sdk.includes('/')) {
        // Scoped package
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
  
  // Endpoint description with skeleton marker
  template += `/**\n`;
  if (endpoint.description) {
    template += ` * ${endpoint.description}\n`;
  } else {
    template += ` * @AI-TODO: Add handler description\n`;
  }
  template += ` * ${endpoint.method} ${endpoint.path}\n`;
  if (endpoint.tags && endpoint.tags.length > 0) {
    template += ` * Tags: ${endpoint.tags.join(', ')}\n`;
  }
  template += ` * @skeleton true - This handler needs implementation\n`;
  template += ` */\n`;
  
  // Route handler
  const method = getHttpMethod(endpoint.method);
  const routePath = endpoint.path;
  
  // Sanitize endpoint name for function name
  const functionName = endpoint.name.replace(/[^a-zA-Z0-9]/g, '');
  
  template += `export const ${functionName} = async (req: Request, res: Response, next: NextFunction): Promise<void> => {\n`;
  template += `  // @AI-TODO: IMPLEMENT_HANDLER - Complete this handler implementation\n`;
  template += `  try {\n`;
  
  // Extract path parameters from consolidated inputs structure
  const pathParams: string[] = [];
  if (endpoint.inputs?.path && endpoint.inputs.path.length > 0) {
    endpoint.inputs.path.forEach(param => {
      pathParams.push(`req.params.${param.name}`);
    });
  }
  
  // Extract query parameters from consolidated inputs structure
  const queryParams: string[] = [];
  if (endpoint.inputs?.query && endpoint.inputs.query.length > 0) {
    endpoint.inputs.query.forEach(param => {
      queryParams.push(`req.query.${param.name}`);
    });
  }
  
  // Middleware execution (if any)
  if (middlewareImports.size > 0) {
    Array.from(middlewareImports).forEach((middlewareId) => {
      template += `    await ${middlewareId}(req, res, next);\n`;
    });
  }
  
  // Use implementation steps if available
  let hasReturnStatement = false;
  if (endpoint.implementationSteps && endpoint.implementationSteps.length > 0) {
    endpoint.implementationSteps.forEach(step => {
      const stepLower = step.toLowerCase().trim();
      
      // Check if step is already valid code
      if (step.trim().endsWith(';') || step.trim().endsWith('}')) {
        template += `    ${step}\n`;
        if (step.trim().startsWith('return')) {
          hasReturnStatement = true;
        }
      } else if (stepLower.startsWith('return')) {
        // Handle return statements
        const returnValue = stepLower.replace('return', '').trim();
        if (returnValue) {
          template += `    return ${returnValue};\n`;
        } else {
          template += `    return res.status(200).json({ message: 'Success' });\n`;
        }
        hasReturnStatement = true;
      } else if (stepLower.includes('return')) {
        // Step mentions return but isn't a return statement
        template += `    // ${step}\n`;
        const returnMatch = stepLower.match(/return\s+(.+)/);
        if (returnMatch && !hasReturnStatement) {
          template += `    return ${returnMatch[1]};\n`;
          hasReturnStatement = true;
        }
      } else if (stepLower.includes('validate') || 
                 stepLower.includes('check') ||
                 stepLower.includes('verify')) {
        // Validation steps
        template += `    // @AI-TODO: ${step}\n`;
      } else if (stepLower.includes('delete') ||
                 stepLower.includes('remove')) {
        // Delete operations
        template += `    // @AI-TODO: ${step}\n`;
        if (!hasReturnStatement && method === 'delete') {
          template += `    res.status(204).send();\n`;
          hasReturnStatement = true;
        }
      } else {
        // Generic step
        template += `    // ${step}\n`;
      }
    });
  }
  
  // Handler function execution
  if (handlerFunction && !hasReturnStatement) {
    // Build parameters from handler function, path params, query params, and body
    const handlerParams: string[] = [];
    
    if (handlerFunction.inputParameters && handlerFunction.inputParameters.length > 0) {
      handlerFunction.inputParameters.forEach(param => {
        const paramName = param.parameterName;
        
        // Check if it's a path parameter (from consolidated inputs)
        const pathParam = endpoint.inputs?.path?.find(p => p.name === paramName || p.name === paramName.toLowerCase());
        if (pathParam) {
          handlerParams.push(`req.params.${pathParam.name}`);
        } else {
          // Check if it's a query parameter (from consolidated inputs)
          const queryParam = endpoint.inputs?.query?.find(q => q.name === paramName || q.name === paramName.toLowerCase());
          if (queryParam) {
            handlerParams.push(`req.query.${queryParam.name}`);
          } else {
            // Default to body
            handlerParams.push(`req.body.${paramName}`);
          }
        }
      });
    }
    
    const paramsString = handlerParams.join(', ');
    template += `    const result = await ${handlerFunction.functionName}(${paramsString});\n`;
    
    // Determine response status code based on method
    let statusCode = 200;
    if (method === 'post') statusCode = 201;
    if (method === 'delete') statusCode = 204;
    
    // Check if there are response definitions
    // Use consolidated outputs.responses
    const responses = endpoint.outputs?.responses || [];
    if (responses.length > 0) {
      const successResponse = responses.find(r => r.statusCode >= 200 && r.statusCode < 300);
      if (successResponse) {
        statusCode = successResponse.statusCode;
      }
    }
    
    if (statusCode === 204) {
      template += `    res.status(204).send();\n`;
    } else {
      template += `    res.status(${statusCode}).json(result);\n`;
    }
    hasReturnStatement = true;
  } else if (!hasReturnStatement) {
    // Default implementation
    template += `    // @AI-TODO: Implement handler logic - Add business logic here\n`;
    
    // Determine response status code
    let statusCode = 200;
    if (method === 'post') statusCode = 201;
    if (method === 'delete') statusCode = 204;
    
    // Use consolidated outputs.responses
    const responses = endpoint.outputs?.responses || [];
    if (responses.length > 0) {
      const successResponse = responses.find(r => r.statusCode >= 200 && r.statusCode < 300);
      if (successResponse) {
        statusCode = successResponse.statusCode;
      }
    }
    
    if (statusCode === 204) {
      template += `    res.status(204).send();\n`;
    } else {
      template += `    res.status(${statusCode}).json({ message: 'Success' });\n`;
    }
  }
  
  template += `  } catch (error) {\n`;
  template += `    next(error);\n`;
  template += `  }\n`;
  template += `};\n\n`;
  
  // Route registration comment
  template += `// Register route: router.${method}('${routePath}', ${functionName});\n`;
  
  return template;
};

