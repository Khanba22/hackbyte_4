/**
 * PromptFeeder - Abstract base class for language-specific prompt generation
 * Contains common logic shared across all languages, with abstract methods for language-specific conventions
 */

import { EntityCategory, AgentServiceFunctionTaskEntity, AgentBatchMiddlewareEntity, AgentBatchEndpointEntity, AgentBatchFunctionEntity } from '@/interfaces/codeeditingservice/EntityInterfaces';
import { TaskDefinition } from '@/interfaces/codeeditingservice/TaskInterfaces';
import { EntitySummary, TaskContext } from '../context';
import { EntityBase } from '@/interfaces/entities/entity_blueprints/EntityBase';
import { ServiceInterface } from '@/interfaces/entities/entity_blueprints/ServiceInterface';
import { MiddlewareInterface } from '@/interfaces/entities/entity_blueprints/MiddlewareInterface';
import { FunctionInterface } from '@/interfaces/entities/entity_blueprints/FunctionInterface';
import { EndPointInterface } from '@/interfaces/entities/entity_blueprints/EndPointInterface';
import { Runtime } from '@/interfaces/entities/entity_blueprints/MetaDataInterface';

/**
 * Folder structure conventions for a language
 */
export interface FolderConventions {
  services: string;
  controllers: string;
  middlewares: string;
  routes: string;
  models: string;
  utils: string;
  config: string;
  interfaces?: string;
  schemas?: string;
}

/**
 * Naming conventions for a language
 */
export interface NamingConventions {
  fileCase: 'camelCase' | 'snake_case' | 'PascalCase' | 'kebab-case';
  classCase: 'PascalCase';
  functionCase: 'camelCase' | 'snake_case';
  variableCase: 'camelCase' | 'snake_case';
  constantCase: 'UPPER_SNAKE_CASE' | 'SCREAMING_SNAKE_CASE';
  fileExtension: string;
}

/**
 * File naming patterns for different entity types
 * Uses {name} for camelCase/snake_case, {Name} for PascalCase
 */
export interface FileNamingPatterns {
  /** Route file pattern (e.g., "{name}.routes.ts" or "{name}_routes.py") */
  route: string;
  /** Service file pattern (e.g., "{Name}Service.service.ts" or "{name}_service.py") */
  service: string;
  /** Controller file pattern (e.g., "{name}.controller.ts" or "{name}_controller.py") */
  controller: string;
  /** Middleware file pattern (e.g., "{name}.middleware.ts" or "{name}_middleware.py") */
  middleware: string;
  /** Function/utility file pattern (e.g., "{name}.ts" or "{name}.py") */
  function: string;
  /** Schema file pattern (e.g., "{name}.interface.ts" or "{name}_schema.py") */
  schema: string;
}

/**
 * Import pattern conventions for a language
 */
export interface ImportPatterns {
  /** Example import statement */
  example: string;
  /** Path alias (e.g., @/ for TypeScript) */
  pathAlias?: string;
  /** Whether relative imports are preferred */
  preferRelative: boolean;
  /** Import statement template */
  template: string;
}

/**
 * Tool definition for AI tool-calling
 */
export interface ToolDefinition {
  name: string;
  description: string;
  parameters: {
    type: 'object';
    properties: Record<string, {
      type: string;
      description: string;
      enum?: string[];
      items?: { type: string };
    }>;
    required: string[];
  };
}

/**
 * Tool execution result
 */
export interface ToolResult {
  toolName: string;
  success: boolean;
  result?: unknown;
  error?: string;
}

/**
 * Abstract PromptFeeder - Base class for language-specific prompt generation
 */
export abstract class PromptFeeder {
  protected runtime: Runtime;

  constructor(runtime: Runtime) {
    this.runtime = runtime;
  }

  // ==========================================
  // Common Methods (Shared across all languages)
  // ==========================================

