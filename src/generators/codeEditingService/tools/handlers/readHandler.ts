/**
 * Read Handler - Implements read_file_content and read_file_outline tools
 */

import { ContextIndexer } from '../../context';
import { ToolResult } from '../../prompts/PromptFeeder';

/**
 * Read file content handler arguments
 */
export interface ReadFileContentArgs {
  file_id: string;
  start_line?: number;
  end_line?: number;
}

/**
 * Read file outline handler arguments
 */
export interface ReadFileOutlineArgs {
  file_id: string;
}

/**
 * Handle read_file_content tool call
 */
export function handleReadFileContent(
  args: ReadFileContentArgs,
  indexer: ContextIndexer
): ToolResult {
  try {
    const { file_id, start_line, end_line } = args;

    // Check if file exists
    const metadata = indexer.getFileMetadata(file_id);
    if (!metadata) {
      return {
        toolName: 'read_file_content',
        success: false,
        error: `File not found: ${file_id}`,
      };
    }

    let content: string | undefined;

    if (start_line !== undefined && end_line !== undefined) {
      // Read specific range
      content = indexer.getFileContentRange(file_id, start_line, end_line);
      if (!content) {
        return {
          toolName: 'read_file_content',
          success: false,
          error: `Invalid line range: ${start_line}-${end_line} (file has ${metadata.lineCount} lines)`,
        };
      }
    } else if (start_line !== undefined) {
      // Read from start_line to end
      content = indexer.getFileContentRange(file_id, start_line, metadata.lineCount);
    } else if (end_line !== undefined) {
      // Read from beginning to end_line
      content = indexer.getFileContentRange(file_id, 1, end_line);
    } else {
      // Read entire file
      content = indexer.getFileContent(file_id);
    }

    if (content === undefined) {
      return {
        toolName: 'read_file_content',
        success: false,
        error: `Could not read file: ${file_id}`,
      };
    }

    // Format with line numbers
    const formatted = formatContentWithLineNumbers(
      content,
      start_line || 1,
      file_id,
      metadata.lineCount
    );

    return {
      toolName: 'read_file_content',
      success: true,
      result: formatted,
    };
  } catch (error) {
    return {
      toolName: 'read_file_content',
      success: false,
      error: `Read failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
    };
  }
}

/**
 * Handle read_file_outline tool call
 */
export function handleReadFileOutline(
  args: ReadFileOutlineArgs,
  indexer: ContextIndexer
): ToolResult {
  try {
    const { file_id } = args;

    const outline = indexer.getFileOutline(file_id);
    if (!outline) {
      return {
        toolName: 'read_file_outline',
        success: false,
        error: `File not found: ${file_id}`,
      };
    }

    return {
      toolName: 'read_file_outline',
      success: true,
      result: outline,
    };
  } catch (error) {
    return {
      toolName: 'read_file_outline',
      success: false,
      error: `Read outline failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
    };
  }
}

/**
 * Format content with line numbers
 */
function formatContentWithLineNumbers(
  content: string,
  startLine: number,
  fileId: string,
  totalLines: number
): string {
  const lines = content.split('\n');
  const lineNumWidth = String(startLine + lines.length - 1).length;

  const header = `=== ${fileId} (lines ${startLine}-${startLine + lines.length - 1} of ${totalLines}) ===\n`;
  
  const numbered = lines.map((line, i) => {
    const lineNum = String(startLine + i).padStart(lineNumWidth, ' ');
    return `${lineNum} | ${line}`;
  }).join('\n');

  return header + numbered;
}

