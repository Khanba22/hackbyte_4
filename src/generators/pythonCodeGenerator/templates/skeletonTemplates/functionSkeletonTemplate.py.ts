import { FunctionInterface } from "@/interfaces/entities/entity_blueprints/FunctionInterface";
import { BackendState } from "@/interfaces/codeeditingservice/ConfigInterfaces";
import { toPascalCase } from "@/generators/pythonCodeGenerator/utils/normalise";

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
const formatParameters = (params: any[]): string => {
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
    return mapToPythonType(func.returnType);
  }
  return mapToPythonType(func.output?.parameterType || 'any');
};

export const getFunctionSkeletonTemplate = (func: FunctionInterface, backendState?: BackendState): string => {
  // Collect all imports
  const modelImports: Set<string> = new Set();
  const serviceImports: Set<string> = new Set();
  const sdkImports: Set<string> = new Set();
  const externalFunctionImports: Set<string> = new Set();
  const packageImports: Set<string> = new Set();
  
  // Collect from dependencies.packages
  if (func.dependencies?.packages && func.dependencies.packages.length > 0) {
    func.dependencies.packages.forEach(pkg => {
      packageImports.add(pkg);
    });
  }
  
  // Collect SDKs
  if (func.sdkUsed && func.sdkUsed.length > 0) {
    func.sdkUsed.forEach(sdk => {
      sdkImports.add(sdk);
    });
  }
  
  // Collect models
  if (func.modelsRequired && func.modelsRequired.length > 0) {
    func.modelsRequired.forEach(model => {
      modelImports.add(model);
    });
  }
  
  // Also check dependencies.models
  if (func.dependencies?.models && func.dependencies.models.length > 0) {
    func.dependencies.models.forEach(model => {
      modelImports.add(model);
    });
  }
  
  // Collect services
  if (func.servicesNeeded && func.servicesNeeded.length > 0) {
    func.servicesNeeded.forEach(serviceName => {
      serviceImports.add(serviceName);
    });
  }
  
  // Also check dependencies.services
  if (func.dependencies?.services && func.dependencies.services.length > 0) {
    func.dependencies.services.forEach(serviceId => {
      serviceImports.add(serviceId);
    });
  }
  
  // Collect external functions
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
  
  // Generate imports
  let template = '';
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
      template += `from src.services.${serviceName.toLowerCase()} import ${serviceName}\n`;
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
  
  // External function imports
  if (externalFunctionImports.size > 0) {
    externalFunctionImports.forEach(funcName => {
      template += `from src.utils.${funcName.toLowerCase()} import ${funcName}\n`;
    });
    template += '\n';
  }
  
  // Function description
  if (func.description) {
    template += `"""${func.description}`;
    if (func.attachmentTypes && func.attachmentTypes.length > 0) {
      template += `\nCan be attached to: ${func.attachmentTypes.join(', ')}`;
    }
    template += `"""\n\n`;
  }
  
  // Function signature
  const params = formatParameters(func.inputParameters || []);
  const returnType = getReturnType(func);
  const asyncKeyword = func.isAsync ? 'async ' : '';
  
  template += `${asyncKeyword}def ${func.functionName}(${params}) -> ${returnType}:\n`;
  
  if (func.description) {
    template += `    """${func.description}"""\n`;
  }
  
  // Use implementation steps intelligently
  let hasReturnStatement = false;
  if (func.implementationSteps && func.implementationSteps.length > 0) {
    func.implementationSteps.forEach(step => {
      const stepLower = step.toLowerCase().trim();
      
      // Check if step is already valid Python code
      if (step.trim().endsWith(':') || step.trim().endsWith(')')) {
        template += `    ${step}\n`;
        if (step.trim().startsWith('return')) {
          hasReturnStatement = true;
        }
      } else if (stepLower.startsWith('return')) {
        // Handle return statements
        const returnValue = stepLower.replace('return', '').trim();
        if (returnValue) {
          template += `    return ${returnValue}\n`;
        } else {
          template += `    return None\n`;
        }
        hasReturnStatement = true;
      } else if (stepLower.includes('return')) {
        // Step mentions return but isn't a return statement
        template += `    # ${step}\n`;
        const returnMatch = stepLower.match(/return\s+(.+)/);
        if (returnMatch && !hasReturnStatement) {
          template += `    return ${returnMatch[1]}\n`;
          hasReturnStatement = true;
        }
      } else if (stepLower.startsWith('validate') || 
                 stepLower.startsWith('check') ||
                 stepLower.startsWith('verify') ||
                 stepLower.startsWith('ensure')) {
        // Validation/checking steps
        template += `    # TODO: ${step}\n`;
      } else if (stepLower.includes('create') ||
                 stepLower.includes('update') ||
                 stepLower.includes('delete') ||
                 stepLower.includes('save') ||
                 stepLower.includes('fetch') ||
                 stepLower.includes('get') ||
                 stepLower.includes('find') ||
                 stepLower.includes('process') ||
                 stepLower.includes('calculate')) {
        // Operations - add as TODO comment
        template += `    # TODO: ${step}\n`;
      } else {
        // Generic step - add as comment
        template += `    # ${step}\n`;
      }
    });
    
    // Add return statement if not already present
    if (!hasReturnStatement) {
      template += `    # TODO: Return appropriate value\n`;
      template += `    pass\n`;
    }
  } else {
    // No implementation steps
    template += `    # TODO: Implement ${func.functionName}\n`;
    template += `    pass\n`;
  }
  
  return template;
};

