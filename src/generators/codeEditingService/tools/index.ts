/**
 * Tools Module - Tool definitions and registry
 */

export { ToolRegistry } from './ToolRegistry';
export type { TaskCompletionCallback } from './ToolRegistry';

export {
  ALL_TOOLS,
  searchCodeTool,
  readFileContentTool,
  readFileOutlineTool,
  getFolderStructureTool,
  getEntityDetailsTool,
  findSymbolTool,
  writeCodeTool,
  createFileTool,
  listEntitiesTool,
  markTaskCompleteTool,
  getToolDefinition,
  validateToolCall,
} from './toolDefinitions';

export type { ToolCall, ToolName } from './toolDefinitions';

// Re-export handlers
export * from './handlers';

