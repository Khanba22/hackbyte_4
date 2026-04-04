import { ServiceInterface, ServiceDataMember } from "@/interfaces/entities/entity_blueprints/ServiceInterface";
import { ParameterType } from "@/interfaces/entities/entity_blueprints/FunctionInterface";
import { BackendState } from "@/interfaces/codeeditingservice/ConfigInterfaces";
import { sanitizeServiceName } from "@/utils/sanitizeServiceName";
import { sanitizeModelName } from "@/generators/coreGenerator/utils/sanitizeNames";


/**
 * Maps ParameterType to TypeScript type
 */
const mapParameterType = (type: ParameterType | string): string => {
  const typeStr = String(type).toLowerCase();
  switch (typeStr) {
    case 'string': return 'string';
    case 'number': return 'number';
    case 'boolean': return 'boolean';
    case 'array': return 'unknown[]';
    case 'object': return 'Record<string, unknown>';
    case 'date': case 'datetime': case 'timestamp': return 'Date | string';
    case 'time': case 'file': return 'string';
    case 'any': return 'any';
    case 'unknown': return 'unknown';
    default: return String(type);
  }
};

/**
 * Formats function parameters with TypeScript types
 */
const formatParameters = (params: Array<{ parameterName: string; parameterType: ParameterType | string; required?: boolean }>): string => {
  if (!params || params.length === 0) return '';
  return params
    .map(p => `${p.parameterName}${p.required ? '' : '?'}: ${mapParameterType(p.parameterType)}`)
    .join(', ');
};

/**
 * Gets return type for a function
 */
const getReturnType = (func: { returnType?: string; output?: { parameterType?: ParameterType | string }; isAsync?: boolean }): string => {
  if (func.returnType) return func.returnType;
  const baseType = mapParameterType(func.output?.parameterType || 'any');
  return func.isAsync ? `Promise<${baseType}>` : baseType;
};

/**
 * Gets default return value
 */
const getDefaultReturn = (func: { output?: { parameterType?: ParameterType | string } }): string => {
  const type = String(func.output?.parameterType || 'any').toLowerCase();
  switch (type) {
    case 'string': return "''";
    case 'number': return '0';
    case 'boolean': return 'false';
    case 'array': return '[]';
    case 'object': return '{}';
    default: return 'null';
  }
};

