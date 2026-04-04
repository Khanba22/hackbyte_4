/**
 * AI Response Interfaces for Code Editing Service
 * Defines the structure of AI-generated responses
 */

import type { CodeFileIdentifier } from './AgentInterfaces';
import type { FileOperationType } from './OperationInterfaces';
import { normalizeFileIdentifier } from '@/generators/coreGenerator/utils/FilePathNormalizer';

// ==========================================
// AI Task Request/Response
// ==========================================

export interface AITaskRequest {
  /** Task identifier */
  taskId: string;
  /** System prompt for the AI */
  systemPrompt: string;
  /** User prompt with task details */
  userPrompt: string;
  /** Code context for the task */
  context: import('./OperationInterfaces').CodeContext;
}

export interface AITaskResponse {
  /** Task identifier */
  taskId: string;
  /** Whether generation was successful */
  success: boolean;
  /** Generated code operations */
  generatedCode: AIGeneratedCodeBlock[];
  /** AI's explanation of what was implemented */
  explanation: string;
  /** Error message if failed */
  error?: string;
}

export interface AIGeneratedCodeBlock {
  /** Target file for the code */
  targetFile: CodeFileIdentifier;
  /** Operation type */
  operation: FileOperationType;
  /** Generated code content */
  content: string;
  /** Marker for insert_at_marker operations */
  marker?: string;
}

// ==========================================
// AI Response Schema (for structured output)
// ==========================================

/**
 * JSON schema for AI response validation
 */
export const AI_RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    generatedCode: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          targetFile: {
            type: 'object',
            properties: {
              fileName: { type: 'string' },
              filePath: { type: 'string' }
            },
            required: ['fileName', 'filePath']
          },
          operation: {
            type: 'string',
            enum: ['create', 'update', 'append', 'prepend', 'insert_at_marker', 'replace']
          },
          content: { type: 'string' },
          marker: { type: 'string' }
        },
        required: ['targetFile', 'operation', 'content']
      }
    },
    explanation: { type: 'string' }
  },
  required: ['generatedCode', 'explanation']
};

// ==========================================
// Response Parsing Utilities
// ==========================================

/**
 * Parse raw AI response to AITaskResponse
 */
export function parseAIResponse(rawResponse: string, taskId: string): AITaskResponse {
  try {
    // Try to parse as JSON
    const parsed = JSON.parse(rawResponse);
    
    // Validate structure
    if (!parsed.generatedCode || !Array.isArray(parsed.generatedCode)) {
      return {
        taskId,
        success: false,
        generatedCode: [],
        explanation: '',
        error: 'Invalid response structure: missing generatedCode array'
      };
    }

    return {
      taskId,
      success: true,
      generatedCode: parsed.generatedCode.map((block: AIGeneratedCodeBlock) => {
        // Normalize file paths to handle duplicate paths or inconsistent formats
        const normalized = normalizeFileIdentifier({
          fileName: block.targetFile.fileName,
          filePath: block.targetFile.filePath
        });
        
        return {
          targetFile: normalized,
          operation: block.operation,
          content: block.content,
          marker: block.marker
        };
      }),
      explanation: parsed.explanation || ''
    };
  } catch (error) {
    // Try to extract JSON from markdown code blocks
    const jsonMatch = rawResponse.match(/```(?:json)?\s*([\s\S]*?)```/);
    if (jsonMatch) {
      return parseAIResponse(jsonMatch[1].trim(), taskId);
    }

    return {
      taskId,
      success: false,
      generatedCode: [],
      explanation: '',
      error: `Failed to parse response: ${error instanceof Error ? error.message : 'Unknown error'}`
    };
  }
}

/**
 * Validate AI-generated code block
 */
export function validateCodeBlock(block: AIGeneratedCodeBlock): { valid: boolean; errors: string[] } {
  const errors: string[] = [];

  if (!block.targetFile?.fileName) {
    errors.push('Missing targetFile.fileName');
  }
  if (!block.targetFile?.filePath) {
    errors.push('Missing targetFile.filePath');
  }
  if (!block.operation) {
    errors.push('Missing operation type');
  }
  if (!block.content) {
    errors.push('Missing content');
  }
  if (block.operation === 'insert_at_marker' && !block.marker) {
    errors.push('insert_at_marker operation requires a marker');
  }

  return {
    valid: errors.length === 0,
    errors
  };
}
