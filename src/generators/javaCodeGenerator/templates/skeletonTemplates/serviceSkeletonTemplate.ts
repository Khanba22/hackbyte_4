import { ServiceInterface, ServiceDataMember } from '@/interfaces/entities/entity_blueprints/ServiceInterface';
import { ParameterType } from '@/interfaces/entities/entity_blueprints/FunctionInterface';
import { BackendState } from '@/interfaces/codeeditingservice/ConfigInterfaces';

const mapParameterType = (type: ParameterType | string): string => {
  const typeStr = String(type).toLowerCase();
  switch (typeStr) {
    case 'string': return 'String';
    case 'number': case 'integer': return 'Long';
    case 'float': case 'double': return 'Double';
    case 'boolean': return 'Boolean';
    case 'array': return 'List<Object>';
    case 'object': return 'Map<String, Object>';
    case 'date': case 'datetime': return 'LocalDateTime';
    case 'any': case 'unknown': return 'Object';
    case 'void': return 'void';
    default: return String(type);
  }
};

const getDefaultReturn = (type: string): string => {
  switch (type) {
    case 'String': return '""';
    case 'Long': return '0L';
    case 'Double': return '0.0';
    case 'Boolean': return 'false';
    case 'List<Object>': return 'new ArrayList<>()';
    case 'Map<String, Object>': return 'new HashMap<>()';
    case 'void': return '';
    default: return 'null';
  }
};

/**
 * Generates a Java @Service class skeleton from a ServiceInterface definition.
 */
export const getServiceSkeletonTemplate = (service: ServiceInterface, backendState?: BackendState): string => {
  const className = service.serviceName.charAt(0).toUpperCase() + service.serviceName.slice(1);

  let template = `import org.springframework.stereotype.Service;\n`;
  template += `import lombok.RequiredArgsConstructor;\n`;
  template += `import java.util.*;\n`;
  template += `import java.time.LocalDateTime;\n\n`;

  // Service description
  if (service.description) {
    template += `/**\n * ${service.description}\n * @skeleton true - This service needs implementation\n */\n`;
  }

  template += `@Service\n`;
  template += `@RequiredArgsConstructor\n`;
  template += `public class ${className} {\n\n`;

  // Data members
  if (service.dataMembers && Object.keys(service.dataMembers).length > 0) {
    Object.entries(service.dataMembers).forEach(([key, value]) => {
      const type = typeof value === 'string' ? value : (value as ServiceDataMember).type || 'Object';
      const javaType = mapParameterType(type);
      template += `    private ${javaType} ${key};\n`;
    });
    template += '\n';
  }

  // Service functions as methods
  if (service.serviceFunctions && service.serviceFunctions.length > 0) {
    service.serviceFunctions.forEach(func => {
      const params = func.inputParameters?.map(p => {
        const type = mapParameterType(p.parameterType);
        return `${type} ${p.parameterName}`;
      }).join(', ') || '';

      const returnType = mapParameterType(func.output?.parameterType || 'object');
      const defaultReturn = getDefaultReturn(returnType);

      // Method doc
      if (func.description) {
        template += `    /**\n     * ${func.description}\n     */\n`;
      }
      template += `    public ${returnType} ${func.functionName}(${params}) {\n`;
      template += `        // @AI-TODO: IMPLEMENT_METHOD\n`;

      if (func.implementationSteps && func.implementationSteps.length > 0) {
        func.implementationSteps.forEach(step => {
          template += `        // ${step}\n`;
        });
      }

      if (returnType !== 'void' && defaultReturn) {
        template += `        return ${defaultReturn};\n`;
      }

      template += `    }\n\n`;
    });
  } else {
    template += `    // No functions defined for this service\n`;
  }

  template += `}\n`;
  return template;
};
