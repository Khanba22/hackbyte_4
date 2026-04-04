/**
 * AI Edit Response Interface
 * Defines the contract for AI responses in the enhanced code editing system
 * 
 * This is the NEW response format that replaces raw code blobs with:
 * - Analysis phase (what files/symbols were reviewed)
 * - Context requests (what additional info is needed)
 * - Structured edit operations (deterministic edits)
 * - Post-conditions (validation assertions)
 */

import type { EditOperation } from './EditOperations';
import type { ContextRequest } from './ContextRequests';

// ==========================================
// AI Edit Response (New Contract)
// ==========================================

export interface AIEditResponse {
  /** Unique response ID */
  responseId?: string;
  
  /** Task this response is for */
  taskId: string;
  
  // --- Analysis Phase ---
  
  /** AI's analysis of the task */
  analysis: AIAnalysis;
  
  // --- Context Requests (if AI needs more info) ---
  
  /** 
   * Context requests - if present, AI needs more info before editing.
   * The system should fulfill these and call AI again.
   */
  contextRequests?: ContextRequest[];
  
  // --- Edit Operations (the actual changes) ---
  
  /** 
   * Edit operations to apply.
   * Empty if AI needs more context first.
   */
  edits: EditOperation[];
  
  // --- Validation ---
  
  /** Post-conditions that should be true after edits */
  postConditions: string[];
  
  // --- Explanation ---
  
  /** Human-readable explanation of what was done */
  explanation: string;
  
  // --- Error (if AI cannot proceed) ---
  
  /** Error if AI cannot confidently implement */
  error?: AIEditError;
}

// ==========================================
// AI Analysis
// ==========================================

export interface AIAnalysis {
  /** Summary of what needs to be implemented */
  taskSummary: string;
  
  /** Files that were reviewed/considered */
  filesReviewed: string[];
  
  /** Symbols (classes, functions) that were identified */
  symbolsIdentified: string[];
  
  /** Dependencies/imports that are needed */
  missingDependencies: string[];
  
  /** 
   * AI's confidence in proceeding
   * - high: Can implement fully
   * - medium: Might need adjustment
   * - low: Request more context
   */
  confidenceLevel: 'high' | 'medium' | 'low';
  
  /** Specific concerns or assumptions made */
  assumptions?: string[];
  
  /** What existing patterns/code was used as reference */
  referencedPatterns?: string[];
}

// ==========================================
// AI Edit Error
// ==========================================

export type AIEditErrorType = 
  | 'missing_context'        // Need more context to proceed
  | 'ambiguous_requirement'  // Requirement is unclear
  | 'unsupported_pattern'    // Pattern not supported
  | 'conflicting_edits'      // Edits would conflict
  | 'dependency_missing'     // Required dependency not available
  | 'unknown';               // Unknown error

export interface AIEditError {
  /** Error type */
  type: AIEditErrorType;
  
  /** Human-readable error message */
  message: string;
  
  /** Context that would help resolve the error */
  requiredContext?: ContextRequest[];
  
  /** Specific files causing issues */
  problematicFiles?: string[];
  
  /** Suggestions for how to resolve */
  suggestions?: string[];
}

// ==========================================
// Response Schema (for AI structured output)
// ==========================================

export const AI_EDIT_RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    analysis: {
      type: 'object',
      properties: {
        taskSummary: { type: 'string' },
        filesReviewed: { type: 'array', items: { type: 'string' } },
        symbolsIdentified: { type: 'array', items: { type: 'string' } },
        missingDependencies: { type: 'array', items: { type: 'string' } },
        confidenceLevel: { type: 'string', enum: ['high', 'medium', 'low'] },
        assumptions: { type: 'array', items: { type: 'string' } },
        referencedPatterns: { type: 'array', items: { type: 'string' } }
      },
      required: ['taskSummary', 'filesReviewed', 'symbolsIdentified', 'missingDependencies', 'confidenceLevel']
    },
    contextRequests: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          type: { type: 'string', enum: ['line_range', 'regex', 'symbol', 'import_block', 'class_outline', 'file_outline', 'dependency'] },
          filePath: { type: 'string' },
          startLine: { type: 'number' },
          endLine: { type: 'number' },
          pattern: { type: 'string' },
          contextLines: { type: 'number' },
          symbolName: { type: 'string' },
          includeBody: { type: 'boolean' },
          includeMethods: { type: 'boolean' }
        },
        required: ['type', 'filePath']
      }
    },
    edits: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          action: { type: 'string', enum: ['replace_lines', 'insert_at_line', 'insert_after_match', 'insert_before_match', 'delete_lines', 'append_to_file', 'prepend_to_file'] },
          filePath: { type: 'string' },
          fileName: { type: 'string' },
          fromLine: { type: 'number' },
          toLine: { type: 'number' },
          pattern: { type: 'string' },
          occurrence: { type: 'number' },
          code: { type: 'string' },
          onlyIfNotPresent: { type: 'boolean' },
          description: { type: 'string' }
        },
        required: ['action', 'filePath', 'fileName', 'code']
      }
    },
    postConditions: {
      type: 'array',
      items: { type: 'string' }
    },
    explanation: { type: 'string' },
    error: {
      type: 'object',
      properties: {
        type: { type: 'string', enum: ['missing_context', 'ambiguous_requirement', 'unsupported_pattern', 'conflicting_edits', 'dependency_missing', 'unknown'] },
        message: { type: 'string' },
        suggestions: { type: 'array', items: { type: 'string' } }
      }
    }
  },
  required: ['analysis', 'edits', 'postConditions', 'explanation']
};

