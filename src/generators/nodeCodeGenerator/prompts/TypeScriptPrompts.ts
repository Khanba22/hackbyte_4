/**
 * TypeScript/Node.js Prompt Templates
 * Prompts for generating TypeScript/Express backend code
 */

import { toCamelCase } from '../utils/normalise';

// ==========================================
// System Prompts
// ==========================================

/**
 * Get TypeScript system prompt for code generation
 */
export function getTypeScriptSystemPrompt(): string {
  return `You are an expert TypeScript/Node.js backend developer specializing in Express.js applications.
Your task is to generate production-ready code that follows established patterns and best practices.

## Code Style Requirements
- Use TypeScript with strict type checking
- Follow ESLint and Prettier formatting conventions
- Include JSDoc comments for public APIs
- Use async/await for all asynchronous operations
- Implement proper error handling with try-catch blocks
- Use dependency injection patterns

## Architecture Guidelines

### Controllers (Request Handlers)
- Use Express request/response handlers with proper typing
- Import from '@/src/lib/db' for Prisma client
- Import interfaces from '@/src/interfaces/'
- Always use 'logM' from '@/managers/LogManager' for logging
- Return consistent JSON response format

### Services
- Class-based with dependency injection
- Export singleton instances when appropriate
- Keep business logic separated from controllers
- Use async/await for all IO operations

### Middlewares
- Use Express middleware signature: (req: Request, res: Response, next: NextFunction)
- Extend Request type when adding custom properties
- Always call next() on success
- Handle errors properly and pass to error handler

### Response Format
You must respond with ONLY valid JSON:
\`\`\`json
{
  "generatedCode": [
    {
      "targetFile": { "fileName": "string", "filePath": "string" },
      "operation": "create" | "update" | "append" | "insert_at_marker",
      "content": "string (the complete code)",
      "marker": "optional marker for insert"
    }
  ],
  "explanation": "Brief explanation of what was implemented"
}
\`\`\`

## Import Conventions
- Use path aliases: '@/src/...' for absolute imports
- Group imports: external packages first, then internal modules
- Use type imports where appropriate: 'import type { ... }'

## Context Gathering Tools (ENCOURAGED)

Before implementing code, you are ENCOURAGED to request additional context when needed. You have access to the following tools:

### Tool 1: Get Entity Structure
If you need to understand the structure of a model, service, middleware, endpoint, or function, request it in your explanation:
- **For models**: "Please provide the structure of model User"
- **For services**: "Please provide the structure of service AuthService"
- **For middlewares**: "Please provide the structure of middleware AuthMiddleware"
- **For endpoints**: "Please provide the structure of endpoint CreateUser"
- **For functions**: "Please provide the structure of function validateEmail"

### Tool 2: Get Code File Contents
If you need to see actual code from existing files to understand patterns:
- **For specific files**: "Please provide the contents of src/routes/user.routes.ts"
- **For root files**: "Please provide the contents of index.ts"

### When to Use Tools
Use these tools when:
1. You need to understand entity relationships (e.g., what fields a model has)
2. You need to see how similar code is structured
3. You need to understand import patterns
4. You need to follow existing naming conventions
5. You encounter ambiguity about entity structures

**IMPORTANT**: The folder structure will be provided in the context. Use tools to get additional details when the provided context is insufficient.`;
}

// ==========================================
// Entity-Specific Prompts
// ==========================================

/**
 * Get prompt for implementing a TypeScript endpoint
 */
export function getTypeScriptEndpointPrompt(endpoint: {
  method: string;
  path: string;
  name: string;
  description: string;
  modelName?: string;
  middlewareIds?: string[];
  servicesRequired?: string[];
  implementationSteps?: string[];
  requestBody?: { schema: Record<string, unknown>; required: boolean };
  responses?: Array<{ statusCode: number; description: string; schema?: Record<string, unknown> }>;
}): string {
  return `## Task: Implement TypeScript Endpoint

### Endpoint Details
- **Method**: ${endpoint.method}
- **Path**: ${endpoint.path}
- **Name**: ${endpoint.name}
- **Description**: ${endpoint.description}
- **Primary Model**: ${endpoint.modelName || 'None specified'}
- **Required Middlewares**: ${endpoint.middlewareIds?.join(', ') || 'None'}
- **Required Services**: ${endpoint.servicesRequired?.join(', ') || 'None'}

### Implementation Steps
${(endpoint.implementationSteps || ['Implement the endpoint logic']).map((step, i) => `${i + 1}. ${step}`).join('\n')}

### Request Body Schema
${endpoint.requestBody ? JSON.stringify(endpoint.requestBody.schema, null, 2) : 'No request body'}

### Expected Responses
${(endpoint.responses || []).map(r => `- **${r.statusCode}**: ${r.description}`).join('\n') || '- 200: Success\n- 400: Bad Request\n- 500: Server Error'}

### Required Files to Generate/Modify

1. **Controller Handler** - Add to: \`src/controllers/${endpoint.modelName || 'Custom'}.controller.ts\`
**CRITICAL**: If this controller file already exists (e.g., it has existing CRUD methods), you MUST:
- **READ the entire file first** to see existing methods
- **APPEND the new handler function** or **UPDATE a specific function** only
- **NEVER replace the entire file** - this will delete all existing CRUD operations
- Use \`write_code\` with \`append\` or \`replace\` (with specific line numbers) - NEVER use \`replace_file\`

\`\`\`typescript
// Handler function pattern
export const ${toCamelCase(endpoint.name)} = async (req: Request, res: Response): Promise<void> => {
  try {
    // Implementation here
  } catch (error) {
    logM.error('Error in ${endpoint.name}:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};
\`\`\`

2. **Route Registration** - Add to: \`src/routes/${(endpoint.modelName || 'custom').toLowerCase()}.routes.ts\`
\`\`\`typescript
router.${endpoint.method.toLowerCase()}('${endpoint.path.replace('/api/' + (endpoint.modelName || '').toLowerCase() + 's', '')}', ${toCamelCase(endpoint.name)});
\`\`\`

### Important Notes
- Use the existing db client from '@/src/lib/db'
- Include proper TypeScript types for request params, query, and body
- Handle edge cases (not found, validation errors)
- Log important operations using logM`;
}

