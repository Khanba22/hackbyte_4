/**
 * Write Handler - Implements write_code and create_file tools
 */

import CodeManagingTool from '@/tools/codeManagingTool';
import { ToolResult } from '../../prompts/PromptFeeder';

/**
 * Write code handler arguments
 */
export interface WriteCodeArgs {
  file_id: string;
  operation: 'insert' | 'replace' | 'append' | 'prepend';
  content: string;
  start_line?: number;
  end_line?: number;
}

/**
 * Create file handler arguments
 */
export interface CreateFileArgs {
  file_path: string;
  file_name: string;
  content: string;
}

/**
 * Replace file handler arguments
 */
export interface ReplaceFileArgs {
  file_id: string;
  content: string;
}

/**
 * Handle write_code tool call
 */
export function handleWriteCode(
  args: WriteCodeArgs,
  codeManager: CodeManagingTool
): ToolResult {
  try {
    const { file_id, operation, content, start_line, end_line } = args;

    // Check if file exists
    if (!codeManager.fileExists(file_id)) {
      return {
        toolName: 'write_code',
        success: false,
        error: `File not found: ${file_id}. Use create_file to create a new file.`,
      };
    }

    switch (operation) {
      case 'insert':
        if (start_line === undefined) {
          return {
            toolName: 'write_code',
            success: false,
            error: 'insert operation requires start_line parameter',
          };
        }
        codeManager.insertCodeAtLine(file_id, start_line, content);
        return {
          toolName: 'write_code',
          success: true,
          result: `Inserted ${content.split('\n').length} lines at line ${start_line} in ${file_id}`,
        };

      case 'replace':
        if (start_line === undefined || end_line === undefined) {
          return {
            toolName: 'write_code',
            success: false,
            error: 'replace operation requires both start_line and end_line parameters',
          };
        }
        codeManager.replaceLines(file_id, start_line, end_line, content);
        return {
          toolName: 'write_code',
          success: true,
          result: `Replaced lines ${start_line}-${end_line} with ${content.split('\n').length} lines in ${file_id}`,
        };

      case 'append':
        codeManager.appendToFile(file_id, content);
        return {
          toolName: 'write_code',
          success: true,
          result: `Appended ${content.split('\n').length} lines to ${file_id}`,
        };

      case 'prepend':
        codeManager.prependToFile(file_id, content);
        return {
          toolName: 'write_code',
          success: true,
          result: `Prepended ${content.split('\n').length} lines to ${file_id}`,
        };

      default:
        return {
          toolName: 'write_code',
          success: false,
          error: `Unknown operation: ${operation}`,
        };
    }
  } catch (error) {
    return {
      toolName: 'write_code',
      success: false,
      error: `Write failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
    };
  }
}

/**
 * Handle create_file tool call
 */
export function handleCreateFile(
  args: CreateFileArgs,
  codeManager: CodeManagingTool
): ToolResult {
  try {
    const { file_path, file_name, content } = args;
    const fullPath = file_path ? `${file_path}/${file_name}` : file_name;

    // Check if file already exists
    if (codeManager.fileExists(file_path, file_name)) {
      return {
        toolName: 'create_file',
        success: false,
        error: `File already exists: ${fullPath}. Use write_code to modify existing files.`,
      };
    }

    // Create the file
    codeManager.createCodeFile(file_path, file_name);
    
    // Add content if provided
    if (content && content.trim().length > 0) {
      codeManager.insertCodeAtLine(file_path, 1, content, file_name);
    }

    return {
      toolName: 'create_file',
      success: true,
      result: `Created file: ${fullPath} with ${content.split('\n').length} lines`,
    };
  } catch (error) {
    return {
      toolName: 'create_file',
      success: false,
      error: `Create file failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
    };
  }
}

/**
 * Handle replace_file tool call - replaces entire file content safely
 */
export function handleReplaceFile(
  args: ReplaceFileArgs,
  codeManager: CodeManagingTool
): ToolResult {
  try {
    const { file_id, content } = args;

    // Check if file exists
    if (!codeManager.fileExists(file_id)) {
      return {
        toolName: 'replace_file',
        success: false,
        error: `File not found: ${file_id}. Use create_file to create a new file.`,
      };
    }

    // Get current file info for the response
    const currentContent = codeManager.getCodeFile(file_id);
    const oldLineCount = currentContent?.code.split('\n').length || 0;

    // Delete all lines and insert new content
    // First, count current lines
    const lineCount = codeManager.getLineCount(file_id);
    if (lineCount > 0) {
      // Replace all lines with new content
      codeManager.replaceLines(file_id, 1, lineCount, content);
    } else {
      // File is empty, just insert
      codeManager.insertCodeAtLine(file_id, 1, content);
    }

    const newLineCount = content.split('\n').length;

    return {
      toolName: 'replace_file',
      success: true,
      result: `Replaced entire content of ${file_id} (${oldLineCount} -> ${newLineCount} lines)`,
    };
  } catch (error) {
    return {
      toolName: 'replace_file',
      success: false,
      error: `Replace file failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
    };
  }
}

