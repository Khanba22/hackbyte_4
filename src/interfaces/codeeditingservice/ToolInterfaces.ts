/**
 * Tool Interfaces for Code Editing Service
 * Defines the tool interface system for agent state interaction
 */

import type { CodeDataInterface } from '../codeGeneratorInterfaces/CodeDataInterface';
import type { CodeFileIdentifier, IndexedCodeFile } from './AgentInterfaces';
import type { CodeContext } from './OperationInterfaces';
import type { EntityCategory } from './EntityInterfaces';
import type { Runtime } from '../entities/entity_blueprints/MetaDataInterface';

// ==========================================
// Tool Result Interface
// ==========================================

export interface AgentToolResult<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
}

// ==========================================
// Agent Tools Interface
// ==========================================

export interface IAgentTools {
  // ==========================================
  // State Query Tools (Read-Only)
  // ==========================================
  
  /** Fetch full content of a file */
  getCodeFileContent(fileId: CodeFileIdentifier): AgentToolResult<string>;
  
  /** List files by type (controller, service, etc.) */
  getCodeFilesByType(type: string): AgentToolResult<IndexedCodeFile[]>;
  
  /** Find files related to a model/entity */
  getCodeFilesByEntity(entityName: string): AgentToolResult<IndexedCodeFile[]>;
  
  /** Full-text search in code */
  searchCodeFiles(query: string): AgentToolResult<IndexedCodeFile[]>;
  
  /** Get summarized schema for a model */
  getModelSchema(modelName: string): AgentToolResult<string>;

  // ==========================================
  // State Mutation Tools (Write)
  // ==========================================
  
  /** Create a new file */
  createCodeFile(file: CodeDataInterface): AgentToolResult<void>;
  
  /** Replace entire file content */
  updateCodeFile(fileId: CodeFileIdentifier, newContent: string): AgentToolResult<void>;
  
  /** Add content at end of file */
  appendToCodeFile(fileId: CodeFileIdentifier, content: string): AgentToolResult<void>;
  
  /** Insert content at placeholder marker */
  insertAtMarker(fileId: CodeFileIdentifier, marker: string, content: string): AgentToolResult<void>;
  
  /** Remove a file */
  deleteCodeFile(fileId: CodeFileIdentifier): AgentToolResult<void>;

  // ==========================================
  // Context Tools
  // ==========================================
  
  /** Build relevant context for a task */
  getContextForTask(taskId: string): AgentToolResult<CodeContext>;
  
  /** Get example code pattern */
  getPatternExample(entityType: EntityCategory, runtime: Runtime): AgentToolResult<string>;

  // ==========================================
  // Progress Tools
  // ==========================================
  
  /** Mark task as complete */
  markTaskComplete(taskId: string): AgentToolResult<void>;
  
  /** Mark task as failed with error message */
  markTaskFailed(taskId: string, error: string): AgentToolResult<void>;
  
  /** Log progress message */
  logProgress(message: string, level: 'info' | 'warn' | 'error'): void;
}

// ==========================================
// Tool Registry Interface
// ==========================================

export interface IToolRegistry {
  /** Get all available tools */
  getTools(): IAgentTools;
  
  /** Register a custom tool */
  registerTool<T>(name: string, handler: (...args: unknown[]) => AgentToolResult<T>): void;
  
  /** Check if a tool exists */
  hasTool(name: string): boolean;
}
