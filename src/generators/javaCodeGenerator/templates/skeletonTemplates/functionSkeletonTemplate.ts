import { FunctionInterface, ParameterType } from '@/interfaces/entities/entity_blueprints/FunctionInterface';
import { BackendState } from '@/interfaces/codeeditingservice/ConfigInterfaces';

/**
 * Maps ParameterType to Java type string
 */
const mapParameterType = (type: ParameterType | string): string => {
  const typeStr = String(type).toLowerCase();
  switch (typeStr) {
    case 'string': return 'String';
    case 'number': case 'integer': return 'Long';
    case 'float': case 'double': return 'Double';
    case 'boolean': return 'Boolean';
    case 'array': return 'List<Object>';
    case 'object': return 'Map<String, Object>';
    case 'date': case 'datetime': case 'timestamp': return 'LocalDateTime';
    case 'any': case 'unknown': return 'Object';
    case 'void': return 'void';
    default: return String(type);
  }
};

/**
 * Generates a Java utility function skeleton.
 */
export const getFunctionSkeletonTemplate = (
  functionData: FunctionInterface,
  backendState?: BackendState
): string => {
  const imports: Set<string> = new Set();
  imports.add('import java.util.*;');

  // Check if we need date imports
  if (functionData.inputParameters?.some(p => ['date', 'datetime', 'timestamp'].includes(String(p.parameterType).toLowerCase())) ||
      ['date', 'datetime', 'timestamp'].includes(String(functionData.output?.parameterType).toLowerCase())) {
    imports.add('import java.time.LocalDateTime;');
  }

  // Check if we need List import
  if (functionData.inputParameters?.some(p => String(p.parameterType).toLowerCase() === 'array') ||
      String(functionData.output?.parameterType).toLowerCase() === 'array') {
    imports.add('import java.util.List;');
  }

  let template = Array.from(imports).join('\n') + '\n\n';

  // Class and method doc
  template += `/**\n`;
  if (functionData.description) {
    template += ` * ${functionData.description}\n`;
  } else {
    template += ` * @AI-TODO: Add function description\n`;
  }
  template += ` * @skeleton true - This function needs implementation\n`;
  template += ` */\n`;

  template += `public class ${functionData.functionName.charAt(0).toUpperCase() + functionData.functionName.slice(1)}Utils {\n\n`;

  // Parameters
  const params = functionData.inputParameters?.map(p => {
    const type = mapParameterType(p.parameterType);
    return `${type} ${p.parameterName}`;
  }).join(', ') || '';

  // Return type
  const returnType = mapParameterType(functionData.output?.parameterType || 'object');
  const asyncKeyword = functionData.isAsync ? '/* async */ ' : '';

  template += `    ${asyncKeyword}public static ${returnType} ${functionData.functionName}(${params}) {\n`;
  template += `        // @AI-TODO: IMPLEMENT_FUNCTION\n`;

  // Implementation steps
  if (functionData.implementationSteps && functionData.implementationSteps.length > 0) {
    functionData.implementationSteps.forEach(step => {
      template += `        // ${step}\n`;
    });
  }

  // Default return
  if (returnType !== 'void') {
    template += `        return ${getDefaultReturn(returnType)};\n`;
  }

  template += `    }\n`;
  template += `}\n`;

  return template;
};

function getDefaultReturn(type: string): string {
  switch (type) {
    case 'String': return '""';
    case 'Long': case 'Integer': return '0L';
    case 'Double': case 'Float': return '0.0';
    case 'Boolean': return 'false';
    case 'List<Object>': return 'new ArrayList<>()';
    case 'Map<String, Object>': return 'new HashMap<>()';
    default: return 'null';
  }
}
