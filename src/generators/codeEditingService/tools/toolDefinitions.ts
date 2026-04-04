/**
 * Tool Definitions - JSON schemas for AI tool-calling
 * Defines all available tools that the AI agent can use
 */

import { ToolDefinition } from '../prompts/PromptFeeder';
import { 
  FindSymbolArgs, 
  SearchCodeArgs, 
  WriteCodeArgs, 
  CreateFileArgs, 
  GetEntityDetailsArgs, 
  ListEntitiesArgs, 
  GetFolderStructureArgs, 
  GetProjectMetadataArgs,
  ReadFileContentArgs,
  ReadFileOutlineArgs,
} from './handlers';

/**
 * Mark task complete arguments
 */
export interface MarkTaskCompleteArgs {
  task_id: string;
  summary: string;
  files_modified?: string[];
}

/**
 * Replace file arguments
 */
export interface ReplaceFileArgs {
  file_id: string;
  content: string;
}

/**
 * Find line numbers arguments
 */
export interface FindLineNumbersArgs {
  pattern: string;
  file_id: string;
}

/**
 * Find line numbers of a pattern in a file
 */
export const findLineNumbersTool: ToolDefinition = {
  name: 'find_line_numbers',
  description: 'Find all line numbers where a pattern appears in a file. Use this to locate specific keywords, functions, or model definitions before reading or editing.',
  parameters: {
    type: 'object',
    properties: {
      pattern: {
        type: 'string',
        description: 'Text or regex pattern to search for (e.g., "User", "model User", "function createUser")',
      },
      file_id: {
        type: 'string',
        description: 'Full path to the file to search in (e.g., "src/prisma/schema.prisma")',
      },
    },
    required: ['pattern', 'file_id'],
  },
};

/**
 * Search code across the codebase
 */
export const searchCodeTool: ToolDefinition = {
  name: 'search_code',
  description: 'Search for code patterns across the codebase using regex. Returns matching lines with context. Use this to find existing implementations, patterns, or specific code.',
  parameters: {
    type: 'object',
    properties: {
      pattern: {
        type: 'string',
        description: 'Regex pattern to search for (e.g., "class.*Service", "async function", "import.*from")',
      },
      file_id: {
        type: 'string',
        description: 'Optional: Limit search to a specific file (full path like "src/services/userService.ts")',
      },
      context_lines: {
        type: 'number',
        description: 'Number of lines to show before and after each match (default: 3)',
      },
      max_results: {
        type: 'number',
        description: 'Maximum number of results to return (default: 20)',
      },
    },
    required: ['pattern'],
  },
};

/**
 * Read file content
 */
export const readFileContentTool: ToolDefinition = {
  name: 'read_file_content',
  description: 'Read the content of a file. Can read the entire file or a specific line range. Use this to examine existing code before making edits.',
  parameters: {
    type: 'object',
    properties: {
      file_id: {
        type: 'string',
        description: 'Full path to the file (e.g., "src/services/userService.ts")',
      },
      start_line: {
        type: 'number',
        description: 'Optional: Starting line number (1-indexed). If not provided, reads from beginning.',
      },
      end_line: {
        type: 'number',
        description: 'Optional: Ending line number (1-indexed). If not provided, reads to end.',
      },
    },
    required: ['file_id'],
  },
};

/**
 * Read file outline (structure without full content)
 */
export const readFileOutlineTool: ToolDefinition = {
  name: 'read_file_outline',
  description: 'Get the structure of a file without full content. Shows imports, classes, functions, and their line numbers. Use this to understand file organization before reading specific sections.',
  parameters: {
    type: 'object',
    properties: {
      file_id: {
        type: 'string',
        description: 'Full path to the file (e.g., "src/services/userService.ts")',
      },
    },
    required: ['file_id'],
  },
};

/**
 * Get folder structure
 */
export const getFolderStructureTool: ToolDefinition = {
  name: 'get_folder_structure',
  description: 'Get the folder/file structure of the codebase. Use this to understand project organization and find where files are located.',
  parameters: {
    type: 'object',
    properties: {
      base_path: {
        type: 'string',
        description: 'Optional: Base path to start from (e.g., "src/services"). If not provided, shows entire structure.',
      },
    },
    required: [],
  },
};