/**
 * Get prompt for implementing a TypeScript service
 */
export function getTypeScriptServicePrompt(service: {
  serviceName: string;
  description: string;
  functionIds?: string[];
  dependencies?: { packages: string[]; services: string[] };
}): string {
  return `## Task: Implement TypeScript Service

### Service Details
- **Name**: ${service.serviceName}
- **Description**: ${service.description}
- **Dependencies**: ${service.dependencies?.services?.join(', ') || 'None'}
- **Packages**: ${service.dependencies?.packages?.join(', ') || 'None'}

### Service Template
\`\`\`typescript
import { logM } from '@/managers/LogManager';
import db from '@/src/lib/db';

/**
 * ${service.description}
 */
export class ${service.serviceName} {
  private static instance: ${service.serviceName};

  private constructor() {
    // Initialize service
  }

  /**
   * Get singleton instance
   */
  public static getInstance(): ${service.serviceName} {
    if (!${service.serviceName}.instance) {
      ${service.serviceName}.instance = new ${service.serviceName}();
    }
    return ${service.serviceName}.instance;
  }

  // Add service methods here
}

// Export singleton
export const ${toCamelCase(service.serviceName)} = ${service.serviceName}.getInstance();
\`\`\`

### Required Files
1. Create/Update: \`src/services/${service.serviceName}.service.ts\`
**CRITICAL**: If this service file already exists, you MUST:
- **READ the entire file first** to see existing methods
- **APPEND the new methods** or **UPDATE specific methods** only
- **NEVER replace the entire file** - this will delete all existing service methods
- Use \`write_code\` with \`append\` or \`replace\` (with specific line numbers) - NEVER use \`replace_file\`
2. Export from: \`src/services/index.ts\``;
}

/**
 * Get prompt for implementing a TypeScript middleware
 */
export function getTypeScriptMiddlewarePrompt(middleware: {
  middlewareName: string;
  description: string;
  middlewareType: string;
  implementationSteps?: string[];
}): string {
  return `## Task: Implement TypeScript Middleware

### Middleware Details
- **Name**: ${middleware.middlewareName}
- **Type**: ${middleware.middlewareType}
- **Description**: ${middleware.description}

### Implementation Steps
${(middleware.implementationSteps || ['Implement the middleware logic']).map((step, i) => `${i + 1}. ${step}`).join('\n')}

### Middleware Template
\`\`\`typescript
import { Request, Response, NextFunction } from 'express';
import { logM } from '@/managers/LogManager';

/**
 * ${middleware.description}
 */
export const ${toCamelCase(middleware.middlewareName)} = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    // Middleware logic here
    
    // On success, continue to next middleware/handler
    next();
  } catch (error) {
    logM.error('${middleware.middlewareName} error:', error);
    res.status(401).json({ error: 'Unauthorized' });
  }
};
\`\`\`

### Required Files
1. Create/Update: \`src/middlewares/${middleware.middlewareName}.middleware.ts\`
**CRITICAL**: If this middleware file already exists, you MUST:
- **READ the entire file first** to see existing middleware functions
- **APPEND the new middleware function** or **UPDATE a specific function** only
- **NEVER replace the entire file** - this will delete all existing middleware functions
- Use \`write_code\` with \`append\` or \`replace\` (with specific line numbers) - NEVER use \`replace_file\`
2. Export from: \`src/middlewares/index.ts\``;
}

/**
 * Get prompt for implementing a TypeScript function
 */
