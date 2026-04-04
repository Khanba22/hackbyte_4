/**
 * Search Handler - Implements search_code, find_symbol, and find_line_numbers tools
 */

import { ContextIndexer, CodeSearchResult, SymbolLocation } from '../../context';
import { ToolResult } from '../../prompts/PromptFeeder';
import CodeManagingTool from '@/tools/codeManagingTool';

/**
 * Find line numbers handler arguments
 */
export interface FindLineNumbersArgs {
  pattern: string;
  file_id: string;
}

/**
 * Search code handler arguments
 */
export interface SearchCodeArgs {
  pattern: string;
  file_id?: string;
  context_lines?: number;
  max_results?: number;
}

/**
 * Find symbol handler arguments
 */
export interface FindSymbolArgs {
  symbol_name: string;
  include_body?: boolean;
}

/**
 * Handle find_line_numbers tool call
 */
export function handleFindLineNumbers(
  args: FindLineNumbersArgs,
  codeManager: CodeManagingTool
): ToolResult {
  try {
    const { pattern, file_id } = args;

    if (!codeManager.fileExists(file_id)) {
      return {
        toolName: 'find_line_numbers',
        success: false,
        error: `File not found: ${file_id}`,
      };
    }

    const content = codeManager.getFileContent(file_id);
    if (!content || !content.lines) {
      return {
        toolName: 'find_line_numbers',
        success: false,
        error: `Could not read file: ${file_id}`,
      };
    }

    const lines = content.lines;
    const matches: { line: number; content: string }[] = [];

    // Try as regex first, fallback to string match
    let regex: RegExp;
    try {
      regex = new RegExp(pattern, 'gi');
    } catch {
      // If invalid regex, use string match
      regex = new RegExp(pattern.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
    }

    lines.forEach((lineContent: string, index: number) => {
      if (regex.test(lineContent)) {
        matches.push({ line: index + 1, content: lineContent.trim() });
      }
      // Reset regex for next line (due to global flag)
      regex.lastIndex = 0;
    });

    if (matches.length === 0) {
      return {
        toolName: 'find_line_numbers',
        success: true,
        result: `No matches found for "${pattern}" in ${file_id}`,
      };
    }

    const formatted = formatLineNumberResults(matches, file_id, pattern);
    return {
      toolName: 'find_line_numbers',
      success: true,
      result: formatted,
    };
  } catch (error) {
    return {
      toolName: 'find_line_numbers',
      success: false,
      error: `Find line numbers failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
    };
  }
}

/**
 * Format line number results
 */
function formatLineNumberResults(
  matches: { line: number; content: string }[],
  fileId: string,
  pattern: string
): string {
  const lines: string[] = [
    `Found ${matches.length} match(es) for "${pattern}" in ${fileId}:`,
    '',
  ];

  matches.forEach(match => {
    lines.push(`  Line ${match.line}: ${match.content}`);
  });

  return lines.join('\n');
}

/**
 * Handle search_code tool call
 */
export function handleSearchCode(
  args: SearchCodeArgs,
  indexer: ContextIndexer
): ToolResult {
  try {
    const { pattern, file_id, context_lines = 3, max_results = 20 } = args;

    const results = indexer.searchCode(pattern, {
      fileId: file_id,
      contextLines: context_lines,
      maxResults: max_results,
    });

    if (results.length === 0) {
      return {
        toolName: 'search_code',
        success: true,
        result: `No matches found for pattern: ${pattern}`,
      };
    }

    const formatted = formatSearchResults(results);
    return {
      toolName: 'search_code',
      success: true,
      result: formatted,
    };
  } catch (error) {
    return {
      toolName: 'search_code',
      success: false,
      error: `Search failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
    };
  }
}

/**
 * Handle find_symbol tool call
 */
export function handleFindSymbol(
  args: FindSymbolArgs,
  indexer: ContextIndexer
): ToolResult {
  try {
    const { symbol_name, include_body = false } = args;

    const locations = indexer.findSymbol(symbol_name);

    if (locations.length === 0) {
      return {
        toolName: 'find_symbol',
        success: true,
        result: `No symbol found with name: ${symbol_name}`,
      };
    }

    const formatted = formatSymbolLocations(locations, indexer, include_body);
    return {
      toolName: 'find_symbol',
      success: true,
      result: formatted,
    };
  } catch (error) {
    return {
      toolName: 'find_symbol',
      success: false,
      error: `Find symbol failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
    };
  }
}

/**
 * Format search results for display
 */
function formatSearchResults(results: CodeSearchResult[]): string {
  const lines: string[] = [`Found ${results.length} match(es):\n`];

  // Group by file
  const byFile = new Map<string, CodeSearchResult[]>();
  results.forEach(r => {
    const list = byFile.get(r.fileId) || [];
    list.push(r);
    byFile.set(r.fileId, list);
  });

  byFile.forEach((matches, fileId) => {
    lines.push(`\n=== ${fileId} ===`);
    matches.forEach(match => {
      lines.push(`\nLine ${match.line}:`);
      
      // Context before
      if (match.context.before.length > 0) {
        match.context.before.forEach((line, i) => {
          const lineNum = match.line - match.context.before.length + i;
          lines.push(`  ${lineNum} | ${line}`);
        });
      }
      
      // Matched line (highlighted)
      lines.push(`> ${match.line} | ${match.content}`);
      
      // Context after
      if (match.context.after.length > 0) {
        match.context.after.forEach((line, i) => {
          const lineNum = match.line + 1 + i;
          lines.push(`  ${lineNum} | ${line}`);
        });
      }
    });
  });

  return lines.join('\n');
}

/**
 * Format symbol locations for display
 */
function formatSymbolLocations(
  locations: SymbolLocation[],
  indexer: ContextIndexer,
  includeBody: boolean
): string {
  const lines: string[] = [`Found ${locations.length} definition(s):\n`];

  locations.forEach((loc, index) => {
    const { fileId, symbol } = loc;
    
    lines.push(`\n${index + 1}. ${symbol.type} "${symbol.name}" in ${fileId}`);
    lines.push(`   Lines: ${symbol.startLine}-${symbol.endLine}`);
    
    if (symbol.signature) {
      lines.push(`   Signature: ${symbol.signature}`);
    }
    
    if (symbol.parent) {
      lines.push(`   Parent: ${symbol.parent}`);
    }

    if (includeBody) {
      const content = indexer.getFileContentRange(fileId, symbol.startLine, symbol.endLine);
      if (content) {
        lines.push(`\n   --- Body ---`);
        content.split('\n').forEach((line, i) => {
          lines.push(`   ${symbol.startLine + i} | ${line}`);
        });
        lines.push(`   --- End ---`);
      }
    }
  });

  return lines.join('\n');
}

