import { ServiceInterface } from "@/interfaces/entities/entity_blueprints/ServiceInterface";
import { BackendState } from "@/interfaces/codeeditingservice/ConfigInterfaces";
import { toPascalCase, toSnakeCase } from "@/generators/pythonCodeGenerator/utils/normalise";
import { FunctionInterface, ParametersInterface } from "@/interfaces";

/**
 * Maps TypeScript type to Python type
 */
const mapToPythonType = (type: string): string => {
  const typeStr = String(type).toLowerCase();
  switch (typeStr) {
    case 'string': return 'str';
    case 'number': return 'float | int';
    case 'boolean': return 'bool';
    case 'array': return 'list';
    case 'object': return 'dict';
    case 'date': case 'datetime': case 'timestamp': return 'datetime';
    case 'any': return 'Any';
    case 'unknown': return 'Any';
    default: return 'Any';
  }
};

/**
 * Formats function parameters with Python type hints
 */
const formatParameters = (params: ParametersInterface[]): string => {
  if (!params || params.length === 0) return '';
  return params
    .map(p => {
      const type = mapToPythonType(p.parameterType || 'any');
      const defaultVal = p.defaultValue !== undefined ? ` = ${JSON.stringify(p.defaultValue)}` : '';
      return `${p.parameterName}: ${type}${defaultVal}`;
    })
    .join(', ');
};

/**
 * Gets return type for a function
 */
const getReturnType = (func: FunctionInterface): string => {
  if (func.returnType) {
    // Try to map if it's a basic type
    return mapToPythonType(func.returnType);
  }
  return mapToPythonType(func.output?.parameterType || 'any');
};

export const getServiceSkeletonTemplate = (service: ServiceInterface, backendState?: BackendState): string => {
  let template = '';
  
  // Collect all imports from service and serviceFunctions
  const modelImports: Set<string> = new Set();
  const serviceImports: Set<string> = new Set();
  const sdkImports: Set<string> = new Set();
  const externalFunctionImports: Set<string> = new Set();
  
  // Collect from service-level dependencies
  if (service.dependencies?.models && service.dependencies.models.length > 0) {
    service.dependencies.models.forEach(model => {
      modelImports.add(model);
    });
  }
  
  if (service.dependencies?.services && service.dependencies.services.length > 0) {
    service.dependencies.services.forEach(serviceId => {
      serviceImports.add(serviceId);
    });
  }

  // Collect from serviceFunctions
  if (service.serviceFunctions && service.serviceFunctions.length > 0) {
    service.serviceFunctions.forEach(func => {
      // Collect models from modelsRequired
      if (func.modelsRequired && func.modelsRequired.length > 0) {
        func.modelsRequired.forEach(model => {
          modelImports.add(model);
        });
      }
      
      // Collect SDKs from sdkUsed
      if (func.sdkUsed && func.sdkUsed.length > 0) {
        func.sdkUsed.forEach(sdk => {
          sdkImports.add(sdk);
        });
      }
      
      // Collect services from servicesNeeded
      if (func.servicesNeeded && func.servicesNeeded.length > 0) {
        func.servicesNeeded.forEach(serviceName => {
          serviceImports.add(serviceName);
        });
      }
      
      // Collect external functions from externalFunctionsNeeded
      if (func.externalFunctionsNeeded && func.externalFunctionsNeeded.length > 0) {
        func.externalFunctionsNeeded.forEach(funcIdOrName => {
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
    });
  }
  
  // Generate imports
  template += `from typing import Any, Optional\n`;
  template += `from datetime import datetime\n\n`;
  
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
  
  // SDK imports
  if (sdkImports.size > 0) {
    sdkImports.forEach(sdk => {
      template += `import ${sdk}\n`;
    });
    template += '\n';
  }
  
  // External function imports
  if (externalFunctionImports.size > 0) {
    externalFunctionImports.forEach(funcName => {
      template += `from src.utils.${funcName.toLowerCase()} import ${funcName}\n`;
    });
    template += '\n';
  }
  
  // Class definition
  if (service.description) {
    template += `"""${service.description}"""\n\n`;
  }
  
  template += `class ${service.serviceName}:\n`;
  
  // Data members
  if (service.dataMembers && Object.keys(service.dataMembers).length > 0) {
    template += `    def __init__(self`;
    Object.entries(service.dataMembers).forEach(([key, value]) => {
      const type = typeof value === 'string' ? mapToPythonType(value) : mapToPythonType((value).type || 'any');
      template += `, ${key}: ${type}`;
    });
    template += `):\n`;
    template += `        """Initialize ${service.serviceName}"""\n`;
    Object.keys(service.dataMembers).forEach(key => {
      template += `        self.${key} = ${key}\n`;
    });
    template += '\n';
  } else {
    template += `    def __init__(self):\n`;
    template += `        """Initialize ${service.serviceName}"""\n`;
    template += `        pass\n\n`;
  }

  // Service functions
  if (service.serviceFunctions && service.serviceFunctions.length > 0) {
    service.serviceFunctions.forEach(func => {
      const params = formatParameters(func.inputParameters || []);
      const returnType = getReturnType(func);
      const asyncKeyword = func.isAsync ? 'async ' : '';
      
      template += `    ${asyncKeyword}def ${func.functionName}(self`;
      if (params) {
        template += `, ${params}`;
      }
      template += `) -> ${returnType}:\n`;
      
      if (func.description) {
        template += `        """${func.description}"""\n`;
      }
      
      // Use implementation steps if available
      if (func.implementationSteps && func.implementationSteps.length > 0) {
        func.implementationSteps.forEach(step => {
          template += `        # ${step}\n`;
        });
      }
      template += `        # @AI-TODO: Implement ${func.functionName}\n`;
      template += `        raise NotImplementedError("Method not implemented")\n`;
      
      template += '\n';
    });
  } else {
    template += `    # No functions defined for this service\n`;
  }

  return template;
};

