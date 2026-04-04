import { EndPointInterface } from "@/interfaces/entities/entity_blueprints/EndPointInterface";
import { FunctionInterface } from "@/interfaces/entities/entity_blueprints/FunctionInterface";
import { HttpMethod } from "@/interfaces/entities/entity_blueprints/EndPointInterface";
import { BackendState } from "@/interfaces/codeeditingservice/ConfigInterfaces";
import { toPascalCaseFromKebabCase, toCamelCase, toSnakeCase } from "@/generators/coreGenerator/utils/nameUtils";
import { toPascalCase } from "@/generators/pythonCodeGenerator/utils/normalise";

/**
 * Maps HTTP method to FastAPI decorator
 */
const getHttpMethod = (method: HttpMethod): string => {
  return method.toLowerCase();
};

/**
 * Generates FastAPI route handler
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
  
  
  // Collect middleware from endpoint - resolve IDs to names and convert to camelCase
  if (endpoint.middlewareIds && endpoint.middlewareIds.length > 0) {
    endpoint.middlewareIds.forEach(middlewareId => {
      // Try to resolve middleware ID to middleware name
      if (backendState?.middlewares) {
        const foundMiddleware = backendState.middlewares.find(m => m.id === middlewareId);
        if (foundMiddleware) {
          // Convert middleware name to camelCase (e.g., "RedisMiddleware" -> "redisMiddleware")
          middlewareImports.add(toCamelCase(foundMiddleware.middlewareName));
        } else {
          // Fallback: assume it's already a name and convert to camelCase
          middlewareImports.add(toCamelCase(middlewareId));
        }
      } else {
        // No backendState, assume it's already a name and convert to camelCase
        middlewareImports.add(toCamelCase(middlewareId));
      }
    });
  }
  
  
  // Collect services from endpoint - resolve IDs to names (PascalCase)
  if (endpoint.servicesRequired && endpoint.servicesRequired.length > 0) {
    endpoint.servicesRequired.forEach(serviceId => {
      // Try to resolve service ID to service name
      if (backendState?.services) {
        const foundService = backendState.services.find(s => s.id === serviceId);
        if (foundService) {
          // Use service name as-is (should be PascalCase, e.g., "AnalyticsService")
          serviceImports.add(foundService.serviceName);
        } else {
          // Fallback: convert to PascalCase
          serviceImports.add(toPascalCaseFromKebabCase(serviceId));
        }
      } else {
        // No backendState, convert to PascalCase
        serviceImports.add(toPascalCaseFromKebabCase(serviceId));
      }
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
  
  // Generate imports
  let template = '';
  template += `from fastapi import APIRouter, Request, Response, Depends\n`;
  template += `from typing import Any, Optional\n`;
  template += `from starlette.requests import Request\n`;
  template += `from starlette.responses import JSONResponse\n\n`;
  
  // Model imports - file path lowercase, import name PascalCase
  if (modelImports.size > 0) {
    modelImports.forEach(model => {
      const modelNamePascal = toPascalCase(model);
      template += `from src.models.${model.toLowerCase()} import ${modelNamePascal}\n`;
    });
    template += '\n';
  }
  
  // Middleware imports - handle different middleware types
  if (middlewareImports.size > 0) {
    const authMiddlewareAdded = new Set<string>();
    middlewareImports.forEach(middlewareName => {
      // middlewareName is already in camelCase from collection above
      // Check if it's auth middleware - use get_current_user instead
      if (middlewareName.toLowerCase().includes('auth') && !authMiddlewareAdded.has('auth')) {
        template += `from src.middlewares import get_current_user\n`;
        authMiddlewareAdded.add('auth');
      } else if (!middlewareName.toLowerCase().includes('auth')) {
        // For other middlewares, try to import the class/function
        // Note: Class-based middlewares (like RedisMiddleware) should be added to app, not imported here
        template += `from src.middlewares.${toSnakeCase(middlewareName)} import ${toPascalCase(middlewareName)}\n`;
      }
    });
    template += '\n';
  }
  
  // Service imports - file name PascalCase, import name PascalCase
  if (serviceImports.size > 0) {
    serviceImports.forEach(serviceName => {
      // serviceName is already in PascalCase from collection above
      template += `from src.services.${toSnakeCase(serviceName)} import ${serviceName}\n`;
    });
    template += '\n';
  }
  
  // SDK imports
  if (sdkImports.size > 0) {
    sdkImports.forEach(sdk => {
      template += `import ${sdk}\n`;
    });
    template += '\n';
  }
  
  // Handler function import - file name camelCase, import name camelCase
  if (handlerFunction) {
    // functionName is already in camelCase
    template += `from src.utils.${handlerFunction.functionName} import ${handlerFunction.functionName}\n`;
  }
  
  // External function imports - file name camelCase, import name camelCase
  if (externalFunctionImports.size > 0) {
    externalFunctionImports.forEach(funcName => {
      // funcName is already in camelCase
      template += `from src.utils.${funcName} import ${funcName}\n`;
    });
    template += '\n';
  }
  
  // Router instance
  const tags = endpoint.tags && endpoint.tags.length > 0 ? endpoint.tags : [endpoint.name];
  template += `router = APIRouter(prefix="/api", tags=${JSON.stringify(tags)})\n\n`;
  
  // Endpoint description
  const description = endpoint.description || `${endpoint.method} ${endpoint.path}`;
  
  // Route handler
  const method = getHttpMethod(endpoint.method);
  const routePath = endpoint.path;
  
  // Sanitize endpoint name for function name
  const functionName = endpoint.name.replace(/[^a-zA-Z0-9]/g, '_').toLowerCase();
  
  template += `@router.${method}("${routePath}")\n`;
  template += `async def ${functionName}(request: Request):\n`;
  template += `    """${description}"""\n`;
  template += `    try:\n`;
  
  // Middleware execution (if any)
  // Note: Auth middleware should use Depends(get_current_user) as a parameter, not called here
  // Class-based middlewares (like RedisMiddleware) should be added to app in main.py, not called here
  // Only function-based middlewares that need to be called directly should be here
  if (middlewareImports.size > 0) {
    Array.from(middlewareImports).forEach((middlewareId) => {
      const middlewareName = middlewareId.toLowerCase();
      // Skip auth middleware - it should be used with Depends() as a parameter
      if (!middlewareName.includes('auth')) {
        // Only call function-based middlewares, not class-based ones
        template += `        # TODO: Apply ${middlewareId} middleware (check if it's a function or class)\n`;
        template += `        # If function: await ${middlewareId}(request)\n`;
        template += `        # If class: Add to app in main.py using app.add_middleware()\n`;
      }
    });
  }
  
  // Use implementation steps if available
  let hasReturnStatement = false;
  if (endpoint.implementationSteps && endpoint.implementationSteps.length > 0) {
    endpoint.implementationSteps.forEach(step => {
      const stepLower = step.toLowerCase().trim();
      
      // Check if step is already valid code
      if (step.trim().endsWith(':') || step.trim().endsWith(')')) {
        template += `        ${step}\n`;
        if (step.trim().startsWith('return')) {
          hasReturnStatement = true;
        }
      } else if (stepLower.startsWith('return')) {
        // Handle return statements
        const returnValue = stepLower.replace('return', '').trim();
        if (returnValue) {
          template += `        return ${returnValue}\n`;
        } else {
          template += `        return {"status": "success"}\n`;
        }
        hasReturnStatement = true;
      } else if (stepLower.includes('return')) {
        // Step mentions return but isn't a return statement
        template += `        # ${step}\n`;
        const returnMatch = stepLower.match(/return\s+(.+)/);
        if (returnMatch && !hasReturnStatement) {
          template += `        return ${returnMatch[1]}\n`;
          hasReturnStatement = true;
        }
      } else if (stepLower.includes('validate') || 
                 stepLower.includes('check') ||
                 stepLower.includes('verify')) {
        // Validation steps
        template += `        # TODO: ${step}\n`;
      } else if (stepLower.includes('delete') ||
                 stepLower.includes('remove')) {
        // Delete operations
        template += `        # TODO: ${step}\n`;
        if (!hasReturnStatement && method === 'delete') {
          template += `        return JSONResponse(status_code=204)\n`;
          hasReturnStatement = true;
        }
      } else {
        // Generic step
        template += `        # ${step}\n`;
      }
    });
  }
  
  // Handler function execution
  if (handlerFunction && !hasReturnStatement) {
    // Build parameters from handler function
    const handlerParams: string[] = [];
    
    if (handlerFunction.inputParameters && handlerFunction.inputParameters.length > 0) {
      handlerFunction.inputParameters.forEach(param => {
        const paramName = param.parameterName;
        
        // Check if it's a path parameter (from consolidated inputs)
        const pathParam = endpoint.inputs?.path?.find(p => p.name === paramName || p.name === paramName.toLowerCase());
        if (pathParam) {
          handlerParams.push(`request.path_params.get("${pathParam.name}")`);
        } else {
          // Check if it's a query parameter (from consolidated inputs)
          const queryParam = endpoint.inputs?.query?.find(q => q.name === paramName || q.name === paramName.toLowerCase());
          if (queryParam) {
            handlerParams.push(`request.query_params.get("${queryParam.name}")`);
          } else {
            // Default to body (would need to parse JSON)
            handlerParams.push(`request.json().get("${paramName}")`);
          }
        }
      });
    }
    
    const paramsString = handlerParams.join(', ');
    template += `        result = await ${handlerFunction.functionName}(${paramsString})\n`;
    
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
      template += `        return JSONResponse(status_code=204)\n`;
    } else {
      template += `        return {"status": "success", "data": result}\n`;
    }
    hasReturnStatement = true;
  } else if (!hasReturnStatement) {
    // Default implementation
    template += `        # TODO: Implement handler logic\n`;
    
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
      template += `        return JSONResponse(status_code=204)\n`;
    } else {
      template += `        return {"status": "success", "message": "Success"}\n`;
    }
  }
  
  template += `    except Exception as e:\n`;
  template += `        return JSONResponse(status_code=500, content={"status": "error", "message": str(e)})\n`;
  
  return template;
};