/**
 * Get entity details from payload
 */
export const getEntityDetailsTool: ToolDefinition = {
  name: 'get_entity_details',
  description: 'Get detailed information about an entity from the input payload. Use this to understand what needs to be implemented, including description, parameters, and implementation steps.',
  parameters: {
    type: 'object',
    properties: {
      entity_id: {
        type: 'string',
        description: 'The ID of the entity to get details for',
      },
      entity_type: {
        type: 'string',
        description: 'Type of entity',
        enum: ['endpoint', 'service', 'middleware', 'function'],
      },
    },
    required: ['entity_id'],
  },
};

/**
 * Find symbol by name
 */
export const findSymbolTool: ToolDefinition = {
  name: 'find_symbol',
  description: 'Find where a class, function, or variable is defined across the codebase. Use this to locate implementations or understand dependencies.',
  parameters: {
    type: 'object',
    properties: {
      symbol_name: {
        type: 'string',
        description: 'Name of the symbol to find (class name, function name, etc.)',
      },
      include_body: {
        type: 'boolean',
        description: 'Whether to include the full body of the symbol (default: false, just shows location)',
      },
    },
    required: ['symbol_name'],
  },
};

/**
 * Write code to a file
 */
export const writeCodeTool: ToolDefinition = {
  name: 'write_code',
  description: 'Write code to a file. Can insert at a line, replace a range, append, or prepend. Use this to implement functionality.',
  parameters: {
    type: 'object',
    properties: {
      file_id: {
        type: 'string',
        description: 'Full path to the file (e.g., "src/services/userService.ts")',
      },
      operation: {
        type: 'string',
        description: 'Type of write operation',
        enum: ['insert', 'replace', 'append', 'prepend'],
      },
      content: {
        type: 'string',
        description: 'The code content to write',
      },
      start_line: {
        type: 'number',
        description: 'For insert: line to insert at. For replace: start of range to replace.',
      },
      end_line: {
        type: 'number',
        description: 'For replace: end of range to replace (inclusive).',
      },
    },
    required: ['file_id', 'operation', 'content'],
  },
};

/**
 * Create a new file
 */
export const createFileTool: ToolDefinition = {
  name: 'create_file',
  description: 'Create a new file with content. Use this when you need to create a file that does not exist.',
  parameters: {
    type: 'object',
    properties: {
      file_path: {
        type: 'string',
        description: 'Directory path for the file (e.g., "src/services")',
      },
      file_name: {
        type: 'string',
        description: 'Name of the file (e.g., "userService.ts")',
      },
      content: {
        type: 'string',
        description: 'Initial content for the file',
      },
    },
    required: ['file_path', 'file_name', 'content'],
  },
};

/**
 * Replace entire file content (safer than partial replace)
 */
export const replaceFileTool: ToolDefinition = {
  name: 'replace_file',
  description: 'Replace the ENTIRE content of an existing file. This is SAFER than partial write_code replace operations. Use this when implementing a complete class or module to avoid syntax errors from partial replacements.',
  parameters: {
    type: 'object',
    properties: {
      file_id: {
        type: 'string',
        description: 'Full path to the file (e.g., "src/services/userService.ts")',
      },
      content: {
        type: 'string',
        description: 'Complete new content for the file (must be valid, complete code)',
      },
    },
    required: ['file_id', 'content'],
  },
};

/**
 * List entities needing implementation
 */
export const listEntitiesTool: ToolDefinition = {
  name: 'list_entities',
  description: 'List all entities that need implementation. Use this to understand what tasks are available.',
  parameters: {
    type: 'object',
    properties: {
      entity_type: {
        type: 'string',
        description: 'Optional: Filter by entity type',
        enum: ['endpoint', 'service', 'middleware', 'function'],
      },
      only_pending: {
        type: 'boolean',
        description: 'Only show entities that are not yet implemented (default: true)',
      },
    },
    required: [],
  },
};

/**
 * Get project metadata
 */
