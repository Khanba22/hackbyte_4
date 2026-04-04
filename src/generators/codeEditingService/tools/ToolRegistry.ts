/**
 * ToolRegistry - Routes tool calls to appropriate handlers
 * Central dispatcher for all tool executions
 */

import CodeManagingTool from '@/tools/codeManagingTool';
import { ContextIndexer } from '../context';
import { ToolResult } from '../prompts/PromptFeeder';
import { ToolCall, validateToolCall, ALL_TOOLS, MarkTaskCompleteArgs } from './toolDefinitions';
import {
  handleFindLineNumbers,
  handleSearchCode,
  handleFindSymbol,
  handleReadFileContent,
  handleReadFileOutline,
  handleWriteCode,
  handleCreateFile,
  handleReplaceFile,
  handleGetEntityDetails,
  handleListEntities,
  handleGetFolderStructure,
  handleGetProjectMetadata,
  FindLineNumbersArgs,
  SearchCodeArgs,
  FindSymbolArgs,
  ReadFileContentArgs,
  ReadFileOutlineArgs,
  WriteCodeArgs,
  CreateFileArgs,
  ReplaceFileArgs,
  GetEntityDetailsArgs,
  ListEntitiesArgs,
  GetFolderStructureArgs,
  GetProjectMetadataArgs,
} from './handlers';
import { logM } from '@/managers/LogManager';

/**
 * Task completion callback
 */
export interface TaskCompletionCallback {
  (taskId: string, summary: string, filesModified: string[]): void;
}

/**
 * ToolRegistry - Central dispatcher for tool calls
 */
export class ToolRegistry {
  private indexer: ContextIndexer;
  private codeManager: CodeManagingTool;
  private onTaskComplete?: TaskCompletionCallback;
  private executionLog: Array<{ tool: string; success: boolean; timestamp: Date }> = [];

  constructor(
    indexer: ContextIndexer,
    codeManager: CodeManagingTool,
    onTaskComplete?: TaskCompletionCallback
  ) {
    this.indexer = indexer;
    this.codeManager = codeManager;
    this.onTaskComplete = onTaskComplete;
  }