export const getServiceSkeletonTemplate = (service: ServiceInterface, backendState?: BackendState): string => {
  const modelImports: Set<string> = new Set();
  const serviceImports: Set<string> = new Set();
  const sdkImports: Set<string> = new Set();
  const externalFunctionImports: Set<string> = new Set();
  
  // Collect imports from service-level dependencies
  if (service.dependencies?.models && service.dependencies.models.length > 0) {
    service.dependencies.models.forEach(model => {
      // Use sanitizeModelName to format consistently with interface file names
      modelImports.add(sanitizeModelName(model));
    });
  }
  
  if (service.dependencies?.services && service.dependencies.services.length > 0) {
    service.dependencies.services.forEach(serviceId => {
      // Look up the service by ID in backendState to get its serviceName
      if (backendState?.services) {
        const foundService = backendState.services.find(s => s.id === serviceId);
        if (foundService) {
          // Use sanitizeServiceName to format consistently with file names
          serviceImports.add(sanitizeServiceName(foundService.serviceName));
        } else {
          // If not found, sanitize the serviceId
          serviceImports.add(sanitizeServiceName(serviceId));
        }
      } else {
        // No backendState, sanitize the serviceId
        serviceImports.add(sanitizeServiceName(serviceId));
      }
    });
  }

  // Collect imports from serviceFunctions
  if (service.serviceFunctions && service.serviceFunctions.length > 0) {
    service.serviceFunctions.forEach(func => {
      // Collect models from modelsRequired
      if (func.modelsRequired && func.modelsRequired.length > 0) {
        func.modelsRequired.forEach(model => {
          // Use sanitizeModelName to format consistently with interface file names
          modelImports.add(sanitizeModelName(model));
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
          // Use sanitizeServiceName to format consistently with file names
          serviceImports.add(sanitizeServiceName(serviceName));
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

  // Generate import statements
  const importStatements: string[] = [];

  // Model imports - use sanitized model names for consistency with interface file names
  if (modelImports.size > 0) {
    modelImports.forEach(model => {
      // model name is already sanitized when added to the set
      importStatements.push(`import { ${model}Interface } from '@/src/interfaces/${model}.interface';`);
    });
  }
  
  // Service imports - use sanitized service names for consistency with file names
  if (serviceImports.size > 0) {
    serviceImports.forEach(serviceName => {
      // serviceName is already sanitized when added to the set
      importStatements.push(`import { ${serviceName} } from '@/src/services/${serviceName}';`);
    });
  }
  
  // SDK imports - use SDK names exactly as provided
  if (sdkImports.size > 0) {
    sdkImports.forEach(sdk => {
      // For scoped packages, extract a simple name for the import alias
      if (sdk.includes('/')) {
        const sdkName = sdk.split('/').pop() || 'sdk';
        importStatements.push(`import * as ${sdkName} from '${sdk}';`);
      } else {
        importStatements.push(`import ${sdk} from '${sdk}';`);
      }
    });
  }
  
  // External function imports - use function names exactly as provided
  if (externalFunctionImports.size > 0) {
    externalFunctionImports.forEach(funcName => {
      importStatements.push(`import { ${funcName} } from '@/src/utils/${funcName}';`);
    });
  }

  // Use sanitizeServiceName to format class name consistently with file names
  const className = sanitizeServiceName(service.serviceName);

  let template = importStatements.length > 0 ? importStatements.join('\n') + '\n\n' : '';
  
  // Service description
  if (service.description) {
    template += `/**\n * ${service.description}\n */\n`;
  }
  
  // Start class definition
  const classModifier = service.accessModifier || 'export';
  const extendsClause = service.extends ? ` extends ${service.extends}` : '';
  const implementsClause = service.implements && service.implements.length > 0 
    ? ` implements ${service.implements.join(', ')}` 
    : '';
  
  template += `${classModifier} class ${className}${extendsClause}${implementsClause} {\n`;
  
  // Data members
  if (service.dataMembers && Object.keys(service.dataMembers).length > 0) {
    Object.entries(service.dataMembers).forEach(([key, value]) => {
      const type = typeof value === 'string' ? value : (value as ServiceDataMember).type || 'unknown';
      const accessModifier = typeof value === 'object' && (value as ServiceDataMember).accessModifier || 'private';
      const readonly = typeof value === 'object' && (value as ServiceDataMember).readonly ? 'readonly ' : '';
      template += `  ${accessModifier} ${readonly}${key}: ${type};\n`;
    });
    template += '\n';
  }

  // Constructor if there are data members or initialization code
  if ((service.dataMembers && Object.keys(service.dataMembers).length > 0) || service.initialization) {
    template += `  constructor() {\n`;
    if (service.initialization) {
      template += `    ${service.initialization}\n`;
    }
    // Initialize data members with default values if provided
    if (service.dataMembers) {
      Object.entries(service.dataMembers).forEach(([key, value]) => {
        if (typeof value === 'object' && (value as ServiceDataMember).defaultValue !== undefined) {
          const defaultValue = JSON.stringify((value as ServiceDataMember).defaultValue);
          template += `    this.${key} = ${defaultValue};\n`;
        }
      });
    }
    template += `  }\n\n`;
  }

  // Service functions as class methods
  if (service.serviceFunctions && service.serviceFunctions.length > 0) {
    service.serviceFunctions.forEach(func => {
      const params = formatParameters(func.inputParameters || []);
      const returnType = getReturnType(func);
      const asyncKeyword = func.isAsync ? 'async ' : '';
      const defaultReturn = getDefaultReturn(func);
      
      // Method definition
      template += `  ${asyncKeyword}${func.functionName}(${params}): ${returnType} {\n`;
      
      if (func.description) {
        template += `    // ${func.description}\n`;
      }
      
      // Use implementation steps if available
      if (func.implementationSteps && func.implementationSteps.length > 0) {
        func.implementationSteps.forEach(step => {
          template += `    // ${step}\n`;
        });
      }
      template += `    // @AI-TODO: Implement ${func.functionName}\n`;
      template += `    throw new Error('Method not implemented.');\n`;
      
      template += `  }\n\n`;
    });
  } else {
    template += `  // No functions defined for this service\n`;
  }

  // Close class
  template += `}\n`;

  // Export the class if not already exported
  if (service.accessModifier && service.accessModifier !== 'public') {
    template += `\nexport default ${className};\n`;
  } else if (!service.accessModifier) {
    template += `\nexport default ${className};\n`;
  }

  return template;
};