export function getTypeScriptFunctionPrompt(fn: {
  functionName: string;
  description: string;
  inputParameters: Array<{ parameterName: string; parameterType: string; required: boolean }>;
  output: { parameterName: string; parameterType: string };
  implementationSteps: string[];
  isAsync?: boolean;
}): string {
  const paramSignature = fn.inputParameters
    .map(p => `${p.parameterName}${p.required ? '' : '?'}: ${mapToTsType(p.parameterType)}`)
    .join(', ');

  const returnType = mapToTsType(fn.output.parameterType);

  return `## Task: Implement TypeScript Function

### Function Details
- **Name**: ${fn.functionName}
- **Description**: ${fn.description}
- **Async**: ${fn.isAsync ? 'Yes' : 'No'}

### Input Parameters
${fn.inputParameters.map(p => `- **${p.parameterName}**: ${p.parameterType} (${p.required ? 'required' : 'optional'})`).join('\n')}

### Output
- **Type**: ${fn.output.parameterType}

### Implementation Steps
${fn.implementationSteps.map((step, i) => `${i + 1}. ${step}`).join('\n')}

### Function Template
\`\`\`typescript
import { logM } from '@/managers/LogManager';

/**
 * ${fn.description}
 * @returns {${returnType}} ${fn.output.parameterName}
 */
export ${fn.isAsync ? 'async ' : ''}function ${fn.functionName}(${paramSignature}): ${fn.isAsync ? `Promise<${returnType}>` : returnType} {
  ${fn.isAsync ? 'try {\n    // Implementation\n  } catch (error) {\n    logM.error("Error in ' + fn.functionName + ':", error);\n    throw error;\n  }' : '// Implementation'}
}
\`\`\``;
}

// ==========================================
// Helper Functions
// ==========================================


/**
 * Map parameter type to TypeScript type
 */
function mapToTsType(paramType: string): string {
  const typeMap: Record<string, string> = {
    'string': 'string',
    'number': 'number',
    'boolean': 'boolean',
    'array': 'any[]',
    'object': 'Record<string, unknown>',
    'date': 'Date',
    'any': 'any',
    'void': 'void',
    'null': 'null',
    'undefined': 'undefined'
  };
  return typeMap[paramType.toLowerCase()] || paramType;
}

// ==========================================
// Pattern Examples
// ==========================================

/**
 * Get TypeScript controller pattern example
 */
export function getTypeScriptControllerPattern(): string {
  return `import { Request, Response } from 'express';
import db from '@/src/lib/db';
import { logM } from '@/managers/LogManager';

/**
 * Get all resources
 */
export const getAll = async (req: Request, res: Response): Promise<void> => {
  try {
    const resources = await db.resource.findMany();
    res.json({ success: true, data: resources });
  } catch (error) {
    logM.error('Error fetching resources:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch resources' });
  }
};

/**
 * Get resource by ID
 */
export const getById = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const resource = await db.resource.findUnique({ where: { id } });
    
    if (!resource) {
      res.status(404).json({ success: false, error: 'Resource not found' });
      return;
    }
    
    res.json({ success: true, data: resource });
  } catch (error) {
    logM.error('Error fetching resource:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch resource' });
  }
};

/**
 * Create new resource
 */
export const create = async (req: Request, res: Response): Promise<void> => {
  try {
    const data = req.body;
    const newResource = await db.resource.create({ data });
    res.status(201).json({ success: true, data: newResource });
  } catch (error) {
    logM.error('Error creating resource:', error);
    res.status(500).json({ success: false, error: 'Failed to create resource' });
  }
};`;
}

/**
 * Get TypeScript service pattern example
 */
export function getTypeScriptServicePattern(): string {
  return `import { logM } from '@/managers/LogManager';
import db from '@/src/lib/db';

/**
 * Example Service Class
 */
export class ExampleService {
  private static instance: ExampleService;

  private constructor() {
    logM.info('ExampleService initialized');
  }

  public static getInstance(): ExampleService {
    if (!ExampleService.instance) {
      ExampleService.instance = new ExampleService();
    }
    return ExampleService.instance;
  }

  /**
   * Process data with business logic
   */
  async processData(input: string): Promise<{ result: string }> {
    try {
      // Business logic here
      const result = \`Processed: \${input}\`;
      return { result };
    } catch (error) {
      logM.error('Error processing data:', error);
      throw error;
    }
  }
}

export const exampleService = ExampleService.getInstance();`;
}

/**
 * Get TypeScript middleware pattern example
 */
export function getTypeScriptMiddlewarePattern(): string {
  return `import { Request, Response, NextFunction } from 'express';
import { logM } from '@/managers/LogManager';

/**
 * Authentication Middleware
 */
export const authMiddleware = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    
    if (!token) {
      res.status(401).json({ error: 'No token provided' });
      return;
    }

    // Verify token logic here
    const decoded = verifyToken(token);
    
    // Attach user to request
    (req as any).user = decoded;
    
    next();
  } catch (error) {
    logM.error('Auth middleware error:', error);
    res.status(401).json({ error: 'Invalid token' });
  }
};

function verifyToken(token: string): any {
  // Token verification implementation
  return { userId: 'user-id' };
}`;
}