// ==========================================
// Parsing Utilities
// ==========================================

/**
 * Parse raw AI response to AIEditResponse
 */
export function parseAIEditResponse(rawResponse: string, taskId: string): AIEditResponse {
  try {
    const parsed = JSON.parse(rawResponse);
    
    // Validate required fields
    if (!parsed.analysis) {
      throw new Error('Missing analysis field');
    }
    if (!parsed.edits) {
      throw new Error('Missing edits field');
    }
    
    return {
      taskId,
      analysis: {
        taskSummary: parsed.analysis.taskSummary || '',
        filesReviewed: parsed.analysis.filesReviewed || [],
        symbolsIdentified: parsed.analysis.symbolsIdentified || [],
        missingDependencies: parsed.analysis.missingDependencies || [],
        confidenceLevel: parsed.analysis.confidenceLevel || 'low',
        assumptions: parsed.analysis.assumptions,
        referencedPatterns: parsed.analysis.referencedPatterns
      },
      contextRequests: parsed.contextRequests,
      edits: (parsed.edits || []).map((edit: any) => ({
        action: edit.action,
        filePath: edit.filePath,
        fileName: edit.fileName,
        fromLine: edit.fromLine,
        toLine: edit.toLine,
        pattern: edit.pattern,
        occurrence: edit.occurrence || 1,
        code: edit.code,
        onlyIfNotPresent: edit.onlyIfNotPresent,
        description: edit.description
      })),
      postConditions: parsed.postConditions || [],
      explanation: parsed.explanation || '',
      error: parsed.error
    };
  } catch (error) {
    // Try to extract JSON from markdown code blocks
    const jsonMatch = rawResponse.match(/```(?:json)?\s*([\s\S]*?)```/);
    if (jsonMatch) {
      return parseAIEditResponse(jsonMatch[1].trim(), taskId);
    }
    
    return {
      taskId,
      analysis: {
        taskSummary: '',
        filesReviewed: [],
        symbolsIdentified: [],
        missingDependencies: [],
        confidenceLevel: 'low'
      },
      edits: [],
      postConditions: [],
      explanation: '',
      error: {
        type: 'unknown',
        message: `Failed to parse response: ${error instanceof Error ? error.message : 'Unknown error'}`
      }
    };
  }
}

/**
 * Check if AI needs more context
 */
export function needsMoreContext(response: AIEditResponse): boolean {
  return (
    response.contextRequests !== undefined && 
    response.contextRequests.length > 0
  ) || (
    response.analysis.confidenceLevel === 'low' && 
    response.edits.length === 0
  );
}

/**
 * Check if response has errors
 */
export function hasErrors(response: AIEditResponse): boolean {
  return response.error !== undefined;
}

/**
 * Get summary of edits
 */
export function getEditsSummary(response: AIEditResponse): string {
  if (response.edits.length === 0) {
    return 'No edits';
  }
  
  const byFile = new Map<string, number>();
  for (const edit of response.edits) {
    byFile.set(edit.filePath, (byFile.get(edit.filePath) || 0) + 1);
  }
  
  const summaries: string[] = [];
  for (const [file, count] of byFile) {
    summaries.push(`${file}: ${count} edit(s)`);
  }
  
  return summaries.join(', ');
}
