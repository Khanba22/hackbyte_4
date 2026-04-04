import { EndPointInterface, HttpMethod } from '@/interfaces/entities/entity_blueprints/EndPointInterface';
import { FunctionInterface } from '@/interfaces/entities/entity_blueprints/FunctionInterface';
import { BackendState } from '@/interfaces/codeeditingservice/ConfigInterfaces';
import { sanitizeServiceName } from '@/utils/sanitizeServiceName';

/**
 * Maps HTTP method to Spring annotation name
 */
const getSpringAnnotation = (method: HttpMethod): string => {
  switch (method.toUpperCase()) {
    case 'GET': return '@GetMapping';
    case 'POST': return '@PostMapping';
    case 'PUT': return '@PutMapping';
    case 'DELETE': return '@DeleteMapping';
    case 'PATCH': return '@PatchMapping';
    default: return '@GetMapping';
  }
};

/**
 * Generates a Java/Spring Boot controller method skeleton for an endpoint.
 */
export const getEndpointSkeletonTemplate = (
  endpoint: EndPointInterface,
  handlerFunction?: FunctionInterface,
  backendState?: BackendState
): string => {
  const serviceImports: Set<string> = new Set();
  const modelImports: Set<string> = new Set();

  // Collect models
  if (endpoint.modelsRequired && endpoint.modelsRequired.length > 0) {
    endpoint.modelsRequired.forEach(model => modelImports.add(model));
  }
  if (endpoint.modelName) {
    modelImports.add(endpoint.modelName);
  }

  // Collect services
  if (endpoint.servicesRequired && endpoint.servicesRequired.length > 0) {
    endpoint.servicesRequired.forEach(s => serviceImports.add(s));
  }

  if (handlerFunction) {
    if (handlerFunction.servicesNeeded && handlerFunction.servicesNeeded.length > 0) {
      handlerFunction.servicesNeeded.forEach(s => serviceImports.add(s));
    }
  }

  // Generate imports
  let template = '';
  template += `import org.springframework.http.ResponseEntity;\n`;
  template += `import org.springframework.web.bind.annotation.*;\n`;
  template += `import lombok.RequiredArgsConstructor;\n`;

  if (serviceImports.size > 0) {
    serviceImports.forEach(serviceId => {
      const sanitized = sanitizeServiceName(serviceId);
      template += `// import ${sanitized};\n`;
    });
  }

  template += '\n';

  // Method JSDoc
  template += `/**\n`;
  if (endpoint.description) {
    template += ` * ${endpoint.description}\n`;
  } else {
    template += ` * @AI-TODO: Add handler description\n`;
  }
  template += ` * ${endpoint.method} ${endpoint.path}\n`;
  template += ` * @skeleton true - This handler needs implementation\n`;
  template += ` */\n`;

  // Spring mapping annotation
  const annotation = getSpringAnnotation(endpoint.method);
  const relativePath = endpoint.path.replace(/^\/api\/[^/]+/, '') || '';
  template += `${annotation}("${relativePath}")\n`;

  // Method signature
  const functionName = endpoint.name.replace(/[^a-zA-Z0-9]/g, '');
  const methodName = functionName.charAt(0).toLowerCase() + functionName.slice(1);

  // Determine response type
  let returnType = 'Object';
  template += `public ResponseEntity<?> ${methodName}(`;

  // Path params
  const pathParams: string[] = [];
  if (endpoint.inputs?.path && endpoint.inputs.path.length > 0) {
    endpoint.inputs.path.forEach(param => {
      pathParams.push(`@PathVariable ${mapJavaType(param.type)} ${param.name}`);
    });
  }

  // Query params
  if (endpoint.inputs?.query && endpoint.inputs.query.length > 0) {
    endpoint.inputs.query.forEach(param => {
      pathParams.push(`@RequestParam(required = false) ${mapJavaType(param.type)} ${param.name}`);
    });
  }

  // Request body (for POST/PUT/PATCH)
  if (['POST', 'PUT', 'PATCH'].includes(endpoint.method.toUpperCase())) {
    pathParams.push(`@RequestBody Object requestBody`);
  }

  template += pathParams.join(', ');
  template += `) {\n`;
  template += `    // @AI-TODO: IMPLEMENT_HANDLER - Complete this handler implementation\n`;
  template += `    try {\n`;

  // Implementation steps
  if (endpoint.implementationSteps && endpoint.implementationSteps.length > 0) {
    endpoint.implementationSteps.forEach(step => {
      template += `        // ${step}\n`;
    });
  } else {
    template += `        // @AI-TODO: Implement handler logic\n`;
  }

  // Default return
  const method = endpoint.method.toUpperCase();
  if (method === 'POST') {
    template += `        return ResponseEntity.status(201).body(java.util.Map.of("message", "Created successfully"));\n`;
  } else if (method === 'DELETE') {
    template += `        return ResponseEntity.noContent().build();\n`;
  } else {
    template += `        return ResponseEntity.ok(java.util.Map.of("message", "Success"));\n`;
  }

  template += `    } catch (Exception e) {\n`;
  template += `        return ResponseEntity.internalServerError().body(java.util.Map.of("error", e.getMessage()));\n`;
  template += `    }\n`;
  template += `}\n`;

  return template;
};

function mapJavaType(type?: string): string {
  if (!type) return 'String';
  switch (type.toLowerCase()) {
    case 'string': return 'String';
    case 'number': case 'integer': return 'Long';
    case 'float': case 'double': return 'Double';
    case 'boolean': return 'Boolean';
    default: return 'String';
  }
}
