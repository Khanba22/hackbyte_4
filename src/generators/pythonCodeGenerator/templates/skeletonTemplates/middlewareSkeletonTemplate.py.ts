import { MiddlewareInterface } from "@/interfaces/entities/entity_blueprints/MiddlewareInterface";
import { FunctionInterface } from "@/interfaces/entities/entity_blueprints/FunctionInterface";
import { BackendState } from "@/interfaces/codeeditingservice/ConfigInterfaces";
import { toPascalCaseFromKebabCase, toSnakeCase } from "@/generators/coreGenerator";
import { toPascalCase } from "@/generators/pythonCodeGenerator/utils/normalise";

/**
 * Generates FastAPI middleware class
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
      serviceImports.add(toPascalCaseFromKebabCase(serviceId));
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
        packageImports.add(pkg);
      });
    }
  }

  // Generate imports
  let template = '';
  template += `from starlette.middleware.base import BaseHTTPMiddleware\n`;
  template += `from starlette.requests import Request\n`;
  template += `from starlette.responses import Response, JSONResponse\n`;
  template += `from typing import Callable\n\n`;

  // Model imports - file path lowercase, import name PascalCase
  if (modelImports.size > 0) {
    modelImports.forEach(model => {
      const modelNamePascal = toPascalCase(model);
      template += `from src.models.${model.toLowerCase()} import ${modelNamePascal}\n`;
    });
    template += '\n';
  }

  // Service imports
  if (serviceImports.size > 0) {
    serviceImports.forEach(serviceName => {
      template += `from src.services.${toSnakeCase(serviceName)} import ${serviceName}\n`;
    });
    template += '\n';
  }

  // Package imports
  if (packageImports.size > 0) {
    packageImports.forEach(pkg => {
      template += `import ${pkg}\n`;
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

  // Handler function import
  if (handlerFunction) {
    template += `from src.utils.${handlerFunction.functionName.toLowerCase()} import ${handlerFunction.functionName}\n`;
  }

  // External function imports
  if (externalFunctionImports.size > 0) {
    externalFunctionImports.forEach(funcName => {
      template += `from src.utils.${funcName.toLowerCase()} import ${funcName}\n`;
    });
    template += '\n';
  }

  // Middleware description
  if (middleware.description) {
    template += `"""${middleware.description}\nType: ${middleware.middlewareType}`;
    if (middleware.config && Object.keys(middleware.config).length > 0) {
      template += `\nConfig: ${JSON.stringify(middleware.config)}`;
    }
    template += `"""\n\n`;
  }

  // Middleware class
  template += `class ${middleware.middlewareName}(BaseHTTPMiddleware):\n`;

  // Initialize with config
  if (middleware.config && Object.keys(middleware.config).length > 0) {
    template += `    def __init__(self, app):\n`;
    template += `        super().__init__(app)\n`;
    Object.entries(middleware.config).forEach(([key, value]) => {
      const valueStr = typeof value === 'string' ? `"${value}"` : JSON.stringify(value);
      template += `        self.${key} = ${valueStr}\n`;
    });
    template += '\n';
  } else {
    template += `    def __init__(self, app):\n`;
    template += `        super().__init__(app)\n\n`;
  }

  template += `    async def dispatch(self, request: Request, call_next: Callable) -> Response:\n`;
  template += `        try:\n`;

  // Use implementation steps from middleware
  let hasHandlerCall = false;
  if (middleware.implementationSteps && middleware.implementationSteps.length > 0) {
    middleware.implementationSteps.forEach(step => {
      const stepLower = step.toLowerCase().trim();

      // Check if step is already valid code
      if (step.trim().endsWith(':') || step.trim().endsWith(')')) {
        template += `            ${step}\n`;
      } else if (stepLower.includes('extract') || stepLower.includes('get')) {
        // Extraction steps
        template += `            # TODO: ${step}\n`;
      } else if (stepLower.includes('check') || stepLower.includes('compare') || stepLower.includes('validate')) {
        // Validation/checking steps
        template += `            # TODO: ${step}\n`;
      } else if (stepLower.includes('increment') || stepLower.includes('add') || stepLower.includes('set')) {
        // State modification steps
        template += `            # TODO: ${step}\n`;
      } else if (stepLower.includes('allow') || stepLower.includes('reject')) {
        // Decision steps
        template += `            # TODO: ${step}\n`;
      } else {
        // Generic step
        template += `            # ${step}\n`;
      }
    });
  }

  // Handler function execution
  if (handlerFunction && !hasHandlerCall) {
    const params = handlerFunction.inputParameters?.map(p => {
      // Extract from request based on parameter name
      if (p.parameterName.includes('token') || p.parameterName.includes('auth')) {
        return `request.headers.get("authorization")`;
      }
      if (p.parameterName.includes('ip') || p.parameterName.includes('Ip')) {
        return `request.client.host if request.client else None`;
      }
      if (p.parameterName.includes('user') || p.parameterName.includes('userId')) {
        return `request.state.user.id if hasattr(request.state, 'user') else None`;
      }
      return `request.${p.parameterName}`;
    }).join(', ') || '';

    template += `            result = await ${handlerFunction.functionName}(${params})\n`;
    hasHandlerCall = true;

    // Use handler function implementation steps if middleware doesn't have steps
    if ((!middleware.implementationSteps || middleware.implementationSteps.length === 0) &&
      handlerFunction.implementationSteps && handlerFunction.implementationSteps.length > 0) {
      handlerFunction.implementationSteps.forEach(step => {
        const stepLower = step.toLowerCase().trim();
        if (stepLower.includes('extract') || stepLower.includes('get')) {
          template += `            # TODO: ${step}\n`;
        } else if (stepLower.includes('check') || stepLower.includes('compare')) {
          template += `            # TODO: ${step}\n`;
        } else {
          template += `            # ${step}\n`;
        }
      });
    }
  } else if (!hasHandlerCall) {
    template += `            # TODO: Implement middleware logic\n`;
  }

  // Success response handling
  if (middleware.successResponses && middleware.successResponses.length > 0) {
    template += `            if result is not False and result is not None:\n`;
    template += `                response = await call_next(request)\n`;
    // Add headers if mentioned in implementation steps
    if (middleware.implementationSteps?.some(step => step.toLowerCase().includes('header'))) {
      template += `                # TODO: Add rate limit headers to response\n`;
    }
    template += `                return response\n`;
  }

  // Error response handling
  if (middleware.failedResponses && middleware.failedResponses.length > 0) {
    const failedResponse = middleware.failedResponses[0];
    template += `            return JSONResponse(\n`;
    template += `                status_code=${failedResponse.statusCode},\n`;
    template += `                content={"error": "${failedResponse.message || 'Middleware validation failed'}"}\n`;
    template += `            )\n`;
  } else {
    template += `            response = await call_next(request)\n`;
    template += `            return response\n`;
  }

  template += `        except Exception as e:\n`;
  template += `            return JSONResponse(\n`;
  template += `                status_code=500,\n`;
  template += `                content={"error": str(e)}\n`;
  template += `            )\n`;

  return template;
};

