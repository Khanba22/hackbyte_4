/**
 * File Operation Interfaces for Code Editing Service
 * Defines file operations and code context structures
 */

import type { CodeFileIdentifier } from './AgentInterfaces';

// ==========================================
// File Operation Types
// ==========================================

export type FileOperationType = 
  | 'create' 
  | 'update' 
  | 'append' 
  | 'prepend' 
  | 'insert_at_marker'
  | 'replace';

// ==========================================
// File Operation Interface
// ==========================================

export interface FileOperation {
  /** Unique operation identifier */
  operationId: string;
  /** Type of operation */
  type: FileOperationType;
  /** Target file for the operation */
  targetFile: CodeFileIdentifier;
  /** Content to add/modify */
  content: string;
  /** For 'insert_at_marker': the marker string to find */
  marker?: string;
  /** For 'update' or 'replace': the content to replace */
  targetContent?: string;
  /** Priority for conflict resolution (lower = higher priority) */
  priority: number;
  /** Associated task ID */
  taskId?: string;
  /** Timestamp of operation creation */
  createdAt: Date;
}

/**
 * Create a new file operation
 */
export function createFileOperation(
  type: FileOperationType,
  targetFile: CodeFileIdentifier,
  content: string,
  options: Partial<Omit<FileOperation, 'type' | 'targetFile' | 'content'>> = {}
): FileOperation {
  return {
    operationId: `op-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    type,
    targetFile,
    content,
    priority: options.priority ?? 10,
    marker: options.marker,
    targetContent: options.targetContent,
    taskId: options.taskId,
    createdAt: new Date()
  };
}

// ==========================================
// Code Context for AI Processing
// ==========================================

export interface CodeContext {
  /** Summarized model schemas relevant to the task */
  modelSchemas: Record<string, string>;
  /** Related existing code snippets (file path → snippet) */
  relatedCode: Map<string, string>;
  /** Available services that can be imported */
  availableServices: string[];
  /** Pattern examples for the entity type */
  patternExamples: string[];
  /** Assumed existing code (to prevent re-implementation) */
  assumedExisting: string[];
}

/**
 * Create an empty code context
 */
export function createEmptyCodeContext(): CodeContext {
  return {
    modelSchemas: {},
    relatedCode: new Map(),
    availableServices: [],
    patternExamples: [],
    assumedExisting: []
  };
}

// ==========================================
// Conflict Resolution
// ==========================================

export interface ConflictInfo {
  /** File that has conflicts */
  fileId: string;
  /** Operations targeting this file */
  operations: FileOperation[];
  /** Resolution strategy applied */
  strategy?: 'merge' | 'priority' | 'manual';
  /** Resolved content if applicable */
  resolvedContent?: string;
}