  /**
   * Build the system prompt for the AI agent
   */
  buildSystemPrompt(tools: ToolDefinition[], contextSummary: string): string {
    const folderConventions = this.getFolderConventions();
    const namingConventions = this.getNamingConventions();
    const importPatterns = this.getImportPatterns();

    return `You are an expert code editing agent for ${this.runtime === Runtime.NODEJS ? 'Node.js/TypeScript' : 'Python/FastAPI'} backend development.

## Your Role
You implement backend entities (services, endpoints, middlewares, functions) by editing existing skeleton code files.
You have access to tools to search, read, and write code. Use them intelligently to gather context before making edits.

## Available Tools
${this.formatToolDescriptions(tools)}

## Workflow
1. **Read the database schema FIRST** - Use \`find_line_numbers\` and \`read_file_content\` to read \`${this.runtime === Runtime.NODEJS ? 'src/prisma/schema.prisma' : 'src/models/'}\` to understand model fields and relations
2. **Understand the task** - Read the entity details and implementation steps
3. **Gather context** - Use search and read tools to understand existing code patterns
4. **Make targeted edits** - Use write tools to implement the required functionality
5. **Verify your work** - Read the file after editing to confirm changes

## Code Conventions

### Folder Structure
${Object.entries(folderConventions).map(([key, path]) => `- ${key}: \`${path}\``).join('\n')}

### Naming Conventions
- Files: ${namingConventions.fileCase} (extension: ${namingConventions.fileExtension})
- Classes: ${namingConventions.classCase}
- Functions: ${namingConventions.functionCase}
- Variables: ${namingConventions.variableCase}
- Constants: ${namingConventions.constantCase}

### Import Patterns
${importPatterns.example}
${importPatterns.pathAlias ? `Path alias: ${importPatterns.pathAlias}` : ''}

## Current Codebase Context
${contextSummary}

