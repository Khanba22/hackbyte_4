/**
 * Structure Handler - Implements get_folder_structure tool
 */

import { ContextIndexer } from '../../context';
import { ToolResult } from '../../prompts/PromptFeeder';

/**
 * Get folder structure handler arguments
 */
export interface GetFolderStructureArgs {
  base_path?: string;
}

/**
 * Handle get_folder_structure tool call
 */
export function handleGetFolderStructure(
  args: GetFolderStructureArgs,
  indexer: ContextIndexer
): ToolResult {
  try {
    const { base_path } = args;

    const structure = indexer.getFolderStructure(base_path);

    if (!structure || structure.trim() === '=== Folder Structure ===') {
      return {
        toolName: 'get_folder_structure',
        success: true,
        result: base_path 
          ? `No files found under path: ${base_path}`
          : 'No files in the codebase.',
      };
    }

    return {
      toolName: 'get_folder_structure',
      success: true,
      result: structure,
    };
  } catch (error) {
    return {
      toolName: 'get_folder_structure',
      success: false,
      error: `Get folder structure failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
    };
  }
}