export const getProjectMetadataTool: ToolDefinition = {
  name: 'get_project_metadata',
  description: 'Get project configuration metadata including runtime environment, database type, authentication settings, file storage, CORS, rate limiting, and WebSocket configuration. Use this to understand the project context and generate appropriate code.',
  parameters: {
    type: 'object',
    properties: {
      include_models: {
        type: 'boolean',
        description: 'Whether to include model/entity definitions in the response (default: false)',
      },
    },
    required: [],
  },
};

/**
 * Mark task as complete
 */
export const markTaskCompleteTool: ToolDefinition = {
  name: 'mark_task_complete',
  description: 'Mark the current task as complete. Call this when you have finished implementing the entity.',
  parameters: {
    type: 'object',
    properties: {
      task_id: {
        type: 'string',
        description: 'ID of the task to mark complete',
      },
      summary: {
        type: 'string',
        description: 'Brief summary of what was implemented',
      },
      files_modified: {
        type: 'array',
        description: 'List of files that were modified',
        items: { type: 'string' },
      },
    },
    required: ['task_id', 'summary'],
  },
};

/**
 * All available tools
 */
export const ALL_TOOLS: ToolDefinition[] = [
  findLineNumbersTool,
  searchCodeTool,
  readFileContentTool,
  readFileOutlineTool,
  getFolderStructureTool,
  getEntityDetailsTool,
  findSymbolTool,
  writeCodeTool,
  createFileTool,
  replaceFileTool,
  listEntitiesTool,
  getProjectMetadataTool,
  markTaskCompleteTool,
];

/**
 * Tool names for type safety
 */
export type ToolName = 
  | 'find_line_numbers'
  | 'search_code'
  | 'read_file_content'
  | 'read_file_outline'
  | 'get_folder_structure'
  | 'get_entity_details'
  | 'find_symbol'
  | 'write_code'
  | 'create_file'
  | 'replace_file'
  | 'list_entities'
  | 'get_project_metadata'
  | 'mark_task_complete';

/**
 * Tool call interface
 */
export interface ToolCall {
  name: ToolName;
  arguments: 
    | FindLineNumbersArgs
    | SearchCodeArgs 
    | FindSymbolArgs 
    | ReadFileContentArgs 
    | ReadFileOutlineArgs 
    | GetFolderStructureArgs 
    | GetEntityDetailsArgs 
    | WriteCodeArgs 
    | CreateFileArgs 
    | ReplaceFileArgs
    | ListEntitiesArgs 
    | GetProjectMetadataArgs 
    | MarkTaskCompleteArgs;
}

/**
 * Get tool definition by name
 */
export function getToolDefinition(name: ToolName): ToolDefinition | undefined {
  return ALL_TOOLS.find(t => t.name === name);
}

/**
 * Validate tool call arguments
 */
export function validateToolCall(call: ToolCall): { valid: boolean; errors: string[] } {
  const tool = getToolDefinition(call.name);
  if (!tool) {
    return { valid: false, errors: [`Unknown tool: ${call.name}`] };
  }

  const errors: string[] = [];
  const args = call.arguments as Record<string, unknown>;

  // Check required parameters
  for (const required of tool.parameters.required) {
    if (!(required in args) || args[required] === undefined || args[required] === null) {
      errors.push(`Missing required parameter: ${required}`);
    }
  }

  // Check parameter types
  for (const [name, value] of Object.entries(args)) {
    const paramDef = tool.parameters.properties[name];
    if (!paramDef) {
      errors.push(`Unknown parameter: ${name}`);
      continue;
    }

    // Type checking
    const actualType = Array.isArray(value) ? 'array' : typeof value;
    if (paramDef.type !== actualType && value !== undefined && value !== null) {
      errors.push(`Parameter ${name} should be ${paramDef.type}, got ${actualType}`);
    }

    // Enum checking
    if (paramDef.enum && !paramDef.enum.includes(value as string)) {
      errors.push(`Parameter ${name} must be one of: ${paramDef.enum.join(', ')}`);
    }
  }

  return { valid: errors.length === 0, errors };
}

