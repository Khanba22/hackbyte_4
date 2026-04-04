import { FunctionInterface } from "@/interfaces/entities/entity_blueprints/FunctionInterface";
import { ParameterType } from "@/interfaces/entities/entity_blueprints/FunctionInterface";
import { BackendState } from "@/interfaces/codeeditingservice/ConfigInterfaces";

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
const formatParameters = (params: any[]): string => {
  if (!params || params.length === 0) return '';
  return params
    .map(p => `${p.parameterName}${p.required ? '' : '?'}: ${mapParameterType(p.parameterType)}`)
    .join(', ');
};

/**
 * Gets return type for a function
 */
const getReturnType = (func: FunctionInterface): string => {
  if (func.returnType) return func.returnType;
  const baseType = mapParameterType(func.output?.parameterType || 'any');
  return func.isAsync ? `Promise<${baseType}>` : baseType;
};

/**
 * Gets default return value
 */
const getDefaultReturn = (func: FunctionInterface): string => {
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
  
  /**
   * Sanitizes identifier names to be valid JavaScript identifiers
   */
  const sanitizeIdentifier = (name: string): string => {
    if (!name || name.trim().length === 0) {
      return 'item';
    }
    
    const parts = name
      .replace(/[^a-zA-Z0-9_$]/g, '_')
      .split('_')
      .filter(part => part.length > 0);
    
    if (parts.length === 0) {
      return 'item';
    }
    
    const camelCase = parts[0].toLowerCase() + 
      parts.slice(1).map(part => 
        part.charAt(0).toUpperCase() + part.slice(1).toLowerCase()
      ).join('');
    
    return /^[0-9]/.test(camelCase) ? '_' + camelCase : camelCase || 'item';
  };

  // Generate import statements
  let template = '';
  const importStatements: string[] = [];
  
  // Model imports - models are in interfaces folder with .interface.ts extension
  if (modelImports.size > 0) {
    modelImports.forEach(model => {
      // Models are stored as PascalCase in interfaces folder
      const modelName = model.charAt(0).toUpperCase() + model.slice(1).replace(/[^a-zA-Z0-9]/g, '');
      const sanitizedModel = sanitizeIdentifier(model);
      importStatements.push(`import { ${modelName}Interface } from '@/interfaces/${modelName}.interface';`);
    });
  }
  
  // Service imports - services use PascalCase filenames
  if (serviceImports.size > 0) {
    serviceImports.forEach(serviceName => {
      // Convert service name to PascalCase to match actual filename
      const serviceFileName = serviceName
        .split(/[-_]/)
        .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
        .join('');
      const sanitizedService = sanitizeIdentifier(serviceName);
      importStatements.push(`import { ${sanitizedService} } from '@/services/${serviceFileName}';`);
    });
  }
  
  // Package imports
  if (packageImports.size > 0) {
    packageImports.forEach(pkg => {
      const sanitizedPkg = sanitizeIdentifier(pkg);
      importStatements.push(`import ${sanitizedPkg} from '${pkg}';`);
    });
  }
  
  // SDK imports
  if (sdkImports.size > 0) {
    sdkImports.forEach(sdk => {
      // Handle scoped packages
      if (sdk.includes('/')) {
        const sdkName = sdk.split('/').pop()?.replace('@', '').replace(/-/g, '_') || 'sdk';
        importStatements.push(`import * as ${sdkName} from '${sdk}';`);
      } else {
        const sanitizedSdk = sanitizeIdentifier(sdk);
        importStatements.push(`import ${sanitizedSdk} from '${sdk}';`);
      }
    });
  }
  
  // External function imports - functions use exact functionName as filename
  if (externalFunctionImports.size > 0) {
    externalFunctionImports.forEach(funcName => {
      const sanitizedFunc = sanitizeIdentifier(funcName);
      // Use the exact functionName for the file path (it's already camelCase)
      importStatements.push(`import { ${sanitizedFunc} } from '@/utils/${funcName}';`);
    });
  }
  
  if (importStatements.length > 0) {
    template += importStatements.join('\n') + '\n\n';
  }
  
  // Function description
  if (func.description) {
    template += `/**\n * ${func.description}\n`;
    if (func.attachmentTypes && func.attachmentTypes.length > 0) {
      template += ` * Can be attached to: ${func.attachmentTypes.join(', ')}\n`;
    }
    template += ` */\n`;
  }
  
  // Function signature
  const params = formatParameters(func.inputParameters || []);
  const returnType = getReturnType(func);
  const asyncKeyword = func.isAsync ? 'async ' : '';
  const defaultReturn = getDefaultReturn(func);
  
  // Fix async syntax: async should be before the arrow function, not in export
  template += `export const ${func.functionName} = ${asyncKeyword}(${params}): ${returnType} => {\n`;
  
  // Use implementation steps intelligently
  let hasReturnStatement = false;
  if (func.implementationSteps && func.implementationSteps.length > 0) {
    func.implementationSteps.forEach(step => {
      const stepLower = step.toLowerCase().trim();
      
      // Check if step is already valid code
      if (step.trim().endsWith(';') || step.trim().endsWith('}')) {
        template += `  ${step}\n`;
        if (step.trim().startsWith('return')) {
          hasReturnStatement = true;
        }
      } else if (stepLower.startsWith('return')) {
        // Handle return statements
        const returnValue = stepLower.replace('return', '').trim();
        if (returnValue) {
          template += `  return ${returnValue};\n`;
        } else {
          template += `  return ${defaultReturn};\n`;
        }
        hasReturnStatement = true;
      } else if (stepLower.includes('return')) {
        // Step mentions return but isn't a return statement
        template += `  // ${step}\n`;
        const returnMatch = stepLower.match(/return\s+(.+)/);
        if (returnMatch && !hasReturnStatement) {
          template += `  return ${returnMatch[1]};\n`;
          hasReturnStatement = true;
        }
      } else if (stepLower.startsWith('validate') || 
                 stepLower.startsWith('check') ||
                 stepLower.startsWith('verify') ||
                 stepLower.startsWith('ensure')) {
        // Validation/checking steps
        template += `  // TODO: ${step}\n`;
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
        template += `  // TODO: ${step}\n`;
      } else {
        // Generic step - add as comment
        template += `  // ${step}\n`;
      }
    });
    
    // Add return statement if not already present
    if (!hasReturnStatement) {
      if (func.isAsync) {
        template += `  return Promise.resolve(${defaultReturn});\n`;
      } else {
        template += `  return ${defaultReturn};\n`;
      }
    }
  } else {
    // No implementation steps
    template += `  // TODO: Implement ${func.functionName}\n`;
    if (func.isAsync) {
      template += `  return Promise.resolve(${defaultReturn});\n`;
    } else {
      template += `  return ${defaultReturn};\n`;
    }
  }
  
  template += `};\n`;
  
  return template;
};