  /**
   * Execute a tool call
   */
  execute(call: ToolCall): ToolResult {
    const startTime = Date.now();
    logM.debug(`[ToolRegistry] Executing tool: ${call.name}`);

    // Validate the call
    const validation = validateToolCall(call);
    if (!validation.valid) {
      const result: ToolResult = {
        toolName: call.name,
        success: false,
        error: `Invalid tool call: ${validation.errors.join(', ')}`,
      };
      this.logExecution(call.name, false);
      return result;
    }

    // Route to appropriate handler
    let result: ToolResult;
    try {
      result = this.routeToolCall(call);
    } catch (error) {
      result = {
        toolName: call.name,
        success: false,
        error: `Tool execution failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
      };
    }

    const duration = Date.now() - startTime;
    logM.debug(`[ToolRegistry] Tool ${call.name} completed in ${duration}ms (success: ${result.success})`);
    this.logExecution(call.name, result.success);

    return result;
  }

  /**
   * Execute multiple tool calls
   */
  executeMultiple(calls: ToolCall[]): ToolResult[] {
    return calls.map(call => this.execute(call));
  }

  /**
   * Route tool call to appropriate handler
   */
  private routeToolCall(call: ToolCall): ToolResult {
    const args = call.arguments;

    switch (call.name) {
      case 'find_line_numbers':
        return handleFindLineNumbers(args as FindLineNumbersArgs, this.codeManager);

      case 'search_code':
        return handleSearchCode(args as SearchCodeArgs, this.indexer);

      case 'find_symbol':
        return handleFindSymbol(args as FindSymbolArgs, this.indexer);

      case 'read_file_content':
        return handleReadFileContent(args as ReadFileContentArgs, this.indexer);

      case 'read_file_outline':
        return handleReadFileOutline(args as ReadFileOutlineArgs, this.indexer);

      case 'write_code':
        return this.handleWriteCodeWithSync(args as WriteCodeArgs);

      case 'create_file':
        return this.handleCreateFileWithSync(args as CreateFileArgs);

      case 'replace_file':
        return this.handleReplaceFileWithSync(args as ReplaceFileArgs);

      case 'get_entity_details':
        return handleGetEntityDetails(args as GetEntityDetailsArgs, this.indexer);

      case 'list_entities':
        return handleListEntities(args as ListEntitiesArgs, this.indexer);

      case 'get_folder_structure':
        return handleGetFolderStructure(args as GetFolderStructureArgs, this.indexer);

      case 'get_project_metadata':
        return handleGetProjectMetadata(args as GetProjectMetadataArgs, this.indexer);

      case 'mark_task_complete':
        return this.handleMarkTaskComplete(args as MarkTaskCompleteArgs);

      default:
        return {
          toolName: call.name,
          success: false,
          error: `Unknown tool: ${call.name}`,
        };
    }
  }

  /**
   * Handle write_code with index sync
   */
  private handleWriteCodeWithSync(args: WriteCodeArgs): ToolResult {
    const result = handleWriteCode(args, this.codeManager);
    
    // Re-index the modified file after write
    if (result.success) {
      this.syncCodeIndex();
    }
    
    return result;
  }

  /**
   * Handle create_file with index sync
   */
  private handleCreateFileWithSync(args: CreateFileArgs): ToolResult {
    const result = handleCreateFile(args, this.codeManager);
    
    // Re-index after creating new file
    if (result.success) {
      this.syncCodeIndex();
    }
    
    return result;
  }

  /**
   * Handle replace_file with index sync
   */
  private handleReplaceFileWithSync(args: ReplaceFileArgs): ToolResult {
    const result = handleReplaceFile(args, this.codeManager);
    
    // Re-index after replacing file
    if (result.success) {
      this.syncCodeIndex();
    }
    
    return result;
  }

  /**
   * Handle mark_task_complete
   */
  private handleMarkTaskComplete(args: MarkTaskCompleteArgs): ToolResult {
    const { task_id, summary, files_modified = [] } = args;

    if (this.onTaskComplete) {
      this.onTaskComplete(task_id, summary, files_modified);
    }

    return {
      toolName: 'mark_task_complete',
      success: true,
      result: `Task ${task_id} marked as complete. Summary: ${summary}`,
    };
  }

  /**
   * Sync code index with current code manager state
   */
  private syncCodeIndex(): void {
    const codeFiles = this.codeManager.getAllCodeFiles();
    this.indexer.getCodeIndex().indexCodeFiles(codeFiles);
  }

  /**
   * Log tool execution
   */
  private logExecution(tool: string, success: boolean): void {
    this.executionLog.push({
      tool,
      success,
      timestamp: new Date(),
    });
  }

  /**
   * Get execution statistics
   */
  getExecutionStats(): {
    totalCalls: number;
    successfulCalls: number;
    failedCalls: number;
    byTool: Record<string, { total: number; success: number; failed: number }>;
  } {
    const byTool: Record<string, { total: number; success: number; failed: number }> = {};

    this.executionLog.forEach(log => {
      if (!byTool[log.tool]) {
        byTool[log.tool] = { total: 0, success: 0, failed: 0 };
      }
      byTool[log.tool].total++;
      if (log.success) {
        byTool[log.tool].success++;
      } else {
        byTool[log.tool].failed++;
      }
    });

    return {
      totalCalls: this.executionLog.length,
      successfulCalls: this.executionLog.filter(l => l.success).length,
      failedCalls: this.executionLog.filter(l => !l.success).length,
      byTool,
    };
  }

  /**
   * Get all available tools
   */
  getAvailableTools() {
    return ALL_TOOLS;
  }

  /**
   * Clear execution log
   */
  clearExecutionLog(): void {
    this.executionLog = [];
  }
}

export default ToolRegistry;