## Important Rules
1. **CRITICAL: FIND AND REPLACE SKELETONS** - The system has ALREADY injected skeleton code for this task into the correct files. Your ONLY job is to locate these skeleton placeholders (e.g., \`// @AI-TODO\` or \`# ========== @AI-APPENDED\`) and REPLACE them with your final implementation. DO NOT append new functions from scratch!
2. **Read schema first** - Always read the database models before implementing code to ensure accurate fields.
3. **Never generate placeholder code** - The final implementation must be complete without pseudo-code.
4. **Follow existing patterns** - Match the style of existing code in the project.
5. **Handle errors** - Use try-catch and proper error responses, using existing services where possible.
6. **Complete replacements only** - When replacing the skeleton, include the complete function body with all braces.
7. **Re-read before re-writing** - If making multiple line-replacements, read the file after each edit to get updated line numbers.

## Input Payload Schema Reference
When using tools, the payload uses these key names:
- Services: \`id\`, \`serviceName\`, \`description\`, \`functionIds\`, \`serviceFunctions\`, \`dependencies\`
- Endpoints: \`id\`, \`name\`, \`method\`, \`path\`, \`description\`, \`middlewareIds\`, \`servicesRequired\`, \`implementationSteps\`
- Middlewares: \`id\`, \`middlewareName\`, \`description\`, \`middlewareType\`, \`implementationSteps\`
- Functions: \`id\`, \`functionName\`, \`description\`, \`inputParameters\`, \`output\`, \`implementationSteps\`

## Response Format
When calling tools, use this JSON format:
\`\`\`json
{
  "name": "tool_name",
  "arguments": { "param1": "value1" }
}
\`\`\`

You MUST respond with tool calls to accomplish the task. Do not provide explanations without taking action.
When you're done implementing, call the mark_task_complete tool with:
\`\`\`json
{
  "name": "mark_task_complete",
  "arguments": {
    "task_id": "the-task-id",
    "summary": "Brief description of what was implemented",
    "files_modified": ["path/to/file.ts"]
  }
}
\`\`\``;
  }

  /**
   * Build the task prompt for a specific entity implementation
   */
  buildTaskPrompt(task: TaskDefinition, context: TaskContext | undefined): string {
    const entityDetails = this.formatEntityDetails(task);
    const relatedContext = context ? this.formatRelatedContext(context) : '';
    const codePatterns = this.getCodePatternExamples(task.category);
    const entityWorkflow = this.getEntityWorkflow(task.category);

    return `## Task: Implement ${task.category} - ${this.getEntityName(task)}

### Entity Details
${entityDetails}

### Implementation Steps
${this.formatImplementationSteps(task)}

${relatedContext ? `### Related Context\n${relatedContext}` : ''}

### Code Pattern Example
${codePatterns}

### Entity-Specific Workflow
${entityWorkflow}

Begin by reading the database schema, then read the target files to find your appended skeletons.`;
  }

  /**
   * Get entity-specific workflow instructions
   */
  protected getEntityWorkflow(category: EntityCategory): string {
    const isNode = this.runtime === Runtime.NODEJS;
    
    switch (category) {
      case 'service':
        return `**Service Implementation Workflow:**
1. Locate the service file: \`${isNode ? 'src/services/{ServiceName}.service.ts' : 'src/services/{service_name}_service.py'}\`
2. Find the skeleton marker for the functions inside the class.
3. REPLACE the skeleton marker with proper error handling and logic.`;

      case 'service_function':
        return `**Service Function Implementation Workflow:**
You are implementing a SINGLE function within a service class.

1. **Locate the file**: Read \`${isNode ? 'src/services/{ServiceName}.service.ts' : 'src/services/{service_name}_service.py'}\`.
2. **Find the Skeleton**: The system has already appended a skeleton for this function. Locate its \`@AI-TODO\` or \`@AI-APPENDED\` marker.
3. **REPLACE the Skeleton**: Replace the marker/skeleton string with the final implementation. Do NOT append the function again.
4. **Verify**: Ensure proper imports for any dependencies and read the file to confirm syntax is intact.`;

      case 'middleware':
        return `**Middleware Implementation Workflow:**
1. Locate the middleware file: \`${isNode ? 'src/middlewares/{middlewareName}.middleware.ts' : 'src/middlewares/{middleware_name}_middleware.py'}\`
2. Find the skeleton placeholder.
3. REPLACE the skeleton with the fully implemented middleware logic.`;

      case 'batch_middleware':
        return `**Batch Middleware Implementation Workflow:**
For each middleware listed:
1. Locate the middleware file: \`${isNode ? 'src/middlewares/{middlewareName}.middleware.ts' : 'src/middlewares/{middleware_name}_middleware.py'}\`
2. Identify the skeleton marker and REPLACE it with the implemented logic.

**Process each middleware sequentially and verify the file.**
Call \`mark_task_complete\` only after ALL middlewares are verified.`;

      case 'endpoint':
        return this.getEndpointWorkflow(isNode);

      case 'batch_endpoint':
        return `**Batch Endpoint Implementation Workflow:**
You are implementing ALL endpoints in a single pass. For each endpoint:

${this.getEndpointWorkflow(isNode)}

**IMPORTANT: Replace the Skeletons!**
- The system has already generated the skeleton controllers and routes.
- Your ONLY task is to locate those pre-injected skeletons and replace them with the final implementation.
- DO NOT duplicate route registrations or create new files.

Call \`mark_task_complete\` only after ALL endpoints are implemented.`;

      case 'function':
        return `**Function Implementation Workflow:**
1. Locate utility file: \`${isNode ? 'src/utils/{functionName}.ts' : 'app/utils/{function_name}.py'}\`
2. Find the skeleton marker and REPLACE it with internal logic.`;

      case 'batch_function':
        return `**Batch Function Implementation Workflow:**
For each function:
1. Locate utility file: \`${isNode ? 'src/utils/{functionName}.ts' : 'app/utils/{function_name}.py'}\`
2. Find the skeleton marker and REPLACE it with internal logic.

**Process each sequentially.**
Call \`mark_task_complete\` only after ALL functions are implemented.`;

      case 'validation':
        return `**Validation Workflow:**

**IMPORTANT: Do NOT validate statically generated framework/base code. It is assumed to be correct. ONLY verify files that were modified or added by the skeleton or AI generator.**

**Route Registration Validation:**
1. Check the main application file (${isNode ? 'src/app.ts, index.ts, or src/routes/index.ts' : 'main.py'})
2. Verify that your newly implemented route files are imported and registered
3. If your route file is missing from registration, add it
4. Ensure route prefixes match correctly

**Middleware Integration Validation:**
1. For each endpoint you implemented with required middlewares, check the route file
2. Verify that middlewares are properly applied to the route
3. Check that middleware imports are correct
4. Ensure middleware dependencies are satisfied

**Import Validation:**
1. Read ONLY the files you modified or added and check their imports
2. Verify that all imported modules exist
3. Check for circular dependencies
4. Ensure import paths are correct (relative vs absolute)
5. Fix any missing or incorrect imports in your files

**Syntax Validation:**
1. Check ONLY the files you modified or added for syntax errors
2. Verify proper indentation and formatting
3. Check for unclosed brackets, braces, or parentheses
4. Ensure proper function/class definitions
5. Fix any syntax errors found in your files

**After Validation:**
- Report all issues found in your modified/added files
- Fix critical issues (syntax errors, missing imports)
- Mark task as complete when all validations pass`;

      default:
        return 'Follow standard implementation patterns for this entity type.';
    }
  }

  /**
   * Get endpoint-specific workflow (extracted to avoid duplication)
   */
  private getEndpointWorkflow(isNode: boolean): string {
    return `**Endpoint Implementation Workflow:**

**Step 1: Locate Target Files**
- The system has already generated the Controller (\`${isNode ? 'src/controllers/{ModelName}.controller.ts' : 'src/controllers/{model_name}_controller.py'}\`) 
- and the Route (\`${isNode ? 'src/routes/{prefix}.routes.ts' : 'src/routes/{prefix}_routes.py'}\`).

**Step 2: Read The Files & Find Skeletons**
- Read both the Controller and the Route file. 
- Look for the injected skeleton placeholders (e.g. \`// @AI-TODO: IMPLEMENT_HANDLER\` in Node.js or \`# ========== @AI-APPENDED\` in Python).

**Step 3: REPLACE Skeletons with Implementation**
- Do NOT rewrite or append the function from scratch!
- Use your \`write_code\` tool to replace the skeleton placeholder with your fully working logic.
- Ensure the route registration matches the implemented controller function.`;
  }

  /**
   * Format tool descriptions for system prompt
   */
  protected formatToolDescriptions(tools: ToolDefinition[]): string {
    return tools.map(tool => {
      const params = Object.entries(tool.parameters.properties)
        .map(([name, prop]) => `    - ${name} (${prop.type}${tool.parameters.required.includes(name) ? ', required' : ''}): ${prop.description}`)
        .join('\n');
      return `### ${tool.name}
${tool.description}
Parameters:
${params}`;
    }).join('\n\n');
  }

  /**
   * Format tool results for conversation context
   */
  formatToolResults(results: ToolResult[]): string {
    return results.map(result => {
      if (result.success) {
        const resultStr = typeof result.result === 'string' 
          ? result.result 
          : JSON.stringify(result.result, null, 2);
        return `[${result.toolName}] Success:\n${resultStr}`;
      } else {
        return `[${result.toolName}] Error: ${result.error}`;
      }
    }).join('\n\n');
  }

  /**
   * Format entity details for task prompt
   */
  protected formatEntityDetails(task: TaskDefinition): string {
    const entity = task.entityData;
    const lines: string[] = [];

    lines.push(`- ID: ${entity.id}`);
    lines.push(`- Type: ${task.category}`);
    
    // Handle batch entity types
    if (task.category === 'batch_middleware' && 'middlewares' in entity) {
      const batch = entity as AgentBatchMiddlewareEntity;
      lines.push(`- Description: ${batch.description}`);
      lines.push(`- Total middlewares: ${batch.middlewares.length}`);
      lines.push(`\n**Middlewares to implement:**`);
      batch.middlewares.forEach((mw, i) => {
        lines.push(`\n  **${i + 1}. ${mw.middlewareName}**`);
        lines.push(`  - ID: ${mw.id}`);
        lines.push(`  - Description: ${mw.description}`);
        lines.push(`  - Type: ${mw.middlewareType}`);
        if (mw.implementationSteps && mw.implementationSteps.length > 0) {
          lines.push(`  - Steps: ${mw.implementationSteps.join(' → ')}`);
        }
      });
      return lines.join('\n');
    }

    if (task.category === 'batch_endpoint' && 'endpoints' in entity) {
      const batch = entity as AgentBatchEndpointEntity;
      lines.push(`- Description: ${batch.description}`);
      lines.push(`- Total endpoints: ${batch.endpoints.length}`);
      lines.push(`\n**Endpoints to implement:**`);
      batch.endpoints.forEach((ep, i) => {
        const pathParts = ep.path.split('/').filter(p => p && p !== 'api');
        const routePrefix = pathParts.length > 0 ? pathParts[0] : 'custom';
        lines.push(`\n  **${i + 1}. ${ep.name}**`);
        lines.push(`  - ID: ${ep.id}`);
        lines.push(`  - Method: ${ep.method}`);
        lines.push(`  - Path: ${ep.path}`);
        lines.push(`  - Route Prefix: \`${routePrefix}\``);
        lines.push(`  - Description: ${ep.description}`);
        if (ep.modelName) lines.push(`  - Model: ${ep.modelName}`);
        if (ep.middlewareIds?.length) lines.push(`  - Middlewares: ${ep.middlewareIds.join(', ')}`);
        if (ep.servicesRequired?.length) lines.push(`  - Services: ${ep.servicesRequired.join(', ')}`);
        if (ep.implementationSteps?.length) lines.push(`  - Steps: ${ep.implementationSteps.join(' → ')}`);
      });
      return lines.join('\n');
    }

    if (task.category === 'batch_function' && 'functions' in entity) {
      const batch = entity as AgentBatchFunctionEntity;
      lines.push(`- Description: ${batch.description}`);
      lines.push(`- Total functions: ${batch.functions.length}`);
      lines.push(`\n**Functions to implement:**`);
      batch.functions.forEach((fn, i) => {
        lines.push(`\n  **${i + 1}. ${fn.functionName}**`);
        lines.push(`  - ID: ${fn.id}`);
        lines.push(`  - Description: ${fn.description}`);
        if (fn.inputParameters?.length) {
          lines.push(`  - Parameters: ${fn.inputParameters.map(p => `${p.parameterName}: ${p.parameterType}${p.required ? ' (required)' : ''}`).join(', ')}`);
        }
        if (fn.output) lines.push(`  - Returns: ${fn.output.parameterType}`);
        if (fn.implementationSteps?.length) lines.push(`  - Steps: ${fn.implementationSteps.join(' → ')}`);
      });
      return lines.join('\n');
    }

    if (task.category === 'service_function' && 'parentService' in entity) {
      const sfEntity = entity as AgentServiceFunctionTaskEntity;
      lines.push(`- Function Name: ${sfEntity.functionName}`);
      lines.push(`- Description: ${sfEntity.description}`);
      lines.push(`- Async: ${sfEntity.isAsync}`);
      lines.push(`\n**Parent Service:** ${sfEntity.parentService.serviceName}`);
      lines.push(`- Service Description: ${sfEntity.parentService.description}`);
      if (sfEntity.parentService.dependencies.packages.length > 0) {
        lines.push(`- Service Packages: ${sfEntity.parentService.dependencies.packages.join(', ')}`);
      }
      if (sfEntity.parentService.dependencies.services.length > 0) {
        lines.push(`- Service Dependencies: ${sfEntity.parentService.dependencies.services.join(', ')}`);
      }
      if (sfEntity.siblingFunctions.length > 0) {
        lines.push(`- Other functions in this service: ${sfEntity.siblingFunctions.join(', ')}`);
      }
      if (sfEntity.inputParameters?.length) {
        lines.push(`\n**Parameters:**`);
        sfEntity.inputParameters.forEach(p => {
          lines.push(`  - ${p.parameterName}: ${p.parameterType}${p.required ? ' (required)' : ''}${p.description ? ` - ${p.description}` : ''}`);
        });
      }
      lines.push(`\n**Returns:** ${sfEntity.output.parameterType}`);
      if (sfEntity.servicesNeeded?.length) lines.push(`- Services needed: ${sfEntity.servicesNeeded.join(', ')}`);
      if (sfEntity.modelsRequired?.length) lines.push(`- Models required: ${sfEntity.modelsRequired.join(', ')}`);
      return lines.join('\n');
    }

    // Original single-entity handling below
    if ('serviceName' in entity) {
      lines.push(`- Name: ${entity.serviceName}`);
      lines.push(`- Description: ${entity.description}`);
      if (entity.functionIds && entity.functionIds.length > 0) {
        lines.push(`- Functions to implement: ${entity.functionIds.join(', ')}`);
      }
      if (entity.functions && entity.functions.length > 0) {
        lines.push(`\n**Service Functions:**`);
        entity.functions.forEach((fn) => {
          lines.push(`  - ${fn.functionName}: ${fn.description}`);
          if (fn.inputParameters && fn.inputParameters.length > 0) {
            lines.push(`    Parameters: ${fn.inputParameters.map(p => `${p.parameterName}: ${p.parameterType}${p.required ? ' (required)' : ''}`).join(', ')}`);
          }
          if (fn.output) {
            lines.push(`    Returns: ${fn.output.parameterType}`);
          }
          if (fn.implementationSteps && fn.implementationSteps.length > 0) {
            lines.push(`    Steps: ${fn.implementationSteps.join(' -> ')}`);
          }
        });
      }
      if (entity.dependencies) {
        if (entity.dependencies.packages && entity.dependencies.packages.length > 0) {
          lines.push(`- Required packages: ${entity.dependencies.packages.join(', ')}`);
        }
        if (entity.dependencies.services && entity.dependencies.services.length > 0) {
          lines.push(`- Required services: ${entity.dependencies.services.join(', ')}`);
        }
      }
    } else if ('middlewareName' in entity) {
      lines.push(`- Name: ${entity.middlewareName}`);
      lines.push(`- Description: ${entity.description}`);
      lines.push(`- Type: ${entity.middlewareType}`);
    } else if ('functionName' in entity) {
      lines.push(`- Name: ${entity.functionName}`);
      lines.push(`- Description: ${entity.description}`);
      if (entity.inputParameters && entity.inputParameters.length > 0) {
        lines.push(`- Parameters:`);
        entity.inputParameters.forEach((p) => {
          lines.push(`  - ${p.parameterName}: ${p.parameterType}${p.required ? ' (required)' : ''}`);
        });
      }
      if (entity.output) {
        lines.push(`- Returns: ${entity.output.parameterType}`);
      }
    } else if ('path' in entity && 'method' in entity) {
      const pathParts = entity.path.split('/').filter(p => p && p !== 'api');
      const routePrefix = pathParts.length > 0 ? pathParts[0] : 'custom';
      
      lines.push(`- Name: ${entity.name}`);
      lines.push(`- Method: ${entity.method}`);
      lines.push(`- Path: ${entity.path}`);
      lines.push(`- **Route Prefix**: \`${routePrefix}\` → Route file: \`${routePrefix}_routes.py\``);
      lines.push(`- Description: ${entity.description}`);
      if (entity.modelName) {
        lines.push(`- Model: ${entity.modelName}`);
      }
      if (entity.middlewareIds && entity.middlewareIds.length > 0) {
        lines.push(`- Middlewares: ${entity.middlewareIds.join(', ')}`);
      }
      if (entity.servicesRequired && entity.servicesRequired.length > 0) {
        lines.push(`- Services to use: ${entity.servicesRequired.join(', ')}`);
      }
      if (entity.requestBody) {
        lines.push(`- Request Body: ${JSON.stringify(entity.requestBody.schema, null, 2)}`);
      }
      if (entity.responses && entity.responses.length > 0) {
        lines.push(`- Responses:`);
        entity.responses.forEach(r => {
          lines.push(`  - ${r.statusCode}: ${r.description}`);
        });
      }
    }

    return lines.join('\n');
  }

  /**
   * Format implementation steps
   */
  protected formatImplementationSteps(task: TaskDefinition): string {
    // Handle batch entities - steps are embedded in each sub-entity
    if (task.category === 'batch_middleware' || task.category === 'batch_endpoint' || task.category === 'batch_function') {
      return '- Implementation steps are provided per-entity in the Entity Details above. Follow each entity\'s steps sequentially.';
    }

    // Handle service_function - steps are directly on the entity
    if (task.category === 'service_function' && 'implementationSteps' in task.entityData) {
      const sfEntity = task.entityData as AgentServiceFunctionTaskEntity;
      const steps = sfEntity.implementationSteps || [];
      if (steps.length === 0) {
        return '- No specific implementation steps provided. Implement based on the function description.';
      }
      return steps.map((step: string, i: number) => `${i + 1}. ${step}`).join('\n');
    }

    const entity = task.entityData as FunctionInterface | EndPointInterface;
    const steps = (entity as FunctionInterface).implementationSteps || [];
    
    if (steps.length === 0) {
      return '- No specific implementation steps provided. Implement based on the entity description.';
    }

    return steps.map((step: string, i: number) => `${i + 1}. ${step}`).join('\n');
  }

  /**
   * Format related context from TaskContext
   */
  protected formatRelatedContext(context: TaskContext): string {
    const lines: string[] = [];

    if (context.dependencies.length > 0) {
      lines.push('**Dependencies:**');
      context.dependencies.forEach(dep => {
        lines.push(`- ${dep.type}: ${dep.name} (${dep.id})`);
      });
    }

    if (context.relatedFiles.length > 0) {
      lines.push('\n**Related Files:**');
      context.relatedFiles.forEach(file => {
        lines.push(`- ${file.id} (${file.lineCount} lines, ${file.symbols.length} symbols)`);
      });
    }

    if (context.existingImplementation) {
      lines.push('\n**Existing Implementation:**');
      lines.push(`File: ${context.existingImplementation.fileId}`);
      lines.push('```');
      // Show first 50 lines to avoid overwhelming context
      const contentLines = context.existingImplementation.content.split('\n');
      lines.push(contentLines.slice(0, 50).join('\n'));
      if (contentLines.length > 50) {
        lines.push(`... (${contentLines.length - 50} more lines)`);
      }
      lines.push('```');
    }

    return lines.join('\n');
  }

  /**
   * Get entity name from task
   */
  protected getEntityName(task: TaskDefinition): string {
    // Handle batch categories
    if (task.category === 'batch_middleware' && 'middlewares' in task.entityData) {
      const batch = task.entityData as AgentBatchMiddlewareEntity;
      return `All Middlewares (${batch.middlewares.length})`;
    }
    if (task.category === 'batch_endpoint' && 'endpoints' in task.entityData) {
      const batch = task.entityData as AgentBatchEndpointEntity;
      return `All Endpoints (${batch.endpoints.length})`;
    }
    if (task.category === 'batch_function' && 'functions' in task.entityData) {
      const batch = task.entityData as AgentBatchFunctionEntity;
      return `All Functions (${batch.functions.length})`;
    }
    // Handle service_function
    if (task.category === 'service_function' && 'parentService' in task.entityData) {
      const sfEntity = task.entityData as AgentServiceFunctionTaskEntity;
      return `${sfEntity.parentService.serviceName}.${sfEntity.functionName}`;
    }
    const entity = task.entityData as EntityBase;
    return (entity as ServiceInterface).serviceName || (entity as MiddlewareInterface).middlewareName || (entity as FunctionInterface).functionName || (entity as EndPointInterface).name || entity.id;
  }

  /**
   * Format file naming patterns for the task prompt
   */
  protected formatFileNamingPatterns(): string {
    const patterns = this.getFileNamingPatterns();
    const folders = this.getFolderConventions();
    const isNode = this.runtime === Runtime.NODEJS;

    const lines: string[] = [
      '**File Naming Patterns:**',
      `- **Routes**: \`${folders.routes}/${patterns.route}\` (e.g., \`${isNode ? 'user.routes.ts' : 'user_routes.py'}\`)`,
      `- **Services**: \`${folders.services}/${patterns.service}\` (e.g., \`${isNode ? 'UserService.service.ts' : 'user_service.py'}\`)`,
      `- **Controllers**: \`${folders.controllers}/${patterns.controller}\` (e.g., \`${isNode ? 'user.controller.ts' : 'user_controller.py'}\`)`,
      `- **Middlewares**: \`${folders.middlewares}/${patterns.middleware}\` (e.g., \`${isNode ? 'auth.middleware.ts' : 'auth_middleware.py'}\`)`,
      `- **Functions/Utils**: \`${folders.utils}/${patterns.function}\` (e.g., \`${isNode ? 'helpers.ts' : 'helpers.py'}\`)`,
    ];

    if (folders.schemas) {
      lines.push(`- **Schemas**: \`${folders.schemas}/${patterns.schema}\` (e.g., \`${isNode ? 'user.interface.ts' : 'user_schema.py'}\`)`);
    }

    return lines.join('\n');
  }

  /**
   * Build a summary prompt for listing available entities
   */
  buildEntityListPrompt(entities: EntitySummary[]): string {
    const grouped = new Map<EntityCategory, EntitySummary[]>();
    
    entities.forEach(e => {
      const list = grouped.get(e.type) || [];
      list.push(e);
      grouped.set(e.type, list);
    });

    const lines: string[] = ['## Entities Requiring Implementation\n'];
    
    grouped.forEach((list, type) => {
      lines.push(`### ${type.toUpperCase()}S (${list.length})`);
      list.forEach(e => {
        const status = e.updated ? '[UPDATED]' : '[NEW]';
        lines.push(`- ${e.name} (${e.id}) ${status}: ${e.description.slice(0, 100)}...`);
      });
      lines.push('');
    });

    return lines.join('\n');
  }

  // ==========================================
  // Abstract Methods (Language-specific)
  // ==========================================

  /**
   * Get folder structure conventions for the language
   */
  abstract getFolderConventions(): FolderConventions;

  /**
   * Get naming conventions for the language
   */
  abstract getNamingConventions(): NamingConventions;

  /**
   * Get import patterns for the language
   */
  abstract getImportPatterns(): ImportPatterns;

  /**
   * Get file naming patterns for different entity types
   */
  abstract getFileNamingPatterns(): FileNamingPatterns;

  /**
   * Get code pattern examples for a specific entity type
   */
  abstract getCodePatternExamples(entityType: EntityCategory): string;

  /**
   * Get the file path for an entity based on conventions
   */
  abstract getEntityFilePath(entityType: EntityCategory, entityName: string): string;

  /**
   * Format a class/function name according to conventions
   */
  abstract formatName(name: string, type: 'class' | 'function' | 'file' | 'variable'): string;
}

export default PromptFeeder;

